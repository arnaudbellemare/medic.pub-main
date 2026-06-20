import { buildHistoryIntegrityRecord, canonicalize, prepareAiInference, sha256Hex } from './inference-contracts';
import type { AiContextEvidence } from './inference-contracts';
import { describe, expect, it } from 'vitest';

const evidence: AiContextEvidence = {
  id: 'evidence-1',
  profileId: 'profile-1',
  type: 'DOCUMENT',
  title: 'Lab result',
  summary: 'Reviewed glucose lab result',
  sourceArtifactId: 'source-1',
  timelineEventId: 'timeline-1',
  clinicalDecisionId: 'decision-1',
  auditEventId: 'audit-1',
  fhirResourceType: 'DiagnosticReport',
  fhirResourceId: 'diagnostic-report-1',
  confidence: 99,
  contentHash: 'hash-1'
};

describe('AI inference contracts', () => {
  it('prepares permissioned inference runs with evidence manifests', () => {
    const prepared = prepareAiInference({
      profileId: 'profile-1',
      organizationId: 'org-1',
      clinicId: 'clinic-1',
      requestedBy: 'user-1',
      purpose: 'CLINICAL_SUMMARY',
      policyDecision: { allowed: true, matchedBy: 'role', reason: 'Doctor can summarize chart.' },
      prompt: 'Summarize recent lab results',
      evidence: [evidence],
      model: { provider: 'internal', name: 'future-model', version: '0' }
    });

    expect(prepared.inferenceRun).toMatchObject({
      profileId: 'profile-1',
      status: 'REQUESTED',
      purpose: 'CLINICAL_SUMMARY',
      requestedBy: 'user-1'
    });
    expect(prepared.evidenceLinks).toEqual([{ evidenceNodeId: 'evidence-1', profileId: 'profile-1', useCase: 'context' }]);
    expect(prepared.contextManifest.evidence[0]).toMatchObject({
      evidenceNodeId: 'evidence-1',
      fhirResourceType: 'DiagnosticReport'
    });
  });

  it('records rejected inference requests without attaching evidence', () => {
    const prepared = prepareAiInference({
      profileId: 'profile-1',
      requestedBy: 'user-1',
      purpose: 'DIAGNOSIS_SUPPORT',
      policyDecision: { allowed: false, reason: 'No consent for diagnosis support.' },
      prompt: 'Suggest differential diagnosis',
      evidence: [evidence]
    });

    expect(prepared.inferenceRun.status).toBe('REJECTED_BY_POLICY');
    expect(prepared.evidenceLinks).toHaveLength(0);
    expect(prepared.contextManifest.evidence).toHaveLength(0);
  });

  it('rejects cross-profile evidence before AI context can be built', () => {
    expect(() =>
      prepareAiInference({
        profileId: 'profile-1',
        requestedBy: 'user-1',
        purpose: 'WEARABLE_TREND',
        policyDecision: { allowed: true, matchedBy: 'consent', reason: 'Wearable sharing consent.' },
        prompt: 'Summarize wearable trend',
        evidence: [{ ...evidence, id: 'wrong-profile-evidence', profileId: 'profile-2' }]
      })
    ).toThrow('does not belong to profile profile-1');
  });

  it('creates deterministic canonical hashes for audit integrity', () => {
    expect(canonicalize({ b: 2, a: 1 })).toBe(canonicalize({ a: 1, b: 2 }));
    expect(sha256Hex('same')).toBe(sha256Hex('same'));

    const integrity = buildHistoryIntegrityRecord(
      {
        id: 'history-1',
        profileId: 'profile-1',
        timestamp: '2026-06-14T00:00:00.000Z',
        userId: 'user-1',
        action: 'READ',
        resourceType: 'DOCUMENT',
        resourceId: 'document-1',
        success: true
      },
      'previous-hash'
    );

    expect(integrity).toMatchObject({
      historyId: 'history-1',
      profileId: 'profile-1',
      previousHash: 'previous-hash',
      algorithm: 'sha256'
    });
    expect(integrity.currentHash).toHaveLength(64);
    expect(integrity.canonicalPayloadHash).toHaveLength(64);
  });
});
