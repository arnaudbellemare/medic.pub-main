CREATE TYPE "public"."organization_status" AS ENUM('ACTIVE', 'SUSPENDED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."organization_member_role" AS ENUM('OWNER', 'ADMIN', 'CLINIC_ADMIN', 'SUPPORT', 'BILLING', 'MEMBER');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "organization" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar NOT NULL,
  "slug" varchar NOT NULL,
  "status" "organization_status" DEFAULT 'ACTIVE' NOT NULL,
  "region" varchar,
  "dataResidencyRegion" varchar,
  "supportTier" varchar DEFAULT 'standard' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "clinic" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "name" varchar NOT NULL,
  "slug" varchar NOT NULL,
  "locationName" varchar,
  "address" text,
  "timezone" varchar DEFAULT 'UTC' NOT NULL,
  "status" "organization_status" DEFAULT 'ACTIVE' NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "organization_member" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organizationId" uuid NOT NULL,
  "clinicId" uuid,
  "userId" text NOT NULL,
  "role" "organization_member_role" DEFAULT 'MEMBER' NOT NULL,
  "supportAccessExpiresAt" timestamp,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "clinic" ADD CONSTRAINT "clinic_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "organization_slug_unique_idx" ON "organization" ("slug");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "organization_status_idx" ON "organization" ("status");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "clinic_organization_slug_unique_idx" ON "clinic" ("organizationId", "slug");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clinic_organization_status_idx" ON "clinic" ("organizationId", "status");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "organization_member_scope_unique_idx" ON "organization_member" ("organizationId", "clinicId", "userId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "organization_member_org_user_unique_idx" ON "organization_member" ("organizationId", "userId") WHERE "clinicId" IS NULL AND "deletedAt" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "organization_member_clinic_user_unique_idx" ON "organization_member" ("organizationId", "clinicId", "userId") WHERE "clinicId" IS NOT NULL AND "deletedAt" IS NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "organization_member_user_idx" ON "organization_member" ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "organization_member_organization_role_idx" ON "organization_member" ("organizationId", "role");--> statement-breakpoint

ALTER TABLE "profile" ADD COLUMN IF NOT EXISTS "organizationId" uuid;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN IF NOT EXISTS "clinicId" uuid;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "profile_organization_idx" ON "profile" ("organizationId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "profile_clinic_idx" ON "profile" ("clinicId");--> statement-breakpoint

ALTER TABLE "invitation" ADD COLUMN IF NOT EXISTS "organizationId" uuid;--> statement-breakpoint
ALTER TABLE "invitation" ADD COLUMN IF NOT EXISTS "clinicId" uuid;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "invitation_organization_idx" ON "invitation" ("organizationId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "invitation_clinic_idx" ON "invitation" ("clinicId");--> statement-breakpoint

ALTER TABLE "member" ADD COLUMN IF NOT EXISTS "organizationId" uuid;--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN IF NOT EXISTS "clinicId" uuid;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_organization_idx" ON "member" ("organizationId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_clinic_idx" ON "member" ("clinicId");--> statement-breakpoint

ALTER TABLE "history" ADD COLUMN IF NOT EXISTS "organizationId" uuid;--> statement-breakpoint
ALTER TABLE "history" ADD COLUMN IF NOT EXISTS "clinicId" uuid;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinic"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_organization_timestamp_idx" ON "history" ("organizationId", "timestamp");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_clinic_timestamp_idx" ON "history" ("clinicId", "timestamp");--> statement-breakpoint
