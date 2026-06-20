CREATE TYPE "public"."medical_device_protocol" AS ENUM('DICOM', 'DICOM_WORKLIST', 'HL7', 'SCP_ECG', 'PDF', 'XML', 'CSV', 'USB', 'SERIAL', 'TCP_IP', 'VIDEO', 'IMAGE_EXPORT', 'TEMPERATURE_PROBE', 'PROPRIETARY', 'MANUAL', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."medical_device_integration_level" AS ENUM('LEVEL_1', 'LEVEL_2', 'LEVEL_3');--> statement-breakpoint
CREATE TYPE "public"."medical_device_status" AS ENUM('DISCOVERY', 'READY', 'CONNECTED', 'DEGRADED', 'DISABLED');--> statement-breakpoint
CREATE TYPE "public"."medical_device_import_status" AS ENUM('RECEIVED', 'MATCHED', 'NEEDS_REVIEW', 'IMPORTED', 'FAILED');--> statement-breakpoint
CREATE TABLE "medical_device" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"name" varchar NOT NULL,
	"manufacturer" varchar,
	"model" varchar,
	"department" varchar,
	"protocol" "medical_device_protocol" DEFAULT 'UNKNOWN' NOT NULL,
	"integrationLevel" "medical_device_integration_level" DEFAULT 'LEVEL_1' NOT NULL,
	"status" "medical_device_status" DEFAULT 'DISCOVERY' NOT NULL,
	"connectionMode" varchar,
	"networkAddress" varchar,
	"serialNumber" varchar,
	"requiresVendorLicense" boolean DEFAULT false NOT NULL,
	"fieldAuditRequired" boolean DEFAULT false NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"metadata" jsonb,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "medical_device_import" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"deviceId" uuid NOT NULL,
	"profileId" uuid NOT NULL,
	"importedDocumentId" uuid,
	"status" "medical_device_import_status" DEFAULT 'RECEIVED' NOT NULL,
	"sourceProtocol" "medical_device_protocol" DEFAULT 'UNKNOWN' NOT NULL,
	"sourceFilename" varchar,
	"patientIdentifier" varchar,
	"matchedProfileId" uuid,
	"receivedAt" timestamp DEFAULT now() NOT NULL,
	"processedAt" timestamp,
	"errorMessage" text,
	"payloadSummary" jsonb,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
ALTER TABLE "medical_device" ADD CONSTRAINT "medical_device_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medical_device_import" ADD CONSTRAINT "medical_device_import_deviceId_medical_device_id_fk" FOREIGN KEY ("deviceId") REFERENCES "public"."medical_device"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medical_device_import" ADD CONSTRAINT "medical_device_import_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medical_device_import" ADD CONSTRAINT "medical_device_import_importedDocumentId_document_id_fk" FOREIGN KEY ("importedDocumentId") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medical_device_import" ADD CONSTRAINT "medical_device_import_matchedProfileId_profile_id_fk" FOREIGN KEY ("matchedProfileId") REFERENCES "public"."profile"("id") ON DELETE set null ON UPDATE no action;
