CREATE TYPE "public"."agent_identity_status" AS ENUM('ACTIVE', 'SUSPENDED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."agent_request_status" AS ENUM('REQUESTED', 'AUTHORIZED', 'COMPLETED', 'FAILED', 'REJECTED_BY_POLICY');--> statement-breakpoint
CREATE TYPE "public"."webhook_subscription_status" AS ENUM('ACTIVE', 'PAUSED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."webhook_delivery_status" AS ENUM('PENDING', 'DELIVERED', 'RETRYING', 'DEAD_LETTER', 'CANCELLED');--> statement-breakpoint

CREATE TABLE "agent_service_identity" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
  "name" varchar NOT NULL, "clientId" varchar NOT NULL,
  "status" "agent_identity_status" DEFAULT 'ACTIVE' NOT NULL,
  "keyReference" varchar NOT NULL, "lastAuthenticatedAt" timestamp,
  "createdBy" text REFERENCES "user"("id") ON DELETE set null,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "agent_grant" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "serviceIdentityId" uuid NOT NULL REFERENCES "agent_service_identity"("id") ON DELETE cascade,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
  "clinicId" uuid REFERENCES "clinic"("id") ON DELETE cascade,
  "profileId" uuid REFERENCES "profile"("id") ON DELETE cascade,
  "workflowRunId" uuid REFERENCES "workflow_run"("id") ON DELETE cascade,
  "purpose" varchar NOT NULL, "allowedTools" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "scopes" jsonb DEFAULT '[]'::jsonb NOT NULL, "expiresAt" timestamp NOT NULL,
  "revokedAt" timestamp, "revokedBy" text REFERENCES "user"("id") ON DELETE set null,
  "createdBy" text REFERENCES "user"("id") ON DELETE set null,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "agent_request" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "serviceIdentityId" uuid NOT NULL REFERENCES "agent_service_identity"("id") ON DELETE restrict,
  "grantId" uuid REFERENCES "agent_grant"("id") ON DELETE set null,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE restrict,
  "clinicId" uuid REFERENCES "clinic"("id") ON DELETE restrict,
  "profileId" uuid REFERENCES "profile"("id") ON DELETE restrict,
  "workflowRunId" uuid REFERENCES "workflow_run"("id") ON DELETE restrict,
  "purpose" varchar NOT NULL, "tool" varchar NOT NULL,
  "status" "agent_request_status" DEFAULT 'REQUESTED' NOT NULL,
  "policyDecision" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "inputManifest" jsonb DEFAULT '{}'::jsonb NOT NULL, "inputHash" varchar,
  "outputManifest" jsonb, "outputHash" varchar,
  "reviewRequired" boolean DEFAULT false NOT NULL,
  "startedAt" timestamp DEFAULT now() NOT NULL, "completedAt" timestamp, "failureReason" text,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "patient_context_snapshot" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
  "clinicId" uuid NOT NULL REFERENCES "clinic"("id") ON DELETE cascade,
  "profileId" uuid NOT NULL REFERENCES "profile"("id") ON DELETE cascade,
  "anchorType" varchar NOT NULL, "anchorId" uuid, "asOf" timestamp NOT NULL,
  "sourceWatermark" varchar NOT NULL, "snapshotVersion" integer DEFAULT 1 NOT NULL,
  "snapshotHash" varchar NOT NULL, "snapshot" jsonb NOT NULL, "expiresAt" timestamp,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "webhook_subscription" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
  "clinicId" uuid REFERENCES "clinic"("id") ON DELETE cascade,
  "serviceIdentityId" uuid NOT NULL REFERENCES "agent_service_identity"("id") ON DELETE cascade,
  "endpointUrl" text NOT NULL, "secretReference" varchar NOT NULL,
  "eventTypes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "status" "webhook_subscription_status" DEFAULT 'ACTIVE' NOT NULL,
  "createdBy" text REFERENCES "user"("id") ON DELETE set null,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "webhook_delivery" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "subscriptionId" uuid NOT NULL REFERENCES "webhook_subscription"("id") ON DELETE cascade,
  "eventId" uuid NOT NULL, "eventType" varchar NOT NULL,
  "status" "webhook_delivery_status" DEFAULT 'PENDING' NOT NULL,
  "payloadHash" varchar NOT NULL, "attemptCount" integer DEFAULT 0 NOT NULL,
  "nextAttemptAt" timestamp, "deliveredAt" timestamp, "responseStatus" integer, "failureClass" varchar,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE UNIQUE INDEX "agent_service_identity_client_unique_idx" ON "agent_service_identity" ("clientId");
CREATE INDEX "agent_service_identity_org_status_idx" ON "agent_service_identity" ("organizationId", "status");
CREATE INDEX "agent_grant_identity_expiry_idx" ON "agent_grant" ("serviceIdentityId", "expiresAt");
CREATE INDEX "agent_grant_scope_idx" ON "agent_grant" ("organizationId", "clinicId", "profileId");
CREATE INDEX "agent_request_identity_started_idx" ON "agent_request" ("serviceIdentityId", "startedAt");
CREATE INDEX "agent_request_scope_started_idx" ON "agent_request" ("organizationId", "clinicId", "startedAt");
CREATE INDEX "agent_request_profile_status_idx" ON "agent_request" ("profileId", "status");
CREATE UNIQUE INDEX "patient_context_snapshot_watermark_unique_idx" ON "patient_context_snapshot" ("organizationId", "clinicId", "profileId", "sourceWatermark");
CREATE INDEX "patient_context_snapshot_profile_asof_idx" ON "patient_context_snapshot" ("profileId", "asOf");
CREATE INDEX "webhook_subscription_scope_status_idx" ON "webhook_subscription" ("organizationId", "clinicId", "status");
CREATE UNIQUE INDEX "webhook_delivery_subscription_event_unique_idx" ON "webhook_delivery" ("subscriptionId", "eventId");
CREATE INDEX "webhook_delivery_status_attempt_idx" ON "webhook_delivery" ("status", "nextAttemptAt");
