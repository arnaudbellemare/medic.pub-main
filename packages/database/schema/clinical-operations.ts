import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { history } from './history';
import { profile } from './profile';
import { clinic, organization } from './tenant';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const reviewItemKindEnum = pgEnum('review_item_kind', [
  'DEVICE_IMPORT',
  'UNSIGNED_CONSULTATION',
  'PATIENT_DOCUMENT',
  'STOCK_ALERT',
  'APPOINTMENT_PREP',
  'BILLING_HANDOFF',
  'OTHER'
]);

export const reviewItemStatusEnum = pgEnum('review_item_status', [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
  'DUPLICATE',
  'CANCELLED'
]);

export const reviewItemPriorityEnum = pgEnum('review_item_priority', ['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const sourceArtifactKindEnum = pgEnum('source_artifact_kind', [
  'DOCUMENT',
  'DEVICE_IMPORT',
  'CLINICAL_SESSION',
  'APPOINTMENT',
  'STOCK_MOVEMENT',
  'HISTORY_EVENT',
  'EXTERNAL_REFERENCE',
  'OTHER'
]);

export const timelineEventKindEnum = pgEnum('timeline_event_kind', [
  'DOCUMENT_UPLOADED',
  'DEVICE_RESULT_IMPORTED',
  'CONSULTATION_CREATED',
  'CONSULTATION_SIGNED',
  'DIAGNOSIS_UPDATED',
  'PRESCRIPTION_ADDED',
  'STOCK_DISPENSED',
  'APPOINTMENT_OCCURRED',
  'PORTAL_SHARED',
  'AUDIT_EVENT',
  'OTHER'
]);

export const clinicalDecisionStatusEnum = pgEnum('clinical_decision_status', [
  'PROPOSED',
  'ACCEPTED',
  'REJECTED',
  'SUPERSEDED',
  'SIGNED'
]);

export const domainEventTypeEnum = pgEnum('domain_event_type', [
  'DEVICE_IMPORT_CREATED',
  'DEVICE_IMPORT_REVIEWED',
  'CONSULTATION_CREATED',
  'CONSULTATION_SIGNED',
  'DOCUMENT_UPLOADED',
  'DOCUMENT_APPROVED',
  'STOCK_LOW',
  'STOCK_DISPENSED',
  'APPOINTMENT_CREATED',
  'PORTAL_ITEM_PUBLISHED',
  'AUDIT_ARCHIVE_CREATED',
  'OTHER'
]);

export const domainEventStatusEnum = pgEnum('domain_event_status', ['PENDING', 'PROCESSED', 'FAILED', 'IGNORED']);

export const evidenceNodeTypeEnum = pgEnum('evidence_node_type', [
  'DOCUMENT',
  'DEVICE_RESULT',
  'WEARABLE_SUMMARY',
  'CONSULTATION',
  'DIAGNOSIS',
  'PRESCRIPTION',
  'APPOINTMENT',
  'AUDIT',
  'AI_OUTPUT',
  'OTHER'
]);

export const evidenceEdgeRelationshipEnum = pgEnum('evidence_edge_relationship', [
  'SOURCE_OF',
  'SUPPORTS',
  'CONTRADICTS',
  'SUPERSEDES',
  'DERIVED_FROM',
  'REVIEWED_BY',
  'PUBLISHED_TO_PORTAL',
  'REJECTED_AS_DUPLICATE',
  'GENERATED_BY_AI',
  'OTHER'
]);

export const aiInferencePurposeEnum = pgEnum('ai_inference_purpose', [
  'CLINICAL_SUMMARY',
  'PATIENT_REMINDER',
  'INBOX_TRIAGE',
  'INVENTORY_FORECAST',
  'DIAGNOSIS_SUPPORT',
  'WEARABLE_TREND',
  'DOCUMENT_EXTRACTION',
  'ANALYTICS_EXPORT',
  'OTHER'
]);

