export type TenantScope = {
  organizationId: string;
  clinicId: string;
};

export type TenantScopeCandidate = {
  organizationId?: string | null;
  clinicId?: string | null;
};

export type TenantScopeErrorCode = 'MISSING_TENANT_SCOPE' | 'TENANT_SCOPE_MISMATCH';

export class TenantScopeError extends Error {
  readonly code: TenantScopeErrorCode;

  constructor(code: TenantScopeErrorCode, message: string) {
    super(message);
    this.name = 'TenantScopeError';
    this.code = code;
  }
}

export const requireTenantScope = (candidate: TenantScopeCandidate): TenantScope => {
  if (!candidate.organizationId || !candidate.clinicId) {
    throw new TenantScopeError(
      'MISSING_TENANT_SCOPE',
      'An organization and clinic context is required for this operation.'
    );
  }

  return {
    organizationId: candidate.organizationId,
    clinicId: candidate.clinicId
  };
};

export const assertRecordInTenantScope = <T extends TenantScopeCandidate>(scope: TenantScope, record: T): T => {
  if (record.organizationId !== scope.organizationId || record.clinicId !== scope.clinicId) {
    throw new TenantScopeError('TENANT_SCOPE_MISMATCH', 'The requested record is outside the active tenant context.');
  }

  return record;
};

export const resolveMatchingTenantScope = (
  profile: TenantScopeCandidate,
  membership: TenantScopeCandidate
): TenantScope => {
  const profileScope = requireTenantScope(profile);
  assertRecordInTenantScope(profileScope, membership);
  return profileScope;
};
