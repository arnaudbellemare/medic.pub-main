import { evaluateAccessPolicy } from './evaluate';
import type { PolicyRequest } from './types';
import { describe, expect, it } from 'vitest';

const baseRequest: Omit<PolicyRequest, 'actor' | 'action' | 'resource'> = {
  context: {
    profileId: 'profile-1',
    organizationId: 'org-1',
    clinicId: 'clinic-1',
    now: new Date('2026-01-01T00:00:00.000Z')
  }
};

describe('access policy evaluator', () => {
  it('allows patient self access to portal-safe resources but denies admin resources', () => {
    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        actor: { userId: 'patient-1', relationship: 'SELF' },
        action: 'read',
        resource: 'document'
      })
    ).toMatchObject({ allowed: true, matchedBy: 'relationship' });

    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        actor: { userId: 'patient-1', relationship: 'SELF' },
        action: 'read',
        resource: 'admin'
      })
    ).toMatchObject({ allowed: false });
  });

  it('requires explicit consent for sensitive helper access', () => {
    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        context: { ...baseRequest.context, sensitive: true },
        actor: { userId: 'helper-1', relationship: 'FAMILY_HELPER_FOR' },
        action: 'read',
        resource: 'document'
      })
    ).toMatchObject({ allowed: false });

    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        context: { ...baseRequest.context, sensitive: true },
        actor: {
          userId: 'helper-1',
          relationship: 'FAMILY_HELPER_FOR',
          consentGrants: [{ resource: 'document', actions: ['read'], expiresAt: '2026-02-01T00:00:00.000Z' }]
        },
        action: 'read',
        resource: 'document'
      })
    ).toMatchObject({ allowed: true, matchedBy: 'consent' });
  });

  it('keeps billing and technician access scoped to their operational areas', () => {
    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        actor: { userId: 'billing-1', clinicRole: 'FINANCE' },
        action: 'update',
        resource: 'billing'
      })
    ).toMatchObject({ allowed: true, matchedBy: 'role' });

    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        actor: { userId: 'billing-1', clinicRole: 'FINANCE' },
        action: 'read',
        resource: 'history'
      })
    ).toMatchObject({ allowed: false });

    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        actor: { userId: 'tech-1', clinicRole: 'TECHNICIAN' },
        action: 'approve',
        resource: 'deviceImport'
      })
    ).toMatchObject({ allowed: true, matchedBy: 'role' });
  });

  it('allows admin and break-glass emergency reads with explicit reasons', () => {
    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        actor: { userId: 'admin-1', clinicRole: 'ADMIN' },
        action: 'delete',
        resource: 'member'
      })
    ).toMatchObject({ allowed: true, matchedBy: 'admin' });

    expect(
      evaluateAccessPolicy({
        ...baseRequest,
        context: { ...baseRequest.context, emergency: true },
        actor: { userId: 'doctor-1', relationship: 'NONE' },
        action: 'read',
        resource: 'document'
      })
    ).toMatchObject({ allowed: true, matchedBy: 'emergency' });
  });
});