export const aiInferenceStatusEnum = pgEnum('ai_inference_status', [
  'REQUESTED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
  'REJECTED_BY_POLICY'
]);

export const aiSuggestionStatusEnum = pgEnum('ai_suggestion_status', [
  'DRAFT',
  'NEEDS_REVIEW',
  'ACCEPTED',
  'REJECTED',
  'SUPERSEDED'
]);

export const reviewItem = pgTable(
  'review_item',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    organizationId: t.uuid().references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t.uuid().references(() => clinic.id, { onDelete: 'cascade' }),
    kind: reviewItemKindEnum().notNull().default('OTHER'),
    status: reviewItemStatusEnum().notNull().default('OPEN'),
    priority: reviewItemPriorityEnum().notNull().default('MEDIUM'),
    title: t.varchar().notNull(),
    summary: t.text().notNull().default(''),
    sourceType: sourceArtifactKindEnum().notNull().default('OTHER'),
    sourceId: t.uuid(),
    sourceLabel: t.varchar(),
    assignedRole: t.varchar(),
    assignedUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    dueAt: t.timestamp({ mode: 'string' }),
    resolvedAt: t.timestamp({ mode: 'string' }),
    resolvedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    resolutionReason: t.text(),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('review_item_profile_status_priority_idx').on(table.profileId, table.status, table.priority),
    index('review_item_profile_kind_status_idx').on(table.profileId, table.kind, table.status),
    index('review_item_profile_due_idx').on(table.profileId, table.dueAt),
    index('review_item_scope_status_idx').on(table.organizationId, table.clinicId, table.status),
    uniqueIndex('review_item_open_source_unique_idx')
      .on(table.profileId, table.sourceType, table.sourceId, table.kind)
      .where(sql`status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')`)
  ]
);

export const sourceArtifact = pgTable(
  'source_artifact',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    kind: sourceArtifactKindEnum().notNull().default('OTHER'),
    sourceId: t.uuid(),
    label: t.varchar().notNull(),
    objectKey: t.varchar(),
    checksum: t.varchar(),
    mimeType: t.varchar(),
    capturedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    capturedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('source_artifact_profile_kind_idx').on(table.profileId, table.kind),
    index('source_artifact_profile_source_idx').on(table.profileId, table.sourceId)
  ]
);

export const clinicalDecision = pgTable(
  'clinical_decision',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    status: clinicalDecisionStatusEnum().notNull().default('PROPOSED'),
    title: t.varchar().notNull(),
    rationale: t.text().notNull().default(''),
    decision: t.text().notNull().default(''),
    sourceArtifactId: t.uuid().references(() => sourceArtifact.id, { onDelete: 'set null' }),
    timelineEventId: t.uuid(),
    decidedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    decidedAt: t.timestamp({ mode: 'string' }),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('clinical_decision_profile_status_idx').on(table.profileId, table.status),
    index('clinical_decision_profile_decided_idx').on(table.profileId, table.decidedAt)
  ]
);

export const timelineEvent = pgTable(
  'timeline_event',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    kind: timelineEventKindEnum().notNull().default('OTHER'),
    occurredAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    title: t.varchar().notNull(),
    summary: t.text().notNull().default(''),
    sourceArtifactId: t.uuid().references(() => sourceArtifact.id, { onDelete: 'set null' }),
    clinicalDecisionId: t.uuid().references(() => clinicalDecision.id, { onDelete: 'set null' }),
    auditEventId: t.uuid().references(() => history.id, { onDelete: 'set null' }),
    actorUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    clinicianName: t.varchar(),
    deviceName: t.varchar(),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('timeline_event_profile_occurred_idx').on(table.profileId, table.occurredAt),
    index('timeline_event_profile_kind_idx').on(table.profileId, table.kind)
  ]
);

