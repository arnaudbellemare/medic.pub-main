CREATE TYPE "public"."review_item_kind" AS ENUM('DEVICE_IMPORT', 'UNSIGNED_CONSULTATION', 'PATIENT_DOCUMENT', 'STOCK_ALERT', 'APPOINTMENT_PREP', 'BILLING_HANDOFF', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."review_item_status" AS ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'DUPLICATE', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."review_item_priority" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT');--> statement-breakpoint
CREATE TYPE "public"."source_artifact_kind" AS ENUM('DOCUMENT', 'DEVICE_IMPORT', 'CLINICAL_SESSION', 'APPOINTMENT', 'STOCK_MOVEMENT', 'HISTORY_EVENT', 'EXTERNAL_REFERENCE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."timeline_event_kind" AS ENUM('DOCUMENT_UPLOADED', 'DEVICE_RESULT_IMPORTED', 'CONSULTATION_CREATED', 'CONSULTATION_SIGNED', 'DIAGNOSIS_UPDATED', 'PRESCRIPTION_ADDED', 'STOCK_DISPENSED', 'APPOINTMENT_OCCURRED', 'PORTAL_SHARED', 'AUDIT_EVENT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."clinical_decision_status" AS ENUM('PROPOSED', 'ACCEPTED', 'REJECTED', 'SUPERSEDED', 'SIGNED');--> statement-breakpoint
CREATE TYPE "public"."domain_event_type" AS ENUM('DEVICE_IMPORT_CREATED', 'DEVICE_IMPORT_REVIEWED', 'CONSULTATION_CREATED', 'CONSULTATION_SIGNED', 'DOCUMENT_UPLOADED', 'DOCUMENT_APPROVED', 'STOCK_LOW', 'STOCK_DISPENSED', 'APPOINTMENT_CREATED', 'PORTAL_ITEM_PUBLISHED', 'AUDIT_ARCHIVE_CREATED', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."domain_event_status" AS ENUM('PENDING', 'PROCESSED', 'FAILED', 'IGNORED');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "review_item" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "kind" "review_item_kind" DEFAULT 'OTHER' NOT NULL,
  "status" "review_item_status" DEFAULT 'OPEN' NOT NULL,
  "priority" "review_item_priority" DEFAULT 'MEDIUM' NOT NULL,
  "title" varchar NOT NULL,
  "summary" text DEFAULT '' NOT NULL,
  "sourceType" "source_artifact_kind" DEFAULT 'OTHER' NOT NULL,
  "sourceId" uuid,
  "sourceLabel" varchar,
  "assignedRole" varchar,
  "assignedUserId" text,
  "dueAt" timestamp,
  "resolvedAt" timestamp,
  "resolvedBy" text,
  "resolutionReason" text,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "source_artifact" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "kind" "source_artifact_kind" DEFAULT 'OTHER' NOT NULL,
  "sourceId" uuid,
  "label" varchar NOT NULL,
  "objectKey" varchar,
  "checksum" varchar,
  "mimeType" varchar,
  "capturedBy" text,
  "capturedAt" timestamp DEFAULT now() NOT NULL,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "timeline_event" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "kind" "timeline_event_kind" DEFAULT 'OTHER' NOT NULL,
  "occurredAt" timestamp DEFAULT now() NOT NULL,
  "title" varchar NOT NULL,
  "summary" text DEFAULT '' NOT NULL,
  "sourceArtifactId" uuid,
  "clinicalDecisionId" uuid,
  "auditEventId" uuid,
  "actorUserId" text,
  "clinicianName" varchar,
  "deviceName" varchar,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "clinical_decision" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "status" "clinical_decision_status" DEFAULT 'PROPOSED' NOT NULL,
  "title" varchar NOT NULL,
  "rationale" text DEFAULT '' NOT NULL,
  "decision" text DEFAULT '' NOT NULL,
  "sourceArtifactId" uuid,
  "timelineEventId" uuid,
  "decidedBy" text,
  "decidedAt" timestamp,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "domain_event" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid,
  "type" "domain_event_type" DEFAULT 'OTHER' NOT NULL,
  "status" "domain_event_status" DEFAULT 'PENDING' NOT NULL,
  "aggregateType" varchar NOT NULL,
  "aggregateId" uuid,
  "idempotencyKey" varchar NOT NULL,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "occurredAt" timestamp DEFAULT now() NOT NULL,
  "processedAt" timestamp,
  "errorMessage" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "review_item" ADD CONSTRAINT "review_item_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_item" ADD CONSTRAINT "review_item_assignedUserId_user_id_fk" FOREIGN KEY ("assignedUserId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_item" ADD CONSTRAINT "review_item_resolvedBy_user_id_fk" FOREIGN KEY ("resolvedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_artifact" ADD CONSTRAINT "source_artifact_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_artifact" ADD CONSTRAINT "source_artifact_capturedBy_user_id_fk" FOREIGN KEY ("capturedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_event" ADD CONSTRAINT "timeline_event_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_event" ADD CONSTRAINT "timeline_event_sourceArtifactId_source_artifact_id_fk" FOREIGN KEY ("sourceArtifactId") REFERENCES "public"."source_artifact"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_event" ADD CONSTRAINT "timeline_event_clinicalDecisionId_clinical_decision_id_fk" FOREIGN KEY ("clinicalDecisionId") REFERENCES "public"."clinical_decision"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_event" ADD CONSTRAINT "timeline_event_auditEventId_history_id_fk" FOREIGN KEY ("auditEventId") REFERENCES "public"."history"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timeline_event" ADD CONSTRAINT "timeline_event_actorUserId_user_id_fk" FOREIGN KEY ("actorUserId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_decision" ADD CONSTRAINT "clinical_decision_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_decision" ADD CONSTRAINT "clinical_decision_sourceArtifactId_source_artifact_id_fk" FOREIGN KEY ("sourceArtifactId") REFERENCES "public"."source_artifact"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_decision" ADD CONSTRAINT "clinical_decision_decidedBy_user_id_fk" FOREIGN KEY ("decidedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domain_event" ADD CONSTRAINT "domain_event_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "review_item_profile_status_priority_idx" ON "review_item" ("profileId", "status", "priority");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "review_item_profile_kind_status_idx" ON "review_item" ("profileId", "kind", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "review_item_profile_due_idx" ON "review_item" ("profileId", "dueAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "review_item_open_source_unique_idx" ON "review_item" ("profileId", "sourceType", "sourceId", "kind") WHERE status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS');--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "source_artifact_profile_kind_idx" ON "source_artifact" ("profileId", "kind");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "source_artifact_profile_source_idx" ON "source_artifact" ("profileId", "sourceId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "timeline_event_profile_occurred_idx" ON "timeline_event" ("profileId", "occurredAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "timeline_event_profile_kind_idx" ON "timeline_event" ("profileId", "kind");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clinical_decision_profile_status_idx" ON "clinical_decision" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clinical_decision_profile_decided_idx" ON "clinical_decision" ("profileId", "decidedAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "domain_event_idempotency_key_idx" ON "domain_event" ("idempotencyKey");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "domain_event_profile_status_idx" ON "domain_event" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "domain_event_type_status_idx" ON "domain_event" ("type", "status");
