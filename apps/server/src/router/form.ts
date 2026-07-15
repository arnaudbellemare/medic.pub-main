import { createHash } from 'node:crypto';
import { validateFormResponse } from '../lib/forms/schema-validator';
import { getCurrentWorkflowForm } from '../lib/forms/workflow-form';
import { o } from '../lib/orpc';
import { requireTenantScope } from '../lib/tenant-scope';
import { authorizeWorkflowRun, WorkflowAuthorizationError } from '../lib/workflow/authorization';
import { clinicContextMiddleware } from '../middlewares/clinic-context-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq, formResponse, history, isNull } from '@repo/database';
import { z } from 'zod';

const responseSchema = z.record(z.string(), z.unknown());

const getAuthorizedForm = async (
  context: any,
  workflowRunId: string,
  requiredCapability: string,
  requireCurrentAssignment = false
) => {
  const scope = requireTenantScope(context.tenant);
  const authorization = await authorizeWorkflowRun({
    scope,
    clinicContext: context.clinicContext,
    userId: context.session.user.id,
    workflowRunId,
    requiredCapability,
    requireCurrentAssignment
  });
  const form = await getCurrentWorkflowForm(authorization.run.id, authorization.run.currentStepKey);
  if (!form) throw new ORPCError('NOT_FOUND', { message: 'The current workflow step does not contain a published form.' });
  if (form.stepRun.status === 'COMPLETED' || form.stepRun.status === 'CANCELLED') {
    throw new ORPCError('CONFLICT', { message: 'This workflow form step is no longer editable.' });
  }
  return { scope, authorization, form };
};