export const domainEvent = pgTable(
  'domain_event',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t.uuid().references(() => profile.id, { onDelete: 'cascade' }),
    organizationId: t.uuid().references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t.uuid().references(() => clinic.id, { onDelete: 'cascade' }),
    type: domainEventTypeEnum().notNull().default('OTHER'),
    status: domainEventStatusEnum().notNull().default('PENDING'),
    aggregateType: t.varchar().notNull(),
    aggregateId: t.uuid(),
    idempotencyKey: t.varchar().notNull(),
    payload: jsonb().notNull().default({}),
    occurredAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    processedAt: t.timestamp({ mode: 'string' }),
    errorMessage: t.text(),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('domain_event_idempotency_key_idx').on(table.idempotencyKey),
    index('domain_event_profile_status_idx').on(table.profileId, table.status),
    index('domain_event_type_status_idx').on(table.type, table.status),
    index('domain_event_scope_status_idx').on(table.organizationId, table.clinicId, table.status)
  ]
);

export const evidenceNode = pgTable(
  'evidence_node',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    organizationId: t.uuid().references(() => organization.id, { onDelete: 'set null' }),
    clinicId: t.uuid().references(() => clinic.id, { onDelete: 'set null' }),
    type: evidenceNodeTypeEnum().notNull().default('OTHER'),
    title: t.varchar().notNull(),
    summary: t.text().notNull().default(''),
    sourceArtifactId: t.uuid().references(() => sourceArtifact.id, { onDelete: 'set null' }),
    timelineEventId: t.uuid().references(() => timelineEvent.id, { onDelete: 'set null' }),
    clinicalDecisionId: t.uuid().references(() => clinicalDecision.id, { onDelete: 'set null' }),
    auditEventId: t.uuid().references(() => history.id, { onDelete: 'set null' }),
    fhirResourceType: t.varchar(),
    fhirResourceId: t.varchar(),
    fhirVersion: t.varchar(),
    authoredBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    authoredAt: t.timestamp({ mode: 'string' }),
    signedAt: t.timestamp({ mode: 'string' }),
    confidence: t.integer(),
    contentHash: t.varchar(),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('evidence_node_profile_type_idx').on(table.profileId, table.type),
    index('evidence_node_profile_created_idx').on(table.profileId, table.createdAt),
    index('evidence_node_source_artifact_idx').on(table.sourceArtifactId),
    index('evidence_node_timeline_event_idx').on(table.timelineEventId),
    index('evidence_node_fhir_idx').on(table.fhirResourceType, table.fhirResourceId)
  ]
);

export const evidenceEdge = pgTable(
  'evidence_edge',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    fromEvidenceNodeId: t
      .uuid()
      .notNull()
      .references(() => evidenceNode.id, { onDelete: 'cascade' }),
    toEvidenceNodeId: t
      .uuid()
      .notNull()
      .references(() => evidenceNode.id, { onDelete: 'cascade' }),
    relationship: evidenceEdgeRelationshipEnum().notNull().default('OTHER'),
    createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    auditEventId: t.uuid().references(() => history.id, { onDelete: 'set null' }),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('evidence_edge_profile_relationship_idx').on(table.profileId, table.relationship),
    index('evidence_edge_from_idx').on(table.fromEvidenceNodeId),
    index('evidence_edge_to_idx').on(table.toEvidenceNodeId),
    uniqueIndex('evidence_edge_unique_idx').on(
      table.profileId,
      table.fromEvidenceNodeId,
      table.toEvidenceNodeId,
      table.relationship
    )
  ]
);

