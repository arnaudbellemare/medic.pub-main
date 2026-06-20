import type { AiInferenceRunInsert } from '@repo/database/schema';
import type { AiContextEvidence } from './inference-contracts';
import type { AiGatewayMessage } from './gateway';

export type AiTaskKind =
  | 'clinical-inbox-prioritization'
  | 'document-summarization'
  | 'duplicate-detection'
  | 'patient-match-suggestion'
  | 'stock-reorder-prediction'
  | 'pre-consultation-brief'
  | 'patient-reminder-assistant'
  | 'wearable-trend-summary'
  | 'diagnosis-support-assistant'
  | 'pseudonymized-analytics-export';

export type AiTaskPrompt = {
  kind: AiTaskKind;
  purpose: AiInferenceRunInsert['purpose'];
  messages: AiGatewayMessage[];
  expectedJsonShape: Record<string, unknown>;
};

export type BuildAiTaskPromptInput = {
  kind: AiTaskKind;
  patientLabel?: string;
  locale?: string;
  evidence: AiContextEvidence[];
  taskContext?: Record<string, unknown>;
};

const taskDefinitions: Record<
  AiTaskKind,
  {
    purpose: AiInferenceRunInsert['purpose'];
    instruction: string;
    expectedJsonShape: Record<string, unknown>;
  }
> = {
  'clinical-inbox-prioritization': {
    purpose: 'INBOX_TRIAGE',
    instruction:
      'Prioritize unresolved clinical inbox items. Use evidence provenance, urgency, safety risk, due dates, and missing-context signals. Do not invent facts.',
    expectedJsonShape: {
      priority: 'LOW | MEDIUM | HIGH | URGENT',
      reason: 'short human-readable reason',
      recommendedAction: 'approve_import | sign_note | open_document | prepare_appointment | reorder_stock | request_review',
      confidence: '0-1',
      missingContext: ['string']
    }
  },
  'document-summarization': {
    purpose: 'DOCUMENT_EXTRACTION',
    instruction:
      'Summarize a clinical document for review. Preserve source uncertainty, highlight dates, abnormal values, author, and whether the result should enter the patient timeline.',
    expectedJsonShape: {
      summary: 'short clinical summary',
      keyFindings: ['string'],
      dates: ['ISO date or source text'],
      abnormalSignals: ['string'],
      timelineCandidate: true,
      needsHumanReview: true
    }
  },
  'duplicate-detection': {
    purpose: 'DOCUMENT_EXTRACTION',
    instruction:
      'Compare candidate evidence and identify likely duplicates. Use source labels, hashes, timestamps, device names, patient context, and extracted values. Do not delete or merge anything.',
    expectedJsonShape: {
      duplicateLikelihood: '0-1',
      matchingEvidenceNodeIds: ['evidence-node-id'],
      reason: 'short comparison reason',
      recommendedAction: 'mark_duplicate | keep_separate | needs_review'
    }
  },
  'patient-match-suggestion': {
    purpose: 'DOCUMENT_EXTRACTION',
    instruction:
      'Suggest which patient profile an imported artifact may belong to using only supplied pseudonymized context. Flag ambiguity and never make a final match automatically.',
    expectedJsonShape: {
      suggestedProfileId: 'profile-id or null',
      matchConfidence: '0-1',
      matchedSignals: ['string'],
      ambiguityReasons: ['string'],
      recommendedAction: 'confirm_match | request_manual_review'
    }
  },
  'stock-reorder-prediction': {
    purpose: 'INVENTORY_FORECAST',
    instruction:
      'Forecast stock risk from current stock, expiry, consumption, appointments, and procedures. Recommend operational actions without creating orders automatically.',
    expectedJsonShape: {
      riskLevel: 'LOW | MEDIUM | HIGH | URGENT',
      reorderCandidates: [{ itemId: 'string', quantity: 'number', reason: 'string' }],
      expiryRisks: ['string'],
      assumptions: ['string']
    }
  },
  'pre-consultation-brief': {
    purpose: 'CLINICAL_SUMMARY',
    instruction:
      'Prepare a concise pre-consultation brief from approved patient evidence. Include recent events, open questions, medications if present, abnormal signals, and missing documents.',
    expectedJsonShape: {
      brief: 'clinician-ready paragraph',
      recentTimeline: ['string'],
      openQuestions: ['string'],
      safetySignals: ['string'],
      missingInformation: ['string']
    }
  },
  'patient-reminder-assistant': {
    purpose: 'PATIENT_REMINDER',
    instruction:
      'Draft a patient-friendly reminder. Be clear, non-alarming, and avoid diagnosis or treatment claims. Recommend contacting the clinic for medical concerns.',
    expectedJsonShape: {
      title: 'short title',
      message: 'patient-facing reminder text',
      channel: 'portal | sms | email',
      requiresClinicApproval: true
    }
  },
  'wearable-trend-summary': {
    purpose: 'WEARABLE_TREND',
    instruction:
      'Summarize wearable trends using time windows, baselines, missing data, and outliers. Do not diagnose. Mark signals that may be useful for clinician review.',
    expectedJsonShape: {
      trendSummary: 'short summary',
      notableChanges: ['string'],
      dataQualityIssues: ['string'],
      clinicianReviewSignals: ['string']
    }
  },
  'diagnosis-support-assistant': {
    purpose: 'DIAGNOSIS_SUPPORT',
    instruction:
      'Support clinician reasoning by organizing evidence, possible considerations, contradictions, and next questions. Do not present a diagnosis as final and do not replace clinician judgment.',
    expectedJsonShape: {
      considerations: ['string'],
      supportingEvidence: ['evidence-node-id'],
      contradictingEvidence: ['evidence-node-id'],
      suggestedQuestions: ['string'],
      safetyDisclaimer: 'string'
    }
  },
  'pseudonymized-analytics-export': {
    purpose: 'ANALYTICS_EXPORT',
    instruction:
      'Prepare a pseudonymized analytics/export plan. Remove direct identifiers, preserve cohort utility, and list re-identification risks and fields that must stay excluded.',
    expectedJsonShape: {
      exportSummary: 'short summary',
      allowedFields: ['string'],
      excludedFields: ['string'],
      reidentificationRisks: ['string'],
      reviewRequired: true
    }
  }
};

