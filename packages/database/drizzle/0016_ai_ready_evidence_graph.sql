CREATE TYPE "public"."evidence_node_type" AS ENUM('DOCUMENT', 'DEVICE_RESULT', 'WEARABLE_SUMMARY', 'CONSULTATION', 'DIAGNOSIS', 'PRESCRIPTION', 'APPOINTMENT', 'AUDIT', 'AI_OUTPUT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."evidence_edge_relationship" AS ENUM('SOURCE_OF', 'SUPPORTS', 'CONTRADICTS', 'SUPERSEDES', 'DERIVED_FROM', 'REVIEWED_BY', 'PUBLISHED_TO_PORTAL', 'REJECTED_AS_DUPLICATE', 'GENERATED_BY_AI', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."ai_inference_purpose" AS ENUM('CLINICAL_SUMMARY', 'PATIENT_REMINDER', 'INBOX_TRIAGE', 'INVENTORY_FORECAST', 'DIAGNOSIS_SUPPORT', 'WEARABLE_TREND', 'DOCUMENT_EXTRACTION', 'ANALYTICS_EXPORT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."ai_inference_status" AS ENUM('REQUESTED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REJECTED_BY_POLICY');--> statement-breakpoint
CREATE TYPE "public"."ai_suggestion_status" AS ENUM('DRAFT', 'NEEDS_REVIEW', 'ACCEPTED', 'REJECTED', 'SUPERSEDED');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "evidence_node" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "organizationId" uuid,
  "clinicId" uuid,
  "type" "evidence_node_type" DEFAULT 'OTHER' NOT NULL,
  "title" varchar NOT NULL,
  "summary" text DEFAULT '' NOT NULL,
  "sourceArtifactId" uuid,
  "timelineEventId" uuid,
  "clinicalDecisionId" uuid,
  "auditEventId" uuid,
  "fhirResourceType" varchar,
  "fhirResourceId" varchar,
  "fhirVersion" varchar,
  "authoredBy" text,
  "authoredAt" timestamp,
  "signedAt" timestamp,
  "confidence" integer,
  "contentHash" varchar,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "evidence_edge" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "fromEvidenceNodeId" uuid NOT NULL,
  "toEvidenceNodeId" uuid NOT NULL,
  "relationship" "evidence_edge_relationship" DEFAULT 'OTHER' NOT NULL,
  "createdBy" text,
  "auditEventId" uuid,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "review_item_transition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reviewItemId" uuid NOT NULL,
  "profileId" uuid NOT NULL,
  "fromStatus" "review_item_status",
  "toStatus" "review_item_status" NOT NULL,
  "action" varchar NOT NULL,
  "actorUserId" text,
  "reason" text,
  "auditEventId" uuid,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "history_integrity" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "historyId" uuid NOT NULL,
  "profileId" uuid,
  "previousHash" varchar,
  "currentHash" varchar NOT NULL,
  "canonicalPayloadHash" varchar NOT NULL,
  "algorithm" varchar DEFAULT 'sha256' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "ai_inference_run" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid,
  "organizationId" uuid,
  "clinicId" uuid,
  "requestedBy" text,
  "purpose" "ai_inference_purpose" DEFAULT 'OTHER' NOT NULL,
  "status" "ai_inference_status" DEFAULT 'REQUESTED' NOT NULL,
  "modelProvider" varchar,
  "modelName" varchar,
  "modelVersion" varchar,
  "policyDecision" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "promptHash" varchar,
  "inputSummary" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "outputSummary" jsonb,
  "startedAt" timestamp,
  "completedAt" timestamp,
  "failureReason" text,
  "auditEventId" uuid,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "ai_inference_evidence" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "inferenceRunId" uuid NOT NULL,
  "evidenceNodeId" uuid NOT NULL,
  "profileId" uuid NOT NULL,
  "useCase" varchar DEFAULT 'context' NOT NULL,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "ai_suggestion" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "inferenceRunId" uuid NOT NULL,
  "profileId" uuid,
  "evidenceNodeId" uuid,
  "reviewItemId" uuid,
  "status" "ai_suggestion_status" DEFAULT 'DRAFT' NOT NULL,
  "title" varchar NOT NULL,
  "summary" text DEFAULT '' NOT NULL,
  "recommendation" text DEFAULT '' NOT NULL,
  "reviewedBy" text,
  "reviewedAt" timestamp,
  "reviewReason" text,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_sourceArtifactId_source_artifact_id_fk" FOREIGN KEY ("sourceArtifactId") REFERENCES "public"."source_artifact"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_timelineEventId_timeline_event_id_fk" FOREIGN KEY ("timelineEventId") REFERENCES "public"."timeline_event"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_clinicalDecisionId_clinical_decision_id_fk" FOREIGN KEY ("clinicalDecisionId") REFERENCES "public"."clinical_decision"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_auditEventId_history_id_fk" FOREIGN KEY ("auditEventId") REFERENCES "public"."history"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_node" ADD CONSTRAINT "evidence_node_authoredBy_user_id_fk" FOREIGN KEY ("authoredBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_edge" ADD CONSTRAINT "evidence_edge_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_edge" ADD CONSTRAINT "evidence_edge_fromEvidenceNodeId_evidence_node_id_fk" FOREIGN KEY ("fromEvidenceNodeId") REFERENCES "public"."evidence_node"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_edge" ADD CONSTRAINT "evidence_edge_toEvidenceNodeId_evidence_node_id_fk" FOREIGN KEY ("toEvidenceNodeId") REFERENCES "public"."evidence_node"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_edge" ADD CONSTRAINT "evidence_edge_createdBy_user_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_edge" ADD CONSTRAINT "evidence_edge_auditEventId_history_id_fk" FOREIGN KEY ("auditEventId") REFERENCES "public"."history"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_item_transition" ADD CONSTRAINT "review_item_transition_reviewItemId_review_item_id_fk" FOREIGN KEY ("reviewItemId") REFERENCES "public"."review_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_item_transition" ADD CONSTRAINT "review_item_transition_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_item_transition" ADD CONSTRAINT "review_item_transition_actorUserId_user_id_fk" FOREIGN KEY ("actorUserId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_item_transition" ADD CONSTRAINT "review_item_transition_auditEventId_history_id_fk" FOREIGN KEY ("auditEventId") REFERENCES "public"."history"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_integrity" ADD CONSTRAINT "history_integrity_historyId_history_id_fk" FOREIGN KEY ("historyId") REFERENCES "public"."history"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_integrity" ADD CONSTRAINT "history_integrity_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_run" ADD CONSTRAINT "ai_inference_run_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_run" ADD CONSTRAINT "ai_inference_run_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_run" ADD CONSTRAINT "ai_inference_run_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_run" ADD CONSTRAINT "ai_inference_run_requestedBy_user_id_fk" FOREIGN KEY ("requestedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_run" ADD CONSTRAINT "ai_inference_run_auditEventId_history_id_fk" FOREIGN KEY ("auditEventId") REFERENCES "public"."history"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_evidence" ADD CONSTRAINT "ai_inference_evidence_inferenceRunId_ai_inference_run_id_fk" FOREIGN KEY ("inferenceRunId") REFERENCES "public"."ai_inference_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_evidence" ADD CONSTRAINT "ai_inference_evidence_evidenceNodeId_evidence_node_id_fk" FOREIGN KEY ("evidenceNodeId") REFERENCES "public"."evidence_node"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_inference_evidence" ADD CONSTRAINT "ai_inference_evidence_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_suggestion" ADD CONSTRAINT "ai_suggestion_inferenceRunId_ai_inference_run_id_fk" FOREIGN KEY ("inferenceRunId") REFERENCES "public"."ai_inference_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_suggestion" ADD CONSTRAINT "ai_suggestion_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_suggestion" ADD CONSTRAINT "ai_suggestion_evidenceNodeId_evidence_node_id_fk" FOREIGN KEY ("evidenceNodeId") REFERENCES "public"."evidence_node"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_suggestion" ADD CONSTRAINT "ai_suggestion_reviewItemId_review_item_id_fk" FOREIGN KEY ("reviewItemId") REFERENCES "public"."review_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_suggestion" ADD CONSTRAINT "ai_suggestion_reviewedBy_user_id_fk" FOREIGN KEY ("reviewedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "evidence_node_profile_type_idx" ON "evidence_node" ("profileId", "type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_node_profile_created_idx" ON "evidence_node" ("profileId", "createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_node_source_artifact_idx" ON "evidence_node" ("sourceArtifactId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_node_timeline_event_idx" ON "evidence_node" ("timelineEventId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_node_fhir_idx" ON "evidence_node" ("fhirResourceType", "fhirResourceId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_edge_profile_relationship_idx" ON "evidence_edge" ("profileId", "relationship");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_edge_from_idx" ON "evidence_edge" ("fromEvidenceNodeId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "evidence_edge_to_idx" ON "evidence_edge" ("toEvidenceNodeId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "evidence_edge_unique_idx" ON "evidence_edge" ("profileId", "fromEvidenceNodeId", "toEvidenceNodeId", "relationship");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "review_item_transition_item_idx" ON "review_item_transition" ("reviewItemId", "createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "review_item_transition_profile_idx" ON "review_item_transition" ("profileId", "createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "history_integrity_history_unique_idx" ON "history_integrity" ("historyId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_integrity_profile_created_idx" ON "history_integrity" ("profileId", "createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_integrity_current_hash_idx" ON "history_integrity" ("currentHash");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_inference_profile_purpose_idx" ON "ai_inference_run" ("profileId", "purpose");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_inference_profile_status_idx" ON "ai_inference_run" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_inference_requested_by_idx" ON "ai_inference_run" ("requestedBy", "createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ai_inference_evidence_unique_idx" ON "ai_inference_evidence" ("inferenceRunId", "evidenceNodeId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_inference_evidence_profile_idx" ON "ai_inference_evidence" ("profileId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_inference_evidence_node_idx" ON "ai_inference_evidence" ("evidenceNodeId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_suggestion_profile_status_idx" ON "ai_suggestion" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_suggestion_inference_idx" ON "ai_suggestion" ("inferenceRunId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_suggestion_review_item_idx" ON "ai_suggestion" ("reviewItemId");