export const reviewItemTransition = pgTable(
  'review_item_transition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    reviewItemId: t
      .uuid()
      .notNull()
      .references(() => reviewItem.id, { onDelete: 'cascade' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    fromStatus: reviewItemStatusEnum(),
    toStatus: reviewItemStatusEnum().notNull(),
    action: t.varchar().notNull(),
    actorUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    reason: t.text(),
    auditEventId: t.uuid().references(() => history.id, { onDelete: 'set null' }),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('review_item_transition_item_idx').on(table.reviewItemId, table.createdAt),
    index('review_item_transition_profile_idx').on(table.profileId, table.createdAt)
  ]
);

export const historyIntegrity = pgTable(
  'history_integrity',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    historyId: t
      .uuid()
      .notNull()
      .references(() => history.id, { onDelete: 'cascade' }),
    profileId: t.uuid().references(() => profile.id, { onDelete: 'cascade' }),
    previousHash: t.varchar(),
    currentHash: t.varchar().notNull(),
    canonicalPayloadHash: t.varchar().notNull(),
    algorithm: t.varchar().notNull().default('sha256'),
    createdAt: t.timestamp({ mode: 'string' }).notNull().defaultNow()
  }),
  (table) => [
    uniqueIndex('history_integrity_history_unique_idx').on(table.historyId),
    index('history_integrity_profile_created_idx').on(table.profileId, table.createdAt),
    index('history_integrity_current_hash_idx').on(table.currentHash)
  ]
);

export const aiInferenceRun = pgTable(
  'ai_inference_run',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t.uuid().references(() => profile.id, { onDelete: 'set null' }),
    organizationId: t.uuid().references(() => organization.id, { onDelete: 'set null' }),
    clinicId: t.uuid().references(() => clinic.id, { onDelete: 'set null' }),
    requestedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    purpose: aiInferencePurposeEnum().notNull().default('OTHER'),
    status: aiInferenceStatusEnum().notNull().default('REQUESTED'),
    modelProvider: t.varchar(),
    modelName: t.varchar(),
    modelVersion: t.varchar(),
    policyDecision: jsonb().notNull().default({}),
    promptHash: t.varchar(),
    inputSummary: jsonb().notNull().default({}),
    outputSummary: jsonb(),
    startedAt: t.timestamp({ mode: 'string' }),
    completedAt: t.timestamp({ mode: 'string' }),
    failureReason: t.text(),
    auditEventId: t.uuid().references(() => history.id, { onDelete: 'set null' }),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('ai_inference_profile_purpose_idx').on(table.profileId, table.purpose),
    index('ai_inference_profile_status_idx').on(table.profileId, table.status),
    index('ai_inference_requested_by_idx').on(table.requestedBy, table.createdAt)
  ]
);

export const aiInferenceEvidence = pgTable(
  'ai_inference_evidence',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    inferenceRunId: t
      .uuid()
      .notNull()
      .references(() => aiInferenceRun.id, { onDelete: 'cascade' }),
    evidenceNodeId: t
      .uuid()
      .notNull()
      .references(() => evidenceNode.id, { onDelete: 'cascade' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    useCase: t.varchar().notNull().default('context'),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('ai_inference_evidence_unique_idx').on(table.inferenceRunId, table.evidenceNodeId),
    index('ai_inference_evidence_profile_idx').on(table.profileId),
    index('ai_inference_evidence_node_idx').on(table.evidenceNodeId)
  ]
);

export const aiSuggestion = pgTable(
  'ai_suggestion',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    inferenceRunId: t
      .uuid()
      .notNull()
      .references(() => aiInferenceRun.id, { onDelete: 'cascade' }),
    profileId: t.uuid().references(() => profile.id, { onDelete: 'set null' }),
    evidenceNodeId: t.uuid().references(() => evidenceNode.id, { onDelete: 'set null' }),
    reviewItemId: t.uuid().references(() => reviewItem.id, { onDelete: 'set null' }),
    status: aiSuggestionStatusEnum().notNull().default('DRAFT'),
    title: t.varchar().notNull(),
    summary: t.text().notNull().default(''),
    recommendation: t.text().notNull().default(''),
    reviewedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    reviewedAt: t.timestamp({ mode: 'string' }),
    reviewReason: t.text(),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('ai_suggestion_profile_status_idx').on(table.profileId, table.status),
    index('ai_suggestion_inference_idx').on(table.inferenceRunId),
    index('ai_suggestion_review_item_idx').on(table.reviewItemId)
  ]
);

