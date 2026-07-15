import { createHash } from 'node:crypto';
import { agentGrant, agentRequest, agentServiceIdentity, and, db, eq } from '@repo/database';
import { authorizeAgentRequest, type AgentRequestContract } from './agent-authorization';

type RecordAgentRequestInput = AgentRequestContract & {
  serviceIdentityId: string;
  inputManifest: Record<string, unknown>;
  workflowRunId?: string;
  reviewRequired?: boolean;
};

export const authorizeAndRecordAgentRequest = async (input: RecordAgentRequestInput) => {
  const [identity] = await db.select().from(agentServiceIdentity).where(
    and(eq(agentServiceIdentity.id, input.serviceIdentityId), eq(agentServiceIdentity.organizationId, input.organizationId))
  ).limit(1);
  if (!identity || identity.status !== 'ACTIVE') throw new Error('Active agent identity not found.');

  const grants = await db.select().from(agentGrant).where(
    and(eq(agentGrant.serviceIdentityId, identity.id), eq(agentGrant.organizationId, input.organizationId))
  );
  const evaluated = grants.map(grant => ({ grant, decision: authorizeAgentRequest({
    organizationId: grant.organizationId, clinicId: grant.clinicId, profileId: grant.profileId,
    workflowRunId: grant.workflowRunId, purpose: grant.purpose,
    allowedTools: Array.isArray(grant.allowedTools) ? grant.allowedTools.filter(isString) : [],
    scopes: Array.isArray(grant.scopes) ? grant.scopes.filter(isString) : [],
    expiresAt: grant.expiresAt, revokedAt: grant.revokedAt
  }, input) }));
  const accepted = evaluated.find(item => item.decision.allowed);
  const policyDecision = accepted?.decision ?? evaluated[0]?.decision ?? { allowed: false, reason: 'No grant exists.' };
  const [recorded] = await db.insert(agentRequest).values({
    serviceIdentityId: identity.id, grantId: accepted?.grant.id,
    organizationId: input.organizationId, clinicId: input.clinicId, profileId: input.profileId,
    workflowRunId: input.workflowRunId, purpose: input.purpose, tool: input.tool,
    status: policyDecision.allowed ? 'AUTHORIZED' : 'REJECTED_BY_POLICY', policyDecision,
    inputManifest: input.inputManifest, inputHash: hashManifest(input.inputManifest),
    reviewRequired: input.reviewRequired ?? false
  }).returning();
  if (!recorded) throw new Error('Agent request audit record could not be created.');
  return { request: recorded, decision: policyDecision };
};

export const completeAgentRequest = async ({
  requestId, outputManifest
}: { requestId: string; outputManifest: Record<string, unknown> }) => {
  const [updated] = await db.update(agentRequest).set({
    status: 'COMPLETED', outputManifest, outputHash: hashManifest(outputManifest),
    completedAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  }).where(eq(agentRequest.id, requestId)).returning();
  if (!updated) throw new Error('Agent request not found.');
  return updated;
};

export const hashManifest = (manifest: Record<string, unknown>) =>
  createHash('sha256').update(canonicalize(manifest)).digest('hex');

const canonicalize = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, item]) => `${JSON.stringify(key)}:${canonicalize(item)}`).join(',')}}`;
  return JSON.stringify(value);
};

const isString = (value: unknown): value is string => typeof value === 'string';
