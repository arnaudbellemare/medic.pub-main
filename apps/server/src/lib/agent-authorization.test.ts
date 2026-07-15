import { authorizeAgentRequest } from './agent-authorization';
import { describe, expect, it } from 'vitest';

const grant = { organizationId: 'org-1', clinicId: 'clinic-1', profileId: 'patient-1', purpose: 'appointment-prep',
  allowedTools: ['patient.get_changes_since'], scopes: ['patient.read', 'timeline.read'], expiresAt: '2027-01-01T00:00:00Z' };
const request = { organizationId: 'org-1', clinicId: 'clinic-1', profileId: 'patient-1', purpose: 'appointment-prep',
  tool: 'patient.get_changes_since', requiredScopes: ['patient.read', 'timeline.read'] };

describe('agent authorization', () => {
  it('allows only exact active purpose, tool, tenant, patient, and scope matches', () => {
    expect(authorizeAgentRequest(grant, request, new Date('2026-07-10'))).toEqual(expect.objectContaining({ allowed: true }));
    expect(authorizeAgentRequest(grant, { ...request, profileId: 'patient-2' }, new Date('2026-07-10')).allowed).toBe(false);
    expect(authorizeAgentRequest(grant, { ...request, purpose: 'analytics' }, new Date('2026-07-10')).allowed).toBe(false);
    expect(authorizeAgentRequest(grant, { ...request, requiredScopes: ['patient.write'] }, new Date('2026-07-10')).allowed).toBe(false);
  });
  it('rejects expired and revoked grants', () => {
    expect(authorizeAgentRequest(grant, request, new Date('2028-01-01')).allowed).toBe(false);
    expect(authorizeAgentRequest({ ...grant, revokedAt: '2026-07-01' }, request, new Date('2026-07-10')).allowed).toBe(false);
  });
});
