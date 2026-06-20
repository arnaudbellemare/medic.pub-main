import { z } from 'zod';
import type { AiTaskKind } from './tasks';

const confidenceSchema = z.number().min(0).max(1);
const nonEmptyString = z.string().trim().min(1);

export const inboxPrioritizationOutputSchema = z.object({
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  reason: nonEmptyString.max(1200),
  recommendedAction: z.enum([
    'approve_import',
    'sign_note',
    'open_document',
    'prepare_appointment',
    'reorder_stock',
    'request_review'
  ]),
  confidence: confidenceSchema,
  missingContext: z.array(z.string().trim().max(500)).default([])
});

export const documentSummaryOutputSchema = z.object({
  summary: nonEmptyString.max(3000),
  keyFindings: z.array(z.string().trim().max(1000)).default([]),
  dates: z.array(z.string().trim().max(120)).default([]),
  abnormalSignals: z.array(z.string().trim().max(1000)).default([]),
  timelineCandidate: z.boolean(),
  needsHumanReview: z.boolean()
});

export const duplicateDetectionOutputSchema = z.object({
  duplicateLikelihood: confidenceSchema,
  matchingEvidenceNodeIds: z.array(z.string().uuid()).default([]),
  reason: nonEmptyString.max(1500),
  recommendedAction: z.enum(['mark_duplicate', 'keep_separate', 'needs_review'])
});

export const patientMatchOutputSchema = z.object({
  suggestedProfileId: z.string().uuid().nullable(),
  matchConfidence: confidenceSchema,
  matchedSignals: z.array(z.string().trim().max(500)).default([]),
  ambiguityReasons: z.array(z.string().trim().max(500)).default([]),
  recommendedAction: z.enum(['confirm_match', 'request_manual_review'])
});

export const stockReorderPredictionOutputSchema = z.object({
  riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  reorderCandidates: z
    .array(
      z.object({
        itemId: z.string().trim().min(1),
        quantity: z.number().nonnegative(),
        reason: nonEmptyString.max(1000)
      })
    )
    .default([]),
  expiryRisks: z.array(z.string().trim().max(1000)).default([]),
  assumptions: z.array(z.string().trim().max(1000)).default([])
});

export const preConsultationBriefOutputSchema = z.object({
  brief: nonEmptyString.max(4000),
  recentTimeline: z.array(z.string().trim().max(1000)).default([]),
  openQuestions: z.array(z.string().trim().max(1000)).default([]),
  safetySignals: z.array(z.string().trim().max(1000)).default([]),
  missingInformation: z.array(z.string().trim().max(1000)).default([])
});

export const patientReminderOutputSchema = z.object({
  title: nonEmptyString.max(140),
  message: nonEmptyString.max(2000),
  channel: z.enum(['portal', 'sms', 'email']),
  requiresClinicApproval: z.literal(true)
});

export const wearableTrendSummaryOutputSchema = z.object({
  trendSummary: nonEmptyString.max(3000),
  notableChanges: z.array(z.string().trim().max(1000)).default([]),
  dataQualityIssues: z.array(z.string().trim().max(1000)).default([]),
  clinicianReviewSignals: z.array(z.string().trim().max(1000)).default([])
});

export const diagnosisSupportOutputSchema = z.object({
  considerations: z.array(z.string().trim().max(1000)).default([]),
  supportingEvidence: z.array(z.string().uuid()).default([]),
  contradictingEvidence: z.array(z.string().uuid()).default([]),
  suggestedQuestions: z.array(z.string().trim().max(1000)).default([]),
  safetyDisclaimer: nonEmptyString.max(1000)
});

export const analyticsExportOutputSchema = z.object({
  exportSummary: nonEmptyString.max(3000),
  allowedFields: z.array(z.string().trim().max(200)).default([]),
  excludedFields: z.array(z.string().trim().max(200)).default([]),
  reidentificationRisks: z.array(z.string().trim().max(1000)).default([]),
  reviewRequired: z.literal(true)
});

export const aiTaskOutputSchemas = {
  'clinical-inbox-prioritization': inboxPrioritizationOutputSchema,
  'document-summarization': documentSummaryOutputSchema,
  'duplicate-detection': duplicateDetectionOutputSchema,
  'patient-match-suggestion': patientMatchOutputSchema,
  'stock-reorder-prediction': stockReorderPredictionOutputSchema,
  'pre-consultation-brief': preConsultationBriefOutputSchema,
  'patient-reminder-assistant': patientReminderOutputSchema,
  'wearable-trend-summary': wearableTrendSummaryOutputSchema,
  'diagnosis-support-assistant': diagnosisSupportOutputSchema,
  'pseudonymized-analytics-export': analyticsExportOutputSchema
} satisfies Record<AiTaskKind, z.ZodTypeAny>;

export type AiTaskOutput<K extends AiTaskKind = AiTaskKind> = z.infer<(typeof aiTaskOutputSchemas)[K]>;
export type DocumentSummaryOutput = z.infer<typeof documentSummaryOutputSchema>;

export const validateAiTaskOutput = <K extends AiTaskKind>(kind: K, output: unknown): AiTaskOutput<K> =>
  aiTaskOutputSchemas[kind].parse(output) as AiTaskOutput<K>;
