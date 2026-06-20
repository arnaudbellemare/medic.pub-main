import { describe, expect, it } from 'vitest';
import { buildClinicalContextPackage } from './context-package';
import type { AiContextEvidence } from './inference-contracts';
import type { Document, Profile, SourceArtifact } from '@repo/database/schema';

const profile: Profile = {
  id: 'profile-1',
  organizationId: 'org-1',
  clinicId: 'clinic-1',
  firstName: 'Patient',
  lastName: 'Example',
  email: 'patient@example.com',
  dateOfBirth: '1990-01-01',
  address: '123 Clinic Street',
  phoneNumber: '555-0100',
  notes: '',
  gender: 'female',
  imagePath: null,
  createdAt: '2026-06-14T00:00:00.000Z',
  updatedAt: '2026-06-14T00:00:00.000Z',
  deletedAt: null
};

const document: Document = {
  id: '00000000-0000-0000-0000-000000000010',
  profileId: 'profile-1',
  title: 'Lab PDF',
  path: 'profiles/profile-1/lab.pdf',
  description: 'Uploaded lab report',
  type: 'LAB_RESULT',
  source: 'CLINIC_UPLOAD',
  timestamp: '2026-06-14T00:00:00.000Z',
  createdAt: '2026-06-14T00:00:00.000Z',
  updatedAt: '2026-06-14T00:00:00.000Z',
  deletedAt: null
};

const artifact: SourceArtifact = {
  id: '00000000-0000-0000-0000-000000000011',
  profileId: 'profile-1',
  kind: 'DOCUMENT',
  sourceId: document.id,
  label: 'Lab PDF',
  objectKey: document.path,
  checksum: 'hash',
  mimeType: 'application/pdf',
  capturedBy: 'user-1',
  capturedAt: '2026-06-14T00:00:00.000Z',
  metadata: {},
  createdAt: '2026-06-14T00:00:00.000Z',
  updatedAt: '2026-06-14T00:00:00.000Z',
  deletedAt: null
};

const evidence: AiContextEvidence = {
  id: '00000000-0000-0000-0000-000000000012',
  profileId: 'profile-1',
  type: 'DOCUMENT',
  title: 'Lab evidence',
  summary: 'Lab report evidence',
  sourceArtifactId: artifact.id,
  timelineEventId: null,
  clinicalDecisionId: null,
  auditEventId: null,
  fhirResourceType: 'DocumentReference',
  fhirResourceId: document.id,
  confidence: 100,
  contentHash: 'hash'
};

describe('ClinicalContextPackage builder', () => {
  it('builds a minimized auditable context package with FHIR projections', () => {
    const contextPackage = buildClinicalContextPackage({
      profile,
      taskKind: 'document-summarization',
      policyDecision: { allowed: true, matchedBy: 'role', reason: 'Document read allowed.' },
      evidence: [evidence],
      documents: [document],
      sourceArtifacts: [artifact],
      deterministicFacts: { selectedDocumentId: document.id }
    });

    expect(contextPackage.profileId).toBe('profile-1');
    expect(contextPackage.evidenceManifest[0]?.evidenceNodeId).toBe(evidence.id);
    expect(contextPackage.fhirResources.map((resource) => (resource as { resourceType: string }).resourceType)).toEqual([
      'Patient',
      'DocumentReference'
    ]);
    expect(contextPackage.sourceArtifacts[0]?.objectKey).toBe(document.path);
  });

  it('rejects cross-profile evidence before prompt packaging', () => {
    expect(() =>
      buildClinicalContextPackage({
        profile,
        taskKind: 'document-summarization',
        policyDecision: { allowed: true, reason: 'Allowed' },
        evidence: [{ ...evidence, profileId: 'profile-2' }]
      })
    ).toThrow('does not belong to profile profile-1');
  });
});
