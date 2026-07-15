CREATE TYPE "public"."operational_job_kind" AS ENUM('WORKFLOW_DUE_SCAN', 'WEBHOOK_DELIVERY', 'PATIENT_CONTEXT_REFRESH');--> statement-breakpoint
CREATE TYPE "public"."operational_job_status" AS ENUM('PENDING', 'RUNNING', 'RETRYING', 'COMPLETED', 'DEAD_LETTER', 'CANCELLED');--> statement-breakpoint

CREATE TABLE "operational_job" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid REFERENCES "organization"("id") ON DELETE cascade,
  "clinicId" uuid REFERENCES "clinic"("id") ON DELETE cascade,
  "kind" "operational_job_kind" NOT NULL,
  "status" "operational_job_status" DEFAULT 'PENDING' NOT NULL,
  "deduplicationKey" varchar NOT NULL,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "attemptCount" integer DEFAULT 0 NOT NULL,
  "maxAttempts" integer DEFAULT 5 NOT NULL,
  "availableAt" timestamp DEFAULT now() NOT NULL,
  "startedAt" timestamp,
  "completedAt" timestamp,
  "deadLetteredAt" timestamp,
  "lastFailureClass" varchar,
  "lastFailureReason" text,
  "traceId" varchar,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp,
  CONSTRAINT "operational_job_attempts_positive" CHECK ("maxAttempts" > 0 AND "attemptCount" >= 0),
  CONSTRAINT "operational_job_scope_pair" CHECK ("clinicId" IS NULL OR "organizationId" IS NOT NULL)
);--> statement-breakpoint

CREATE UNIQUE INDEX "operational_job_deduplication_unique_idx" ON "operational_job" ("kind", "deduplicationKey");
CREATE INDEX "operational_job_dispatch_idx" ON "operational_job" ("status", "availableAt");
CREATE INDEX "operational_job_scope_status_idx" ON "operational_job" ("organizationId", "clinicId", "status");
