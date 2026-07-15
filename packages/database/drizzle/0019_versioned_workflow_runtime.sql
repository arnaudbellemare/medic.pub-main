CREATE TYPE "public"."workflow_definition_status" AS ENUM('DRAFT', 'PUBLISHED', 'RETIRED');--> statement-breakpoint
CREATE TYPE "public"."workflow_step_type" AS ENUM('FORM', 'REVIEW', 'TASK', 'AUTOMATION', 'WAIT');--> statement-breakpoint
CREATE TYPE "public"."workflow_run_status" AS ENUM('DRAFT', 'READY', 'ACTIVE', 'WAITING', 'BLOCKED', 'COMPLETED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."workflow_step_run_status" AS ENUM('PENDING', 'READY', 'IN_PROGRESS', 'WAITING', 'BLOCKED', 'COMPLETED', 'SKIPPED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."workflow_task_status" AS ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."workflow_priority" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT');--> statement-breakpoint
CREATE TYPE "public"."encounter_status" AS ENUM('PLANNED', 'IN_PROGRESS', 'FINISHED', 'CANCELLED', 'ENTERED_IN_ERROR');--> statement-breakpoint
CREATE TYPE "public"."form_response_status" AS ENUM('DRAFT', 'COMPLETED', 'SIGNED', 'AMENDED', 'SUPERSEDED');--> statement-breakpoint

CREATE TABLE "form_definition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "moduleDefinitionId" uuid NOT NULL REFERENCES "module_definition"("id") ON DELETE restrict,
  "specialtyDefinitionId" uuid REFERENCES "specialty_definition"("id") ON DELETE set null,
  "key" varchar NOT NULL,
  "version" varchar NOT NULL,
  "title" varchar NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "schema" jsonb NOT NULL,
  "uiSchema" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "terminologyBindings" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "validationRules" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" "workflow_definition_status" DEFAULT 'DRAFT' NOT NULL,
  "authoredBy" text REFERENCES "user"("id") ON DELETE set null,
  "publishedBy" text REFERENCES "user"("id") ON DELETE set null,
  "publishedAt" timestamp,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_definition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "moduleDefinitionId" uuid NOT NULL REFERENCES "module_definition"("id") ON DELETE restrict,
  "specialtyDefinitionId" uuid REFERENCES "specialty_definition"("id") ON DELETE set null,
  "ownerOrganizationId" uuid REFERENCES "organization"("id") ON DELETE cascade,
  "key" varchar NOT NULL,
  "status" "workflow_definition_status" DEFAULT 'DRAFT' NOT NULL,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_definition_version" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "workflowDefinitionId" uuid NOT NULL REFERENCES "workflow_definition"("id") ON DELETE cascade,
  "version" varchar NOT NULL,
  "schemaVersion" integer DEFAULT 1 NOT NULL,
  "title" varchar NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "initialStepKey" varchar NOT NULL,
  "trigger" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "completionRules" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "compiledDefinition" jsonb NOT NULL,
  "status" "workflow_definition_status" DEFAULT 'DRAFT' NOT NULL,
  "authoredBy" text REFERENCES "user"("id") ON DELETE set null,
  "publishedBy" text REFERENCES "user"("id") ON DELETE set null,
  "publishedAt" timestamp,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_step_definition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "workflowDefinitionVersionId" uuid NOT NULL REFERENCES "workflow_definition_version"("id") ON DELETE cascade,
  "key" varchar NOT NULL,
  "position" integer NOT NULL,
  "type" "workflow_step_type" NOT NULL,
  "title" varchar NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "formDefinitionId" uuid REFERENCES "form_definition"("id") ON DELETE restrict,
  "assignedRole" "clinic_role",
  "slaMinutes" integer,
  "entryRules" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "exitRules" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_transition_definition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "workflowDefinitionVersionId" uuid NOT NULL REFERENCES "workflow_definition_version"("id") ON DELETE cascade,
  "fromStepKey" varchar NOT NULL,
  "action" varchar NOT NULL,
  "toStepKey" varchar,
  "guardRules" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "requiredCapability" varchar,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "clinic_workflow_configuration" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
  "clinicId" uuid NOT NULL REFERENCES "clinic"("id") ON DELETE cascade,
  "workflowDefinitionId" uuid NOT NULL REFERENCES "workflow_definition"("id") ON DELETE cascade,
  "activeVersionId" uuid NOT NULL REFERENCES "workflow_definition_version"("id") ON DELETE restrict,
  "enabled" boolean DEFAULT false NOT NULL,
  "roleMappings" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "slaOverrides" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "presentationOverrides" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_run" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE restrict,
  "clinicId" uuid NOT NULL REFERENCES "clinic"("id") ON DELETE restrict,
  "locationId" uuid REFERENCES "clinic_location"("id") ON DELETE set null,
  "profileId" uuid NOT NULL REFERENCES "profile"("id") ON DELETE restrict,
  "enrollmentId" uuid REFERENCES "patient_clinic_enrollment"("id") ON DELETE restrict,
  "workflowDefinitionId" uuid NOT NULL REFERENCES "workflow_definition"("id") ON DELETE restrict,
  "workflowDefinitionVersionId" uuid NOT NULL REFERENCES "workflow_definition_version"("id") ON DELETE restrict,
  "title" varchar NOT NULL,
  "status" "workflow_run_status" DEFAULT 'READY' NOT NULL,
  "currentStepKey" varchar NOT NULL,
  "priority" "workflow_priority" DEFAULT 'MEDIUM' NOT NULL,
  "lockVersion" integer DEFAULT 1 NOT NULL,
  "startIdempotencyKey" varchar NOT NULL,
  "startedBy" text REFERENCES "user"("id") ON DELETE set null,
  "startedAt" timestamp DEFAULT now() NOT NULL,
  "completedAt" timestamp,
  "cancelledAt" timestamp,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_step_run" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "workflowRunId" uuid NOT NULL REFERENCES "workflow_run"("id") ON DELETE cascade,
  "workflowStepDefinitionId" uuid NOT NULL REFERENCES "workflow_step_definition"("id") ON DELETE restrict,
  "stepKey" varchar NOT NULL,
  "attempt" integer DEFAULT 1 NOT NULL,
  "status" "workflow_step_run_status" DEFAULT 'READY' NOT NULL,
  "assignedRole" "clinic_role",
  "assignedUserId" text REFERENCES "user"("id") ON DELETE set null,
  "dueAt" timestamp,
  "enteredAt" timestamp DEFAULT now() NOT NULL,
  "completedAt" timestamp,
  "blockerReason" text,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_task" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "workflowRunId" uuid NOT NULL REFERENCES "workflow_run"("id") ON DELETE cascade,
  "workflowStepRunId" uuid REFERENCES "workflow_step_run"("id") ON DELETE cascade,
  "reviewItemId" uuid REFERENCES "review_item"("id") ON DELETE set null,
  "kind" varchar NOT NULL, "title" varchar NOT NULL,
  "status" "workflow_task_status" DEFAULT 'OPEN' NOT NULL,
  "priority" "workflow_priority" DEFAULT 'MEDIUM' NOT NULL,
  "assignedRole" "clinic_role",
  "assignedUserId" text REFERENCES "user"("id") ON DELETE set null,
  "dueAt" timestamp, "completedAt" timestamp, "completionData" jsonb,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "workflow_transition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "workflowRunId" uuid NOT NULL REFERENCES "workflow_run"("id") ON DELETE cascade,
  "workflowStepRunId" uuid REFERENCES "workflow_step_run"("id") ON DELETE set null,
  "fromStepKey" varchar, "toStepKey" varchar,
  "fromRunStatus" "workflow_run_status", "toRunStatus" "workflow_run_status" NOT NULL,
  "action" varchar NOT NULL,
  "actorUserId" text REFERENCES "user"("id") ON DELETE set null,
  "reason" text,
  "auditEventId" uuid REFERENCES "history"("id") ON DELETE set null,
  "idempotencyKey" varchar NOT NULL,
  "occurredAt" timestamp DEFAULT now() NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL
);--> statement-breakpoint

