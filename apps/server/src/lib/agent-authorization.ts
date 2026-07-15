export type AgentGrantContract = {
  organizationId: string; clinicId?: string | null; profileId?: string | null; workflowRunId?: string | null;
  purpose: string; allowedTools: string[]; scopes: string[]; expiresAt: string; revokedAt?: string | null;
};
export type AgentRequestContract = {
  organizationId: string; clinicId?: string; profileId?: string; workflowRunId?: string;
  purpose: string; tool: string; requiredScopes: string[];
};
export type AgentAuthorizationDecision = { allowed: boolean; reason: string };

export const authorizeAgentRequest = (
  grant: AgentGrantContract, request: AgentRequestContract, now = new Date()
): AgentAuthorizationDecision => {
  if (grant.revokedAt) return { allowed: false, reason: 'Grant has been revoked.' };
  if (new Date(grant.expiresAt).getTime() <= now.getTime()) return { allowed: false, reason: 'Grant has expired.' };
  if (grant.organizationId !== request.organizationId) return { allowed: false, reason: 'Organization scope mismatch.' };
  if (grant.clinicId && grant.clinicId !== request.clinicId) return { allowed: false, reason: 'Clinic scope mismatch.' };
  if (grant.profileId && grant.profileId !== request.profileId) return { allowed: false, reason: 'Patient scope mismatch.' };
  if (grant.workflowRunId && grant.workflowRunId !== request.workflowRunId) return { allowed: false, reason: 'Workflow scope mismatch.' };
  if (grant.purpose !== request.purpose) return { allowed: false, reason: 'Purpose-of-use mismatch.' };
  if (!grant.allowedTools.includes(request.tool)) return { allowed: false, reason: 'Tool is not granted.' };
  const missingScope = request.requiredScopes.find(scope => !grant.scopes.includes(scope));
  if (missingScope) return { allowed: false, reason: `Missing required scope: ${missingScope}` };
  return { allowed: true, reason: 'Request matches the active scoped grant.' };
};
