CREATE TYPE "public"."clinic_role" AS ENUM('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN');--> statement-breakpoint

ALTER TABLE "invitation" ADD COLUMN IF NOT EXISTS "clinicRole" "clinic_role" DEFAULT 'PATIENT' NOT NULL;--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN IF NOT EXISTS "clinicRole" "clinic_role" DEFAULT 'PATIENT' NOT NULL;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "member_profile_clinic_role_idx" ON "member" ("profileId", "clinicRole");