const getForCurrentStep = o.use(clinicContextMiddleware)
  .input(z.object({ workflowRunId: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    try {
      const { authorization, form } = await getAuthorizedForm(context, input.workflowRunId, 'workflow.read');
      return {
        definition: form.definition,
        stepRunId: form.stepRun.id,
        response: form.response,
        canEdit: authorization.allowedActions.includes('*') || authorization.allowedActions.includes('workflow.transition'),
        canSign: authorization.allowedActions.includes('*') || authorization.allowedActions.includes('encounter.sign')
      };
    } catch (error) {
      throw mapFormError(error);
    }
  });

const saveDraft = o.use(clinicContextMiddleware)
  .input(z.object({ workflowRunId: z.string().uuid(), response: responseSchema }))
  .handler(async ({ input, context }) => {
    try {
      const { scope, authorization, form } = await getAuthorizedForm(context, input.workflowRunId, 'workflow.transition', true);
      const now = new Date().toISOString();
      const mutable = form.response && (form.response.status === 'DRAFT' || form.response.status === 'COMPLETED');
      const [saved] = mutable
        ? await db.update(formResponse).set({ response: input.response, status: 'DRAFT', contentHash: null, updatedAt: now })
            .where(and(eq(formResponse.id, form.response!.id), isNull(formResponse.deletedAt))).returning()
        : await db.insert(formResponse).values({
            formDefinitionId: form.definition.id,
            profileId: authorization.run.profileId,
            workflowStepRunId: form.stepRun.id,
            response: input.response,
            status: 'DRAFT',
            authoredBy: context.session!.user.id,
            supersedesResponseId: form.response?.id
          }).returning();
      await writeFormAudit({ context, scope, profileId: authorization.run.profileId, responseId: saved!.id, action: 'UPDATE', description: 'Saved workflow form draft.' });
      return saved!;
    } catch (error) {
      throw mapFormError(error);
    }
  });

const complete = o.use(clinicContextMiddleware)
  .input(z.object({ workflowRunId: z.string().uuid(), response: responseSchema }))
  .handler(async ({ input, context }) => {
    try {
      const { scope, authorization, form } = await getAuthorizedForm(context, input.workflowRunId, 'workflow.transition', true);
      const issues = validateFormResponse(form.definition.schema, input.response);
      if (issues.length) throw new ORPCError('BAD_REQUEST', { message: 'The form contains validation errors.', data: { issues } });
      const now = new Date().toISOString();
      const mutable = form.response && (form.response.status === 'DRAFT' || form.response.status === 'COMPLETED');
      const [saved] = mutable
        ? await db.update(formResponse).set({ response: input.response, status: 'COMPLETED', contentHash: null, updatedAt: now })
            .where(and(eq(formResponse.id, form.response!.id), isNull(formResponse.deletedAt))).returning()
        : await db.insert(formResponse).values({
            formDefinitionId: form.definition.id,
            profileId: authorization.run.profileId,
            workflowStepRunId: form.stepRun.id,
            response: input.response,
            status: 'COMPLETED',
            authoredBy: context.session!.user.id,
            supersedesResponseId: form.response?.id
          }).returning();
      await writeFormAudit({ context, scope, profileId: authorization.run.profileId, responseId: saved!.id, action: 'UPDATE', description: 'Completed workflow form.' });
      return saved!;
    } catch (error) {
      throw mapFormError(error);
    }
  });

const sign = o.use(clinicContextMiddleware)
  .input(z.object({ workflowRunId: z.string().uuid(), attestation: z.literal(true) }))
  .handler(async ({ input, context }) => {
    try {
      const { scope, authorization, form } = await getAuthorizedForm(context, input.workflowRunId, 'encounter.sign', true);
      if (!form.response || form.response.status !== 'COMPLETED') {
        throw new ORPCError('CONFLICT', { message: 'Complete and validate the form before signing it.' });
      }
      const issues = validateFormResponse(form.definition.schema, form.response.response);
      if (issues.length) throw new ORPCError('BAD_REQUEST', { message: 'The form contains validation errors.', data: { issues } });
      const now = new Date().toISOString();
      const contentHash = createHash('sha256').update(canonicalJson(form.response.response)).digest('hex');
      const status = form.response.supersedesResponseId ? 'AMENDED' : 'SIGNED';
      const signed = await db.transaction(async (tx) => {
        const [record] = await tx.update(formResponse).set({
          status,
          contentHash,
          signedBy: context.session!.user.id,
          signedAt: now,
          updatedAt: now
        }).where(and(eq(formResponse.id, form.response!.id), eq(formResponse.status, 'COMPLETED'))).returning();
        if (!record) throw new ORPCError('CONFLICT', { message: 'The form changed before it could be signed.' });
        if (record.supersedesResponseId) {
          await tx.update(formResponse).set({ status: 'SUPERSEDED', updatedAt: now })
            .where(eq(formResponse.id, record.supersedesResponseId));
        }
        return record;
      });
      await writeFormAudit({ context, scope, profileId: authorization.run.profileId, responseId: signed.id, action: 'OTHER', description: status === 'AMENDED' ? 'Signed workflow form amendment.' : 'Signed workflow form.' });
      return signed;
    } catch (error) {
      throw mapFormError(error);
    }
  });

const canonicalJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(',')}}`;
  return JSON.stringify(value);
};

const writeFormAudit = async ({ context, scope, profileId, responseId, action, description }: any) => {
  await db.insert(history).values({
    userId: context.session.user.id,
    sessionId: context.session.session.id,
    organizationId: scope.organizationId,
    clinicId: scope.clinicId,
    profileId,
    resourceType: 'OTHER',
    resourceId: responseId,
    action,
    description,
    accessSource: 'WEB_APP'
  });
};

const mapFormError = (error: unknown) => {
  if (error instanceof ORPCError) return error;
  if (error instanceof WorkflowAuthorizationError) {
    const code = error.code === 'NOT_FOUND' ? 'NOT_FOUND' : 'FORBIDDEN';
    return new ORPCError(code, { message: error.message });
  }
  return new ORPCError('INTERNAL_SERVER_ERROR', { message: error instanceof Error ? error.message : 'Form operation failed.' });
};

export const formRouter = { getForCurrentStep, saveDraft, complete, sign };
