import { describe, expect, it } from 'vitest';
import { buildAiTaskPrompt, getSupportedAiTaskKinds } from './tasks';
import type { AiContextEvidence } from './inference-contracts';

const evidence: AiContextEvidence = {
  id: 'evidence-1',
  profileId: 'profile-1',
  type: 'WEARABLE_SUMMARY',
  title: 'Weekly heart-rate trend',
  summary: 'Resting heart rate trending upward over 7 days.',
  sourceArtifactId: 'source-1',
  timelineEventId: 'timeline-1',
  clinicalDecisionId: null,
  auditEventId: 'audit-1',
  fhirResourceType: 'Observation',
  fhirResourceId: 'observation-1',
  confidence: 87,
  contentHash: 'hash-1'
};

describe('AI clinical task prompt builders', () => {
  it('builds conservative JSON-only prompts for every supported task', () => {
    for (const kind of getSupportedAiTaskKinds()) {
      const prompt = buildAiTaskPrompt({ kind, evidence: [evidence], locale: 'fr-CA' });

      expect(prompt.kind).toBe(kind);
      expect(prompt.messages[0]?.role).toBe('system');
      expect(prompt.messages[0]?.content).toContain('Return valid JSON only');
      expect(prompt.messages[0]?.content).toContain('never make autonomous clinical decisions');
      expect(prompt.messages[1]?.role).toBe('user');
      expect(prompt.expectedJsonShape).toEqual(expect.any(Object));

      const taskPayload = JSON.parse(prompt.messages[1]!.content);
      expect(taskPayload.task).toBe(kind);
      expect(taskPayload.locale).toBe('fr-CA');
      expect(taskPayload.evidence[0]).toMatchObject({
        id: 'evidence-1',
        type: 'WEARABLE_SUMMARY',
        fhirResourceType: 'Observation'
      });
    }
  });

  it('maps high-risk assistant use cases to auditable inference purposes', () => {
    expect(buildAiTaskPrompt({ kind: 'diagnosis-support-assistant', evidence: [evidence] }).purpose).toBe('DIAGNOSIS_SUPPORT');
    expect(buildAiTaskPrompt({ kind: 'patient-reminder-assistant', evidence: [evidence] }).purpose).toBe('PATIENT_REMINDER');
    expect(buildAiTaskPrompt({ kind: 'stock-reorder-prediction', evidence: [evidence] }).purpose).toBe('INVENTORY_FORECAST');
    expect(buildAiTaskPrompt({ kind: 'pseudonymized-analytics-export', evidence: [evidence] }).purpose).toBe('ANALYTICS_EXPORT');
  });
});
