CREATE TYPE "public"."specialty_definition_status" AS ENUM('DRAFT', 'ACTIVE', 'RETIRED');--> statement-breakpoint
CREATE TYPE "public"."module_definition_kind" AS ENUM('CORE', 'SPECIALTY', 'OPERATIONAL', 'INTEGRATION');--> statement-breakpoint
CREATE TYPE "public"."module_definition_status" AS ENUM('DRAFT', 'PUBLISHED', 'RETIRED');--> statement-breakpoint
CREATE TYPE "public"."module_installation_status" AS ENUM('INSTALLED', 'ACTIVE', 'DISABLED', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."practitioner_assignment_status" AS ENUM('PENDING', 'ACTIVE', 'INACTIVE');--> statement-breakpoint
CREATE TYPE "public"."patient_clinic_enrollment_status" AS ENUM('PENDING', 'ACTIVE', 'INACTIVE', 'TRANSFERRED');--> statement-breakpoint
CREATE TYPE "public"."enrollment_consent_state" AS ENUM('NOT_RECORDED', 'PENDING', 'GRANTED', 'RESTRICTED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."clinic_blueprint_status" AS ENUM('DRAFT', 'ACTIVE', 'ARCHIVED');--> statement-breakpoint

CREATE TABLE "specialty_definition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" varchar NOT NULL,
  "displayName" varchar NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "localizedNames" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "terminologySystem" varchar,
  "terminologyCode" varchar,
  "status" "specialty_definition_status" DEFAULT 'DRAFT' NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "clinic_location" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "clinicId" uuid NOT NULL,
  "name" varchar NOT NULL,
  "slug" varchar NOT NULL,
  "address" text,
  "timezone" varchar DEFAULT 'UTC' NOT NULL,
  "externalIdentifiers" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" "organization_status" DEFAULT 'ACTIVE' NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "practitioner_assignment" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "clinicId" uuid NOT NULL,
  "locationId" uuid,
  "userId" text NOT NULL,
  "specialtyDefinitionId" uuid,
  "clinicRole" "clinic_role" NOT NULL,
  "status" "practitioner_assignment_status" DEFAULT 'PENDING' NOT NULL,
  "effectiveFrom" timestamp DEFAULT now() NOT NULL,
  "effectiveUntil" timestamp,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "patient_clinic_enrollment" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "clinicId" uuid NOT NULL,
  "profileId" uuid NOT NULL,
  "status" "patient_clinic_enrollment_status" DEFAULT 'PENDING' NOT NULL,
  "consentState" "enrollment_consent_state" DEFAULT 'NOT_RECORDED' NOT NULL,
  "primaryPractitionerUserId" text,
  "enrolledAt" timestamp,
  "dischargedAt" timestamp,
  "externalIdentifiers" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "module_definition" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" varchar NOT NULL,
  "version" varchar NOT NULL,
  "kind" "module_definition_kind" NOT NULL,
  "displayName" varchar NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "specialtyDefinitionId" uuid,
  "minimumPlatformVersion" varchar,
  "dependencies" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "manifest" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" "module_definition_status" DEFAULT 'DRAFT' NOT NULL,
  "publishedAt" timestamp,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "clinic_module_installation" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "clinicId" uuid NOT NULL,
  "moduleDefinitionId" uuid NOT NULL,
  "moduleKey" varchar NOT NULL,
  "installedVersion" varchar NOT NULL,
  "status" "module_installation_status" DEFAULT 'INSTALLED' NOT NULL,
  "configuration" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "installedBy" text,
  "installedAt" timestamp DEFAULT now() NOT NULL,
  "activatedBy" text,
  "activatedAt" timestamp,
  "failureReason" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE "clinic_blueprint" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "name" varchar NOT NULL,
  "slug" varchar NOT NULL,
  "version" varchar DEFAULT '1.0.0' NOT NULL,
  "status" "clinic_blueprint_status" DEFAULT 'DRAFT' NOT NULL,
  "configuration" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdBy" text,
  "activatedBy" text,
  "activatedAt" timestamp,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "clinic_location" ADD CONSTRAINT "clinic_location_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_location" ADD CONSTRAINT "clinic_location_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "practitioner_assignment" ADD CONSTRAINT "practitioner_assignment_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_assignment" ADD CONSTRAINT "practitioner_assignment_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_assignment" ADD CONSTRAINT "practitioner_assignment_locationId_clinic_location_id_fk" FOREIGN KEY ("locationId") REFERENCES "public"."clinic_location"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_assignment" ADD CONSTRAINT "practitioner_assignment_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_assignment" ADD CONSTRAINT "practitioner_assignment_specialtyDefinitionId_specialty_definition_id_fk" FOREIGN KEY ("specialtyDefinitionId") REFERENCES "public"."specialty_definition"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "patient_clinic_enrollment" ADD CONSTRAINT "patient_clinic_enrollment_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_clinic_enrollment" ADD CONSTRAINT "patient_clinic_enrollment_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_clinic_enrollment" ADD CONSTRAINT "patient_clinic_enrollment_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_clinic_enrollment" ADD CONSTRAINT "patient_clinic_enrollment_primaryPractitionerUserId_user_id_fk" FOREIGN KEY ("primaryPractitionerUserId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "module_definition" ADD CONSTRAINT "module_definition_specialtyDefinitionId_specialty_definition_id_fk" FOREIGN KEY ("specialtyDefinitionId") REFERENCES "public"."specialty_definition"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "clinic_module_installation" ADD CONSTRAINT "clinic_module_installation_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_module_installation" ADD CONSTRAINT "clinic_module_installation_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_module_installation" ADD CONSTRAINT "clinic_module_installation_moduleDefinitionId_module_definition_id_fk" FOREIGN KEY ("moduleDefinitionId") REFERENCES "public"."module_definition"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_module_installation" ADD CONSTRAINT "clinic_module_installation_installedBy_user_id_fk" FOREIGN KEY ("installedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_module_installation" ADD CONSTRAINT "clinic_module_installation_activatedBy_user_id_fk" FOREIGN KEY ("activatedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "clinic_blueprint" ADD CONSTRAINT "clinic_blueprint_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_blueprint" ADD CONSTRAINT "clinic_blueprint_createdBy_user_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_blueprint" ADD CONSTRAINT "clinic_blueprint_activatedBy_user_id_fk" FOREIGN KEY ("activatedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

CREATE UNIQUE INDEX "specialty_definition_key_unique_idx" ON "specialty_definition" USING btree ("key");--> statement-breakpoint
CREATE INDEX "specialty_definition_status_idx" ON "specialty_definition" USING btree ("status");--> statement-breakpoint

CREATE UNIQUE INDEX "clinic_location_scope_slug_unique_idx" ON "clinic_location" USING btree ("organizationId", "clinicId", "slug");--> statement-breakpoint
CREATE INDEX "clinic_location_clinic_status_idx" ON "clinic_location" USING btree ("organizationId", "clinicId", "status");--> statement-breakpoint

CREATE UNIQUE INDEX "practitioner_assignment_scope_unique_idx" ON "practitioner_assignment" USING btree ("organizationId", "clinicId", "userId", coalesce("locationId", '00000000-0000-0000-0000-000000000000'::uuid), coalesce("specialtyDefinitionId", '00000000-0000-0000-0000-000000000000'::uuid)) WHERE "deletedAt" IS NULL;--> statement-breakpoint
CREATE INDEX "practitioner_assignment_user_status_idx" ON "practitioner_assignment" USING btree ("userId", "status");--> statement-breakpoint
CREATE INDEX "practitioner_assignment_clinic_status_idx" ON "practitioner_assignment" USING btree ("organizationId", "clinicId", "status");--> statement-breakpoint
CREATE INDEX "practitioner_assignment_specialty_idx" ON "practitioner_assignment" USING btree ("specialtyDefinitionId");--> statement-breakpoint

CREATE UNIQUE INDEX "patient_clinic_enrollment_scope_unique_idx" ON "patient_clinic_enrollment" USING btree ("organizationId", "clinicId", "profileId");--> statement-breakpoint
CREATE INDEX "patient_clinic_enrollment_profile_status_idx" ON "patient_clinic_enrollment" USING btree ("profileId", "status");--> statement-breakpoint
CREATE INDEX "patient_clinic_enrollment_clinic_status_idx" ON "patient_clinic_enrollment" USING btree ("organizationId", "clinicId", "status");--> statement-breakpoint
CREATE INDEX "patient_clinic_enrollment_primary_practitioner_idx" ON "patient_clinic_enrollment" USING btree ("primaryPractitionerUserId");--> statement-breakpoint

CREATE UNIQUE INDEX "module_definition_key_version_unique_idx" ON "module_definition" USING btree ("key", "version");--> statement-breakpoint
CREATE INDEX "module_definition_kind_status_idx" ON "module_definition" USING btree ("kind", "status");--> statement-breakpoint
CREATE INDEX "module_definition_specialty_idx" ON "module_definition" USING btree ("specialtyDefinitionId");--> statement-breakpoint

CREATE UNIQUE INDEX "clinic_module_installation_key_unique_idx" ON "clinic_module_installation" USING btree ("organizationId", "clinicId", "moduleKey") WHERE "deletedAt" IS NULL;--> statement-breakpoint
CREATE INDEX "clinic_module_installation_clinic_status_idx" ON "clinic_module_installation" USING btree ("organizationId", "clinicId", "status");--> statement-breakpoint
CREATE INDEX "clinic_module_installation_definition_idx" ON "clinic_module_installation" USING btree ("moduleDefinitionId");--> statement-breakpoint

CREATE UNIQUE INDEX "clinic_blueprint_org_slug_version_unique_idx" ON "clinic_blueprint" USING btree ("organizationId", "slug", "version");--> statement-breakpoint
CREATE INDEX "clinic_blueprint_org_status_idx" ON "clinic_blueprint" USING btree ("organizationId", "status");
