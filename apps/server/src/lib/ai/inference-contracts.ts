import { createHash } from 'node:crypto';
import type {
  AiInferenceEvidenceInsert,
  AiInferenceRunInsert,
  EvidenceNode,
  History,
  HistoryIntegrityInsert
} from '@repo/database/schema';
import type { PolicyDecision } from '../access-policy';

export type AiContextEvidence = Pick<
  EvidenceNode,
  | 'id'
  | 'profileId'
  | 'type'
  | 'title'
  | 'summary'
  | 'sourceArtifactId'
  | 'timelineEventId'
  | 'clinicalDecisionId'
  | 'auditEventId'
  | 'fhirResourceType'
  | 'fhirResourceId'
  | 'confidence'
  | 'contentHash'
>;

export type PrepareAiInferenceInput = {
  profileId: string;
  organizationId?: string | null;
  clinicId?: string | null;
  requestedBy: string;
  purpose: AiInferenceRunInsert['purpose'];
  policyDecision: PolicyDecision;
  prompt: string;
  evidence: AiContextEvidence[];
  model?: {
    provider?: string;
    name?: string;
    version?: string;
  };
};

export type PreparedAiInference = {
  inferenceRun: AiInferenceRunInsert;
  evidenceLinks: Omit<AiInferenceEvidenceInsert, 'inferenceRunId'>[];
  contextManifest: {
    profileId: string;
    purpose: AiInferenceRunInsert['purpose'];
    promptHash: string;
    evidence: Array<{
      evidenceNodeId: string;
      type: EvidenceNode['type'];
      title: string;
      fhirResourceType?: string | null;
      fhirResourceId?: string | null;
      confidence?: number | null;
      contentHash?: string | null;
    }>;
  };
};

export const prepareAiInference = (input: PrepareAiInferenceInput): PreparedAiInference => {
  if (!input.policyDecision.allowed) {
    return {
      inferenceRun: {
        profileId: input.profileId,
        organizationId: input.organizationId,
        clinicId: input.clinicId,
        requestedBy: input.requestedBy,
        purpose: input.purpose,
        status: 'REJECTED_BY_POLICY',
        modelProvider: input.model?.provider,
        modelName: input.model?.name,
        modelVersion: input.model?.version,
        policyDecision: input.policyDecision,
        promptHash: sha256Hex(input.prompt),
        inputSummary: {
          evidenceCount: input.evidence.length,
          rejectedReason: input.policyDecision.reason
        }
      },
      evidenceLinks: [],
      contextManifest: {
        profileId: input.profileId,
        purpose: input.purpose,
        promptHash: sha256Hex(input.prompt),
        evidence: []
      }
    };
  }

  const invalidEvidence = input.evidence.find((evidence) => evidence.profileId !== input.profileId);
  if (invalidEvidence) {
    throw new Error(`Evidence node ${invalidEvidence.id} does not belong to profile ${input.profileId}`);
  }

  const promptHash = sha256Hex(input.prompt);
  const contextManifest = {
    profileId: input.profileId,
    purpose: input.purpose,
    promptHash,
    evidence: input.evidence.map((evidence) => ({
      evidenceNodeId: evidence.id,
      type: evidence.type,
      title: evidence.title,
      fhirResourceType: evidence.fhirResourceType,
      fhirResourceId: evidence.fhirResourceId,
      confidence: evidence.confidence,
      contentHash: evidence.contentHash
    }))
  };

  return {
    inferenceRun: {
      profileId: input.profileId,
      organizationId: input.organizationId,
      clinicId: input.clinicId,
      requestedBy: input.requestedBy,
      purpose: input.purpose,
      status: 'REQUESTED',
      modelProvider: input.model?.provider,
      modelName: input.model?.name,
      modelVersion: input.model?.version,
      policyDecision: input.policyDecision,
      promptHash,
      inputSummary: contextManifest
    },
    evidenceLinks: input.evidence.map((evidence) => ({
      evidenceNodeId: evidence.id,
      profileId: evidence.profileId,
      useCase: 'context'
    })),
    contextManifest
  };
};

export const buildHistoryIntegrityRecord = (
  history: Pick<History, 'id' | 'profileId' | 'timestamp' | 'userId' | 'action' | 'resourceType' | 'resourceId' | 'success'>,
  previousHash?: string | null
): HistoryIntegrityInsert => {
  const canonicalPayload = canonicalize({
    id: history.id,
    profileId: history.profileId,
    timestamp: history.timestamp,
    userId: history.userId,
    action: history.action,
    resourceType: history.resourceType,
    resourceId: history.resourceId,
    success: history.success
  });
  const canonicalPayloadHash = sha256Hex(canonicalPayload);
  const currentHash = sha256Hex(
    canonicalize({
      previousHash: previousHash || null,
      canonicalPayloadHash
    })
  );

  return {
    historyId: history.id,
    profileId: history.profileId,
    previousHash: previousHash || null,
    currentHash,
    canonicalPayloadHash,
    algorithm: 'sha256'
  };
};

export const sha256Hex = (value: string) => createHash('sha256').update(value).digest('hex');

export const canonicalize = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalize(item)).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalize(item)}`)
      .join(',')}}`;
  }

  return JSON.stringify(value);
};

