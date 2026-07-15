import { AGENT_TOOL_NAMES, resolveAgentTool } from '../lib/agent-tools';
import { authorizeAndRecordAgentRequest, completeAgentRequest } from '../lib/agent-request-service';
import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { getPatientContext, toPreVisitBriefContext } from '../lib/patient-context';
import { requireTenantScope, TenantScopeError } from '../lib/tenant-scope';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  agentGrant,
  agentRequest,
  agentServiceIdentity,
  and,
  db,
  desc,
  eq,
  inArray,
  workflowRun
} from '@repo/database';
import { z } from 'zod';

const ensureAgentAdministration = (clinicRole: string) => {
  if (clinicRole !== 'ADMIN') {
    throw new ORPCError('FORBIDDEN', { message: 'Clinic administrator access is required to manage agent access.' });
  }
};

const ensureAgentInvocation = (clinicRole: string) => {
  if (!['ADMIN', 'DOCTOR'].includes(clinicRole)) {
    throw new ORPCError('FORBIDDEN', { message: 'You are not authorized to invoke agent tools.' });
  }
};

const secretLikePattern = /(sk|pk|key|secret|token)[-_]?[a-z0-9]{16,}/i;

const createServiceIdentity = o
  .use(profileMiddleware)
  .input(
    z.object({
      name: z.string().min(1).max(160),
      clientId: z.string().min(8).max(160).regex(/^[a-zA-Z0-9._-]+$/),
      keyReference: z.string().min(1).max(240)
    })
  )
  .handler(async ({ input, context }) => {
    ensureAgentAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    if (secretLikePattern.test(input.keyReference)) {
      throw new ORPCError('BAD_REQUEST', {
        message: 'keyReference must reference the secret manager entry, never the secret material itself.'
      });
    }
    const [created] = await db
      .insert(agentServiceIdentity)
      .values({
        organizationId: scope.organizationId,
        name: input.name,
        clientId: input.clientId,
        keyReference: input.keyReference,
        createdBy: context.session!.user.id
      })
      .returning();
    if (!created) throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Agent identity could not be created.' });
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: created.id,
      changes: { agentIdentity: input.name }
    });
    return created;
  });

const listServiceIdentities = o.use(profileMiddleware).handler(async ({ context }) => {
  ensureAgentAdministration(context.member.clinicRole);
  const scope = requireTenantScope(context.tenant);
  return db
    .select()
    .from(agentServiceIdentity)
    .where(eq(agentServiceIdentity.organizationId, scope.organizationId))
    .orderBy(desc(agentServiceIdentity.createdAt));
});

const createGrant = o
  .use(profileMiddleware)
  .input(
    z.object({
      serviceIdentityId: z.string().uuid(),
      profileId: z.string().uuid().optional(),
      workflowRunId: z.string().uuid().optional(),
      purpose: z.string().min(1).max(160),
      allowedTools: z.array(z.enum(AGENT_TOOL_NAMES as [string, ...string[]])).min(1),
      scopes: z.array(z.string().min(1).max(96)).min(1).max(20),
      expiresAt: z.string().datetime()
    })
  )
  .handler(async ({ input, context }) => {
    ensureAgentAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    if (new Date(input.expiresAt).getTime() <= Date.now()) {
      throw new ORPCError('BAD_REQUEST', { message: 'Grant expiry must be in the future.' });
    }
    const [identity] = await db
      .select()
      .from(agentServiceIdentity)
      .where(
        and(
          eq(agentServiceIdentity.id, input.serviceIdentityId),
          eq(agentServiceIdentity.organizationId, scope.organizationId)
        )
      )
      .limit(1);
    if (!identity) throw new ORPCError('NOT_FOUND', { message: 'Agent identity not found in this organization.' });

    const [created] = await db
      .insert(agentGrant)
      .values({
        serviceIdentityId: identity.id,
        organizationId: scope.organizationId,
        clinicId: scope.clinicId,
        profileId: input.profileId,
        workflowRunId: input.workflowRunId,
        purpose: input.purpose,
        allowedTools: input.allowedTools,
        scopes: input.scopes,
        expiresAt: input.expiresAt,
        createdBy: context.session!.user.id
      })
      .returning();
    if (!created) throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Agent grant could not be created.' });
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: created.id,
      changes: { purpose: input.purpose, allowedTools: input.allowedTools, scopes: input.scopes }
    });
    return created;
  });

const revokeGrant = o
  .use(profileMiddleware)
  .input(z.object({ grantId: z.string().uuid(), reason: z.string().min(1).max(500) }))
  .handler(async ({ input, context }) => {
    ensureAgentAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    const now = new Date().toISOString();
    const [revoked] = await db
      .update(agentGrant)
      .set({ revokedAt: now, revokedBy: context.session!.user.id, updatedAt: now })
      .where(and(eq(agentGrant.id, input.grantId), eq(agentGrant.organizationId, scope.organizationId)))
      .returning();
    if (!revoked) throw new ORPCError('NOT_FOUND', { message: 'Agent grant not found in this organization.' });
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: revoked.id,
      changes: { revoked: true, reason: input.reason }
    });
    return revoked;
  });

const listGrants = o
  .use(profileMiddleware)
  .input(z.object({ serviceIdentityId: z.string().uuid().optional() }).optional())
  .handler(async ({ input, context }) => {
    ensureAgentAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    return db
      .select()
      .from(agentGrant)
      .where(
        and(
          eq(agentGrant.organizationId, scope.organizationId),
          input?.serviceIdentityId ? eq(agentGrant.serviceIdentityId, input.serviceIdentityId) : undefined
        )
      )
      .orderBy(desc(agentGrant.createdAt));
  });

