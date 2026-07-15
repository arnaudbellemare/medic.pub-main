import {
  assertRecordInTenantScope,
  requireTenantScope,
  resolveMatchingTenantScope,
  TenantScopeError
} from './tenant-scope';
import { describe, expect, it } from 'vitest';

describe('tenant scope', () => {
  it('requires both organization and clinic context', () => {
    expect(() => requireTenantScope({ organizationId: 'org-1' })).toThrowError(TenantScopeError);
    expect(() => requireTenantScope({ clinicId: 'clinic-1' })).toThrowError(TenantScopeError);
    expect(() => requireTenantScope({ organizationId: null, clinicId: null })).toThrowError(
      expect.objectContaining({ code: 'MISSING_TENANT_SCOPE' })
    );
  });

  it('returns a complete tenant scope', () => {
    expect(requireTenantScope({ organizationId: 'org-1', clinicId: 'clinic-1' })).toEqual({
      organizationId: 'org-1',
      clinicId: 'clinic-1'
    });
  });

  it('accepts records only from the active organization and clinic', () => {
    const scope = { organizationId: 'org-1', clinicId: 'clinic-1' };
    const record = { id: 'record-1', ...scope };

    expect(assertRecordInTenantScope(scope, record)).toBe(record);
    expect(() =>
      assertRecordInTenantScope(scope, { ...record, organizationId: 'org-2' })
    ).toThrowError(expect.objectContaining({ code: 'TENANT_SCOPE_MISMATCH' }));
    expect(() => assertRecordInTenantScope(scope, { ...record, clinicId: 'clinic-2' })).toThrowError(
      expect.objectContaining({ code: 'TENANT_SCOPE_MISMATCH' })
    );
    expect(() => assertRecordInTenantScope(scope, { ...record, clinicId: null })).toThrowError(
      expect.objectContaining({ code: 'TENANT_SCOPE_MISMATCH' })
    );
  });

  it('resolves a profile and membership only when both belong to the same clinic', () => {
    const profile = { organizationId: 'org-1', clinicId: 'clinic-1' };

    expect(resolveMatchingTenantScope(profile, profile)).toEqual(profile);
    expect(() =>
      resolveMatchingTenantScope(profile, { organizationId: 'org-1', clinicId: 'clinic-2' })
    ).toThrowError(expect.objectContaining({ code: 'TENANT_SCOPE_MISMATCH' }));
    expect(() =>
      resolveMatchingTenantScope(profile, { organizationId: 'org-2', clinicId: 'clinic-1' })
    ).toThrowError(expect.objectContaining({ code: 'TENANT_SCOPE_MISMATCH' }));
  });

  it('rejects legacy records with incomplete tenant assignments', () => {
    expect(() =>
      resolveMatchingTenantScope(
        { organizationId: 'org-1', clinicId: 'clinic-1' },
        { organizationId: 'org-1', clinicId: null }
      )
    ).toThrowError(expect.objectContaining({ code: 'TENANT_SCOPE_MISMATCH' }));
  });
});
