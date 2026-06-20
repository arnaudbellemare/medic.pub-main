CREATE TYPE "public"."document_source" AS ENUM('PATIENT_UPLOAD', 'CLINIC_UPLOAD', 'DEVICE_IMPORT', 'SYSTEM_ARCHIVE');--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN IF NOT EXISTS "source" "document_source" DEFAULT 'CLINIC_UPLOAD' NOT NULL;--> statement-breakpoint
UPDATE "document" SET "source" = 'CLINIC_UPLOAD' WHERE "source" IS NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "document_profile_source_idx" ON "document" ("profileId", "source");--> statement-breakpoint