export const buildAiTaskPrompt = (input: BuildAiTaskPromptInput): AiTaskPrompt => {
  const definition = taskDefinitions[input.kind];
  const locale = input.locale ?? 'en';
  const evidenceManifest = input.evidence.map((item) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    summary: item.summary,
    fhirResourceType: item.fhirResourceType,
    fhirResourceId: item.fhirResourceId,
    confidence: item.confidence,
    contentHash: item.contentHash
  }));

  return {
    kind: input.kind,
    purpose: definition.purpose,
    expectedJsonShape: definition.expectedJsonShape,
    messages: [
      {
        role: 'system',
        content: [
          'You are Medic.pub clinical workflow assistance infrastructure.',
          'Return valid JSON only.',
          'Never claim to be a doctor, never make autonomous clinical decisions, and never invent missing patient facts.',
          'Every recommendation must be explainable from supplied evidence and must remain human-reviewable.',
          'Do not include direct identifiers unless they were explicitly included in the task context.'
        ].join(' ')
      },
      {
        role: 'user',
        content: JSON.stringify(
          {
            task: input.kind,
            locale,
            patientLabel: input.patientLabel ?? 'current-profile',
            instruction: definition.instruction,
            expectedJsonShape: definition.expectedJsonShape,
            evidence: evidenceManifest,
            taskContext: input.taskContext ?? {}
          },
          null,
          2
        )
      }
    ]
  };
};

export const getSupportedAiTaskKinds = (): AiTaskKind[] => Object.keys(taskDefinitions) as AiTaskKind[];