CREATE TABLE "encounter" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL REFERENCES "organization"("id") ON DELETE restrict,
  "clinicId" uuid NOT NULL REFERENCES "clinic"("id") ON DELETE restrict,
  "locationId" uuid REFERENCES "clinic_location"("id") ON DELETE set null,
  "profileId" uuid NOT NULL REFERENCES "profile"("id") ON DELETE restrict,
  "workflowRunId" uuid REFERENCES "workflow_run"("id") ON DELETE set null,
  "appointmentId" uuid REFERENCES "appointment"("id") ON DELETE set null,
  "specialtyDefinitionId" uuid REFERENCES "specialty_definition"("id") ON DELETE set null,
  "practitionerUserId" text REFERENCES "user"("id") ON DELETE set null,
  "type" varchar NOT NULL,
  "status" "encounter_status" DEFAULT 'PLANNED' NOT NULL,
  "startedAt" timestamp, "endedAt" timestamp, "fhirResourceId" varchar,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "form_response" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "formDefinitionId" uuid NOT NULL REFERENCES "form_definition"("id") ON DELETE restrict,
  "profileId" uuid NOT NULL REFERENCES "profile"("id") ON DELETE restrict,
  "encounterId" uuid REFERENCES "encounter"("id") ON DELETE set null,
  "workflowStepRunId" uuid REFERENCES "workflow_step_run"("id") ON DELETE set null,
  "status" "form_response_status" DEFAULT 'DRAFT' NOT NULL,
  "response" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "contentHash" varchar,
  "authoredBy" text REFERENCES "user"("id") ON DELETE set null,
  "signedBy" text REFERENCES "user"("id") ON DELETE set null,
  "signedAt" timestamp,
  "supersedesResponseId" uuid,
  "createdAt" timestamp DEFAULT now(), "updatedAt" timestamp DEFAULT now(), "deletedAt" timestamp
);--> statement-breakpoint