export const selectReviewItemSchema = createSelectSchema(reviewItem);
export const insertReviewItemSchema = createInsertSchema(reviewItem);
export const updateReviewItemSchema = createInsertSchema(reviewItem).partial().extend({
  id: z.string().uuid()
});

export const selectSourceArtifactSchema = createSelectSchema(sourceArtifact);
export const insertSourceArtifactSchema = createInsertSchema(sourceArtifact);

export const selectTimelineEventSchema = createSelectSchema(timelineEvent);
export const insertTimelineEventSchema = createInsertSchema(timelineEvent);

export const selectClinicalDecisionSchema = createSelectSchema(clinicalDecision);
export const insertClinicalDecisionSchema = createInsertSchema(clinicalDecision);

export const selectDomainEventSchema = createSelectSchema(domainEvent);
export const insertDomainEventSchema = createInsertSchema(domainEvent);

export const selectEvidenceNodeSchema = createSelectSchema(evidenceNode);
export const insertEvidenceNodeSchema = createInsertSchema(evidenceNode);

export const selectEvidenceEdgeSchema = createSelectSchema(evidenceEdge);
export const insertEvidenceEdgeSchema = createInsertSchema(evidenceEdge);

export const selectReviewItemTransitionSchema = createSelectSchema(reviewItemTransition);
export const insertReviewItemTransitionSchema = createInsertSchema(reviewItemTransition);

export const selectHistoryIntegritySchema = createSelectSchema(historyIntegrity);
export const insertHistoryIntegritySchema = createInsertSchema(historyIntegrity);

export const selectAiInferenceRunSchema = createSelectSchema(aiInferenceRun);
export const insertAiInferenceRunSchema = createInsertSchema(aiInferenceRun);

export const selectAiInferenceEvidenceSchema = createSelectSchema(aiInferenceEvidence);
export const insertAiInferenceEvidenceSchema = createInsertSchema(aiInferenceEvidence);

export const selectAiSuggestionSchema = createSelectSchema(aiSuggestion);
export const insertAiSuggestionSchema = createInsertSchema(aiSuggestion);

export type ReviewItem = typeof reviewItem.$inferSelect;
export type ReviewItemInsert = typeof reviewItem.$inferInsert;
export type SourceArtifact = typeof sourceArtifact.$inferSelect;
export type TimelineEvent = typeof timelineEvent.$inferSelect;
export type ClinicalDecision = typeof clinicalDecision.$inferSelect;
export type DomainEvent = typeof domainEvent.$inferSelect;
export type EvidenceNode = typeof evidenceNode.$inferSelect;
export type EvidenceNodeInsert = typeof evidenceNode.$inferInsert;
export type EvidenceEdge = typeof evidenceEdge.$inferSelect;
export type EvidenceEdgeInsert = typeof evidenceEdge.$inferInsert;
export type ReviewItemTransition = typeof reviewItemTransition.$inferSelect;
export type ReviewItemTransitionInsert = typeof reviewItemTransition.$inferInsert;
export type HistoryIntegrity = typeof historyIntegrity.$inferSelect;
export type HistoryIntegrityInsert = typeof historyIntegrity.$inferInsert;
export type AiInferenceRun = typeof aiInferenceRun.$inferSelect;
export type AiInferenceRunInsert = typeof aiInferenceRun.$inferInsert;
export type AiInferenceEvidence = typeof aiInferenceEvidence.$inferSelect;
export type AiInferenceEvidenceInsert = typeof aiInferenceEvidence.$inferInsert;
export type AiSuggestion = typeof aiSuggestion.$inferSelect;
export type AiSuggestionInsert = typeof aiSuggestion.$inferInsert;
