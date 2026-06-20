import { describe, expect, it, vi } from 'vitest';
import { parseAiJsonObject, prepareAndRunAiTask } from './orchestrator';
import type { PolicyDecision } from '../access-policy';
import type { ClinicalContextPackage } from './context-package';
import type { AiGatewayConfig } from './gateway';
import type { AiContextEvidence } from './inference-contracts';

const evidence: AiContextEvidence = {
  id: 'evidence-1',
  profileId: 'profile-1',
  type: 'DOCUMENT',
  title: 'Lab PDF',
  summary: 'Glucose value was extracted from a lab report.',
  sourceArtifactId: 'source-1',
  timelineEventId: 'timeline-1',
  clinicalDecisionId: null,
  auditEventId: 'audit-1',
  fhirResourceType: 'DiagnosticReport',
  fhirResourceId: 'diagnostic-report-1',
  confidence: 92,
  contentHash: 'hash-1'
};

const config: AiGatewayConfig = {
  enabled: true,
  defaultProvider: 'openrouter',
  defaultModel: 'openai/gpt-oss-120b:free',
  timeoutMs: 10_000,
  providers: {
    openrouter: {
      apiKey: 'openrouter-key',
      baseUrl: 'https://openrouter.ai/api/v1'
    },
    openai: {
      apiKey: 'openai-key',
      baseUrl: 'https://api.openai.com/v1'
    },
    ollama: {
      baseUrl: 'http://localhost:11434'
    },
    perplexity: {
      apiKey: 'perplexity-key',
      baseUrl: 'https://api.perplexity.ai'
    },
    anthropic: {
      apiKey: 'anthropic-key',
      baseUrl: 'https://api.anthropic.com'
    }
  }
};

const allowedPolicy: PolicyDecision = { allowed: true, matchedBy: 'role', reason: 'Doctor can summarize evidence.' };
const contextPackage: ClinicalContextPackage = {
  profileId: 'profile-1',
  purpose: 'document-summarization',
  generatedAt: '2026-06-15T00:00:00.000Z',
  policyDecision: allowedPolicy,
  evidenceManifest: [
    {
      evidenceNodeId: evidence.id,
      type: evidence.type,
      title: evidence.title,
      summary: evidence.summary,
      sourceArtifactId: evidence.sourceArtifactId,
      fhirResourceType: evidence.fhirResourceType,
      fhirResourceId: evidence.fhirResourceId,
      confidence: evidence.confidence,
      contentHash: evidence.contentHash
    }
  ],
  fhirResources: [],
  deterministicFacts: { profile: { id: 'profile-1' } },
  missingContext: [],
  sourceArtifacts: []
};

describe('AI task orchestration', () => {
  it('prepares an auditable inference manifest and runs the configured provider', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: 'openai/gpt-oss-120b:free',
          choices: [
            {
              message: {
                content:
                  '{"summary":"ready","keyFindings":[],"dates":[],"abnormalSignals":[],"timelineCandidate":true,"needsHumanReview":true}'
              }
            }
          ]
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );

    const result = await prepareAndRunAiTask(
      {
        profileId: 'profile-1',
        requestedBy: 'user-1',
        policyDecision: allowedPolicy,
        task: { kind: 'document-summarization', locale: 'en' },
        evidence: [evidence],
        contextPackage
      },
      config,
      fetcher
    );

    expect(result.prepared.inferenceRun).toMatchObject({
      profileId: 'profile-1',
      purpose: 'DOCUMENT_EXTRACTION',
      status: 'REQUESTED',
      modelProvider: 'openrouter',
      modelName: 'openai/gpt-oss-120b:free'
    });
    expect(result.prepared.evidenceLinks).toEqual([{ evidenceNodeId: 'evidence-1', profileId: 'profile-1', useCase: 'context' }]);
    expect(result.response?.content).toContain('"summary":"ready"');
    expect(result.parsedOutput).toMatchObject({ summary: 'ready', needsHumanReview: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('does not call a provider when policy rejects the task', async () => {
    const fetcher = vi.fn<typeof fetch>();

    const result = await prepareAndRunAiTask(
      {
        profileId: 'profile-1',
        requestedBy: 'user-1',
        policyDecision: { allowed: false, reason: 'No consent for AI diagnosis support.' },
        task: { kind: 'diagnosis-support-assistant' },
        evidence: [evidence],
        contextPackage: {
          ...contextPackage,
          purpose: 'diagnosis-support-assistant',
          policyDecision: { allowed: false, reason: 'No consent for AI diagnosis support.' }
        }
      },
      config,
      fetcher
    );

    expect(result.prepared.inferenceRun.status).toBe('REJECTED_BY_POLICY');
    expect(result.skippedReason).toBe('REJECTED_BY_POLICY');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('keeps invalid provider JSON out of suggestion persistence', () => {
    expect(() => parseAiJsonObject('not json')).toThrow('not valid JSON');
    expect(() => parseAiJsonObject('[]')).toThrow('not an object');
  });
});