CREATE UNIQUE INDEX "form_definition_key_version_unique_idx" ON "form_definition" ("moduleDefinitionId", "key", "version");
CREATE INDEX "form_definition_module_status_idx" ON "form_definition" ("moduleDefinitionId", "status");
CREATE UNIQUE INDEX "workflow_definition_module_key_unique_idx" ON "workflow_definition" ("moduleDefinitionId", "key");
CREATE UNIQUE INDEX "workflow_definition_version_unique_idx" ON "workflow_definition_version" ("workflowDefinitionId", "version");
CREATE UNIQUE INDEX "workflow_step_definition_version_key_unique_idx" ON "workflow_step_definition" ("workflowDefinitionVersionId", "key");
CREATE UNIQUE INDEX "workflow_step_definition_version_position_unique_idx" ON "workflow_step_definition" ("workflowDefinitionVersionId", "position");
CREATE UNIQUE INDEX "workflow_transition_definition_action_unique_idx" ON "workflow_transition_definition" ("workflowDefinitionVersionId", "fromStepKey", "action");
CREATE UNIQUE INDEX "clinic_workflow_configuration_scope_unique_idx" ON "clinic_workflow_configuration" ("organizationId", "clinicId", "workflowDefinitionId");
CREATE INDEX "clinic_workflow_configuration_enabled_idx" ON "clinic_workflow_configuration" ("organizationId", "clinicId", "enabled");
CREATE UNIQUE INDEX "workflow_run_start_idempotency_unique_idx" ON "workflow_run" ("startIdempotencyKey");
CREATE INDEX "workflow_run_scope_status_idx" ON "workflow_run" ("organizationId", "clinicId", "status");
CREATE INDEX "workflow_run_profile_status_idx" ON "workflow_run" ("profileId", "status");
CREATE UNIQUE INDEX "workflow_step_run_attempt_unique_idx" ON "workflow_step_run" ("workflowRunId", "stepKey", "attempt");
CREATE INDEX "workflow_step_run_status_due_idx" ON "workflow_step_run" ("status", "dueAt");
CREATE INDEX "workflow_task_run_status_idx" ON "workflow_task" ("workflowRunId", "status");
CREATE INDEX "workflow_task_assignee_status_idx" ON "workflow_task" ("assignedUserId", "status");
CREATE UNIQUE INDEX "workflow_transition_idempotency_unique_idx" ON "workflow_transition" ("idempotencyKey");
CREATE INDEX "workflow_transition_run_occurred_idx" ON "workflow_transition" ("workflowRunId", "occurredAt");
CREATE INDEX "encounter_scope_status_idx" ON "encounter" ("organizationId", "clinicId", "status");
CREATE INDEX "encounter_profile_started_idx" ON "encounter" ("profileId", "startedAt");
CREATE INDEX "form_response_profile_status_idx" ON "form_response" ("profileId", "status");
CREATE UNIQUE INDEX "form_response_signed_content_unique_idx" ON "form_response" ("formDefinitionId", "profileId", "contentHash") WHERE "status" = 'SIGNED' AND "contentHash" IS NOT NULL;--> statement-breakpoint

CREATE OR REPLACE FUNCTION prevent_published_definition_mutation() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD."status" IN ('PUBLISHED', 'RETIRED') THEN
    RAISE EXCEPTION 'Published definitions are immutable; retire them instead.';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD."status" IN ('PUBLISHED', 'RETIRED')
    AND (to_jsonb(NEW) - ARRAY['status', 'updatedAt']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['status', 'updatedAt']) THEN
    RAISE EXCEPTION 'Published definitions are immutable; create a new version.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER form_definition_immutable BEFORE UPDATE OR DELETE ON "form_definition"
FOR EACH ROW EXECUTE FUNCTION prevent_published_definition_mutation();--> statement-breakpoint
CREATE TRIGGER workflow_definition_immutable BEFORE UPDATE OR DELETE ON "workflow_definition"
FOR EACH ROW EXECUTE FUNCTION prevent_published_definition_mutation();--> statement-breakpoint
CREATE TRIGGER workflow_definition_version_immutable BEFORE UPDATE OR DELETE ON "workflow_definition_version"
FOR EACH ROW EXECUTE FUNCTION prevent_published_definition_mutation();--> statement-breakpoint

CREATE OR REPLACE FUNCTION prevent_published_workflow_component_mutation() RETURNS trigger AS $$
DECLARE parent_status workflow_definition_status;
DECLARE parent_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    parent_id := OLD."workflowDefinitionVersionId";
  ELSE
    parent_id := NEW."workflowDefinitionVersionId";
  END IF;
  SELECT "status" INTO parent_status FROM "workflow_definition_version"
  WHERE "id" = parent_id;
  IF parent_status IN ('PUBLISHED', 'RETIRED') THEN
    RAISE EXCEPTION 'Published workflow components are immutable; create a new version.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

CREATE TRIGGER workflow_step_definition_immutable BEFORE INSERT OR UPDATE OR DELETE ON "workflow_step_definition"
FOR EACH ROW EXECUTE FUNCTION prevent_published_workflow_component_mutation();--> statement-breakpoint
CREATE TRIGGER workflow_transition_definition_immutable BEFORE INSERT OR UPDATE OR DELETE ON "workflow_transition_definition"
FOR EACH ROW EXECUTE FUNCTION prevent_published_workflow_component_mutation();