const listRequests = o
  .use(profileMiddleware)
  .input(z.object({ serviceIdentityId: z.string().uuid().optional(), limit: z.number().int().min(1).max(100).default(50) }).optional())
  .handler(async ({ input, context }) => {
    ensureAgentAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    return db
      .select()
      .from(agentRequest)
      .where(
        and(
          eq(agentRequest.organizationId, scope.organizationId),
          input?.serviceIdentityId ? eq(agentRequest.serviceIdentityId, input.serviceIdentityId) : undefined
        )
      )
      .orderBy(desc(agentRequest.startedAt))
      .limit(input?.limit ?? 50);
  });

const invokeTool = o
  .use(profileMiddleware)
  .input(
    z.object({
      serviceIdentityId: z.string().uuid(),
      tool: z.enum(AGENT_TOOL_NAMES as [string, ...string[]]),
      purpose: z.string().min(1).max(160),
      since: z.string().datetime().optional(),
      workflowRunId: z.string().uuid().optional()
    })
  )
  .handler(async ({ input, context }) => {
    ensureAgentInvocation(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    const definition = resolveAgentTool(input.tool);
    if (!definition) throw new ORPCError('BAD_REQUEST', { message: 'Unknown agent tool.' });
    if (input.tool === 'patient.get_changes_since' && !input.since) {
      throw new ORPCError('BAD_REQUEST', { message: 'patient.get_changes_since requires a since timestamp.' });
    }

    const { request, decision } = await authorizeAndRecordAgentRequest({
      serviceIdentityId: input.serviceIdentityId,
      organizationId: scope.organizationId,
      clinicId: scope.clinicId,
      profileId: context.profile.id,
      workflowRunId: input.workflowRunId,
      purpose: input.purpose,
      tool: input.tool,
      requiredScopes: definition.requiredScopes,
      reviewRequired: definition.reviewRequired,
      inputManifest: {
        tool: input.tool,
        purpose: input.purpose,
        profileId: context.profile.id,
        since: input.since ?? null,
        workflowRunId: input.workflowRunId ?? null,
        invokedBy: context.session!.user.id
      }
    });

    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'OTHER',
      resourceId: request.id,
      changes: { agentTool: input.tool, allowed: decision.allowed }
    });

    if (!decision.allowed) {
      throw new ORPCError('FORBIDDEN', { message: `Agent request denied: ${decision.reason}` });
    }

    try {
      const result = await executeAgentTool({
        tool: input.tool,
        scope,
        profileId: context.profile.id,
        since: input.since
      });
      const completed = await completeAgentRequest({ requestId: request.id, outputManifest: result.outputManifest });
      return { requestId: completed.id, decision, reviewRequired: definition.reviewRequired, result: result.payload };
    } catch (error) {
      if (error instanceof TenantScopeError) throw new ORPCError('FORBIDDEN', { message: error.message });
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'The agent tool execution failed.' });
    }
  });

type ExecuteAgentToolInput = {
  tool: string;
  scope: { organizationId: string; clinicId: string };
  profileId: string;
  since?: string;
};

const OPEN_RUN_STATUSES = ['READY', 'ACTIVE', 'WAITING', 'BLOCKED'] as const;

const executeAgentTool = async ({ tool, scope, profileId, since }: ExecuteAgentToolInput) => {
  if (tool === 'workflow.list_open') {
    const runs = await db
      .select({
        id: workflowRun.id,
        title: workflowRun.title,
        status: workflowRun.status,
        currentStepKey: workflowRun.currentStepKey,
        priority: workflowRun.priority,
        startedAt: workflowRun.startedAt
      })
      .from(workflowRun)
      .where(
        and(
          eq(workflowRun.organizationId, scope.organizationId),
          eq(workflowRun.clinicId, scope.clinicId),
          eq(workflowRun.profileId, profileId),
          inArray(workflowRun.status, [...OPEN_RUN_STATUSES])
        )
      )
      .orderBy(desc(workflowRun.updatedAt));
    return { payload: { runs }, outputManifest: { tool, runCount: runs.length } };
  }

  const context = await getPatientContext({ scope, profileId, since });

  if (tool === 'patient.get_summary') {
    return {
      payload: context,
      outputManifest: { tool, changeCount: context.changes.length, sourceWatermark: context.sourceWatermark }
    };
  }
  if (tool === 'patient.get_changes_since') {
    return {
      payload: { profileId: context.profileId, anchor: context.anchor, changes: context.changes,
        missingInformation: context.missingInformation, sourceWatermark: context.sourceWatermark },
      outputManifest: { tool, changeCount: context.changes.length, sourceWatermark: context.sourceWatermark }
    };
  }
  if (tool === 'encounter.get_latest') {
    return {
      payload: { profileId: context.profileId, lastEncounter: context.lastEncounter },
      outputManifest: { tool, hasEncounter: Boolean(context.lastEncounter) }
    };
  }
  if (tool === 'clinical.generate_previsit_brief') {
    return {
      payload: { profileId: context.profileId, deterministic: true, brief: toPreVisitBriefContext(context) },
      outputManifest: { tool, changeCount: context.changes.length, sourceWatermark: context.sourceWatermark }
    };
  }

  throw new Error(`Unsupported agent tool: ${tool}`);
};

export const agentRouter = {
  createServiceIdentity,
  listServiceIdentities,
  createGrant,
  revokeGrant,
  listGrants,
  listRequests,
  invokeTool
};
