CREATE TYPE "public"."clinical_session_status" AS ENUM('DRAFT', 'IN_PROGRESS', 'NEEDS_REVIEW', 'SIGNED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."clinical_specialty" AS ENUM('GENERAL', 'CARDIOLOGY', 'DIALYSIS', 'OPHTHALMOLOGY', 'REANIMATION', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."stock_item_category" AS ENUM('PHARMACY', 'CONSUMABLE', 'STERILIZATION', 'LAB', 'RADIOLOGY', 'GENERAL');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_type" AS ENUM('RECEIVE', 'DISPENSE', 'ADJUST', 'TRANSFER', 'EXPIRE', 'RESERVE');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "clinical_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"doctorId" uuid,
	"appointmentId" uuid,
	"linkedDocumentId" uuid,
	"title" varchar NOT NULL,
	"specialty" "clinical_specialty" DEFAULT 'GENERAL' NOT NULL,
	"status" "clinical_session_status" DEFAULT 'DRAFT' NOT NULL,
	"reasonForVisit" text DEFAULT '' NOT NULL,
	"vitals" jsonb,
	"structuredInputs" jsonb,
	"assessment" text DEFAULT '' NOT NULL,
	"treatmentPlan" text DEFAULT '' NOT NULL,
	"prescriptionNotes" text DEFAULT '' NOT NULL,
	"followUpInstructions" text DEFAULT '' NOT NULL,
	"followUpDate" timestamp,
	"signedAt" timestamp,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "stock_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"name" varchar NOT NULL,
	"sku" varchar,
	"category" "stock_item_category" DEFAULT 'GENERAL' NOT NULL,
	"location" varchar DEFAULT 'Main storage' NOT NULL,
	"quantityOnHand" integer DEFAULT 0 NOT NULL,
	"reorderPoint" integer DEFAULT 0 NOT NULL,
	"unit" varchar DEFAULT 'unit' NOT NULL,
	"expiryDate" timestamp,
	"supplier" varchar,
	"notes" text DEFAULT '' NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "stock_movement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"itemId" uuid NOT NULL,
	"performedBy" text,
	"type" "stock_movement_type" DEFAULT 'ADJUST' NOT NULL,
	"quantity" integer NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"reference" varchar,
	"occurredAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "clinical_session" ADD CONSTRAINT "clinical_session_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_session" ADD CONSTRAINT "clinical_session_doctorId_doctor_id_fk" FOREIGN KEY ("doctorId") REFERENCES "public"."doctor"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_session" ADD CONSTRAINT "clinical_session_appointmentId_appointment_id_fk" FOREIGN KEY ("appointmentId") REFERENCES "public"."appointment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinical_session" ADD CONSTRAINT "clinical_session_linkedDocumentId_document_id_fk" FOREIGN KEY ("linkedDocumentId") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_item" ADD CONSTRAINT "stock_item_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_itemId_stock_item_id_fk" FOREIGN KEY ("itemId") REFERENCES "public"."stock_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_performedBy_user_id_fk" FOREIGN KEY ("performedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "clinical_session_profile_status_idx" ON "clinical_session" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clinical_session_profile_specialty_idx" ON "clinical_session" ("profileId", "specialty");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "clinical_session_profile_created_idx" ON "clinical_session" ("profileId", "createdAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_item_profile_category_idx" ON "stock_item" ("profileId", "category");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_item_profile_location_idx" ON "stock_item" ("profileId", "location");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_item_profile_expiry_idx" ON "stock_item" ("profileId", "expiryDate");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_movement_profile_item_idx" ON "stock_movement" ("profileId", "itemId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_movement_profile_occurred_idx" ON "stock_movement" ("profileId", "occurredAt");
