import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { requireTenantScope } from '../lib/tenant-scope';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  agentServiceIdentity,
  and,
  db,
  desc,
  eq,
  inArray,
  webhookDelivery,
  webhookSubscription
} from '@repo/database';
import { z } from 'zod';

const SUPPORTED_EVENT_TYPES = [
  'workflow.run.started',
  'workflow.step.ready',
  'workflow.task.assigned',
  'workflow.run.waiting',
  'workflow.run.blocked',
  'workflow.run.resumed',
  'workflow.run.cancelled',
  'workflow.run.completed',
  'patient.context.changed',
  'encounter.signed',
  'evidence.approved',
  'suggestion.ready_for_review',
  'suggestion.reviewed'
] as const;

const ensureWebhookAdministration = (clinicRole: string) => {
  if (clinicRole !== 'ADMIN') {
    throw new ORPCError('FORBIDDEN', { message: 'Clinic administrator access is required to manage webhooks.' });
  }
};

const secretLikePattern = /(sk|pk|whsec|key|secret|token)[-_]?[a-z0-9]{16,}/i;

const createSubscription = o
  .use(profileMiddleware)
  .input(
    z.object({
      serviceIdentityId: z.string().uuid(),
      endpointUrl: z.string().url().max(2000),
      secretReference: z.string().min(1).max(240),
      eventTypes: z.array(z.enum(SUPPORTED_EVENT_TYPES)).min(1)
    })
  )
  .handler(async ({ input, context }) => {
    ensureWebhookAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    if (!input.endpointUrl.startsWith('https://')) {
      throw new ORPCError('BAD_REQUEST', { message: 'Webhook endpoints must use HTTPS.' });
    }
    if (secretLikePattern.test(input.secretReference)) {
      throw new ORPCError('BAD_REQUEST', {
        message: 'secretReference must reference the secret manager entry, never the signing secret itself.'
      });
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
      .insert(webhookSubscription)
      .values({
        organizationId: scope.organizationId,
        clinicId: scope.clinicId,
        serviceIdentityId: identity.id,
        endpointUrl: input.endpointUrl,
        secretReference: input.secretReference,
        eventTypes: input.eventTypes,
        createdBy: context.session!.user.id
      })
      .returning();
    if (!created) throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Webhook subscription could not be created.' });
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: created.id,
      changes: { endpointUrl: input.endpointUrl, eventTypes: input.eventTypes }
    });
    // Transport remains fail-closed in the delivery worker until the approved
    // secret resolver and egress adapter are configured; subscriptions only
    // declare intent and are auditable ahead of enablement.
    return created;
  });

const setSubscriptionStatus = o
  .use(profileMiddleware)
  .input(z.object({ subscriptionId: z.string().uuid(), status: z.enum(['ACTIVE', 'PAUSED', 'REVOKED']) }))
  .handler(async ({ input, context }) => {
    ensureWebhookAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    const [updated] = await db
      .update(webhookSubscription)
      .set({ status: input.status, updatedAt: new Date().toISOString() })
      .where(
        and(
          eq(webhookSubscription.id, input.subscriptionId),
          eq(webhookSubscription.organizationId, scope.organizationId)
        )
      )
      .returning();
    if (!updated) throw new ORPCError('NOT_FOUND', { message: 'Webhook subscription not found in this organization.' });
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: updated.id,
      changes: { status: input.status }
    });
    return updated;
  });

const listSubscriptions = o.use(profileMiddleware).handler(async ({ context }) => {
  ensureWebhookAdministration(context.member.clinicRole);
  const scope = requireTenantScope(context.tenant);
  return db
    .select()
    .from(webhookSubscription)
    .where(eq(webhookSubscription.organizationId, scope.organizationId))
    .orderBy(desc(webhookSubscription.createdAt));
});

const listDeliveries = o
  .use(profileMiddleware)
  .input(
    z.object({
      subscriptionId: z.string().uuid().optional(),
      limit: z.number().int().min(1).max(100).default(50)
    }).optional()
  )
  .handler(async ({ input, context }) => {
    ensureWebhookAdministration(context.member.clinicRole);
    const scope = requireTenantScope(context.tenant);
    const subscriptions = await db
      .select({ id: webhookSubscription.id })
      .from(webhookSubscription)
      .where(
        and(
          eq(webhookSubscription.organizationId, scope.organizationId),
          input?.subscriptionId ? eq(webhookSubscription.id, input.subscriptionId) : undefined
        )
      );
    if (subscriptions.length === 0) return [];
    return db
      .select()
      .from(webhookDelivery)
      .where(inArray(webhookDelivery.subscriptionId, subscriptions.map((subscription) => subscription.id)))
      .orderBy(desc(webhookDelivery.createdAt))
      .limit(input?.limit ?? 50);
  });

export const webhooksRouter = { createSubscription, setSubscriptionStatus, listSubscriptions, listDeliveries };
