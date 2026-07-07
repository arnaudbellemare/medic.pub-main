CREATE TYPE "public"."hospital_admission_status" AS ENUM('PRE_ADMISSION', 'ADMITTED', 'TRANSFER_PENDING', 'DISCHARGE_REVIEW', 'DISCHARGED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."patient_identity_status" AS ENUM('VERIFIED', 'NEEDS_ID_CHECK', 'MISSING_INSURANCE');--> statement-breakpoint
CREATE TYPE "public"."hospital_invoice_status" AS ENUM('DRAFT', 'VALIDATED', 'CANCELLED', 'PAYMENT_PENDING', 'PARTIALLY_PAID', 'PAID', 'ERP_SYNCED');--> statement-breakpoint
CREATE TYPE "public"."insurance_claim_status" AS ENUM('ELIGIBILITY', 'PRE_AUTHORIZATION', 'PACKAGE_MISSING', 'READY_TO_SUBMIT', 'SUBMITTED', 'REJECTED', 'RESUBMITTED', 'REIMBURSED', 'CLOSED');--> statement-breakpoint
CREATE TYPE "public"."erp_system" AS ENUM('ODOO', 'SAP', 'LOCAL_HIS', 'DHIS2', 'PACS', 'LAB', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."erp_sync_direction" AS ENUM('PUSH', 'PULL', 'MANUAL_EXPORT', 'MANUAL_IMPORT');--> statement-breakpoint
CREATE TYPE "public"."erp_sync_kind" AS ENUM('PATIENT_ADMISSION_PUSH', 'INVOICE_STATUS_IMPORT', 'PAYMENT_REFERENCE_IMPORT', 'PURCHASE_ORDER_HANDOFF', 'STOCK_RECONCILIATION', 'CLAIM_STATUS_IMPORT', 'PACS_METADATA_PUSH', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."erp_sync_status" AS ENUM('PENDING', 'SUCCESS', 'FAILED', 'RETRYING', 'SKIPPED', 'RECONCILED');--> statement-breakpoint
CREATE TYPE "public"."purchase_request_status" AS ENUM('DRAFT', 'REQUESTED', 'APPROVED', 'SENT_TO_ODOO', 'RECEIVING', 'RECEIVED', 'RECONCILED', 'CANCELLED', 'BLOCKED');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "hospital_admission" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "hospitalId" varchar NOT NULL,
  "nationalId" varchar,
  "insuranceId" varchar,
  "encounterNumber" varchar NOT NULL,
  "visitNumber" varchar NOT NULL,
  "status" "hospital_admission_status" DEFAULT 'PRE_ADMISSION' NOT NULL,
  "identityStatus" "patient_identity_status" DEFAULT 'NEEDS_ID_CHECK' NOT NULL,
  "unit" varchar DEFAULT 'Front desk' NOT NULL,
  "bed" varchar,
  "source" varchar DEFAULT 'Manual intake' NOT NULL,
  "admittedAt" timestamp DEFAULT now() NOT NULL,
  "dischargedAt" timestamp,
  "nextAction" text DEFAULT 'Verify identity and coverage.' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "createdBy" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "hospital_invoice" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "admissionId" uuid,
  "invoiceNumber" varchar NOT NULL,
  "serviceCatalogVersion" varchar DEFAULT 'manual' NOT NULL,
  "medicalActCode" varchar,
  "description" text DEFAULT '' NOT NULL,
  "amountCents" integer DEFAULT 0 NOT NULL,
  "patientShareCents" integer DEFAULT 0 NOT NULL,
  "payerShareCents" integer DEFAULT 0 NOT NULL,
  "currency" varchar DEFAULT 'DZD' NOT NULL,
  "status" "hospital_invoice_status" DEFAULT 'DRAFT' NOT NULL,
  "odooInvoiceRef" varchar,
  "erpInvoiceRef" varchar,
  "visibleInPortal" boolean DEFAULT false NOT NULL,
  "issuedAt" timestamp DEFAULT now() NOT NULL,
  "validatedAt" timestamp,
  "cancelledAt" timestamp,
  "paidAt" timestamp,
  "notes" text DEFAULT '' NOT NULL,
  "createdBy" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "insurance_claim" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "invoiceId" uuid,
  "claimNumber" varchar NOT NULL,
  "payerName" varchar NOT NULL,
  "tpaActor" varchar DEFAULT 'Billing office' NOT NULL,
  "status" "insurance_claim_status" DEFAULT 'ELIGIBILITY' NOT NULL,
  "eligibilityStatus" varchar DEFAULT 'Not checked' NOT NULL,
  "preAuthorizationRef" varchar,
  "packageState" text DEFAULT 'No claim package assembled.' NOT NULL,
  "submissionStatus" varchar DEFAULT 'Not submitted' NOT NULL,
  "rejectionReason" text DEFAULT '' NOT NULL,
  "resubmissionCount" integer DEFAULT 0 NOT NULL,
  "reimbursementStatus" varchar DEFAULT 'Not started' NOT NULL,
  "requestedAmountCents" integer DEFAULT 0 NOT NULL,
  "reimbursedAmountCents" integer DEFAULT 0 NOT NULL,
  "currency" varchar DEFAULT 'DZD' NOT NULL,
  "submittedAt" timestamp,
  "reimbursedAt" timestamp,
  "nextAction" text DEFAULT 'Verify eligibility.' NOT NULL,
  "metadata" jsonb,
  "createdBy" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "erp_sync_event" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid,
  "system" "erp_system" DEFAULT 'ODOO' NOT NULL,
  "direction" "erp_sync_direction" DEFAULT 'PUSH' NOT NULL,
  "kind" "erp_sync_kind" DEFAULT 'OTHER' NOT NULL,
  "status" "erp_sync_status" DEFAULT 'PENDING' NOT NULL,
  "aggregateType" varchar NOT NULL,
  "aggregateId" uuid,
  "externalReference" varchar,
  "title" varchar NOT NULL,
  "ownerRole" varchar DEFAULT 'ADMIN' NOT NULL,
  "failureReason" text DEFAULT '' NOT NULL,
  "retryCount" integer DEFAULT 0 NOT NULL,
  "nextRetryAt" timestamp,
  "reconciliationNote" text DEFAULT '' NOT NULL,
  "payload" jsonb,
  "createdBy" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "purchase_request" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid,
  "stockItemId" uuid,
  "requestNumber" varchar NOT NULL,
  "itemName" varchar NOT NULL,
  "department" varchar DEFAULT 'Central supply' NOT NULL,
  "supplier" varchar,
  "quantity" integer DEFAULT 1 NOT NULL,
  "unit" varchar DEFAULT 'unit' NOT NULL,
  "status" "purchase_request_status" DEFAULT 'DRAFT' NOT NULL,
  "urgency" varchar DEFAULT 'Routine' NOT NULL,
  "stockTrigger" text DEFAULT 'Manual request' NOT NULL,
  "requestState" text DEFAULT 'Drafted' NOT NULL,
  "odooState" text DEFAULT 'Not pushed' NOT NULL,
  "receivingState" text DEFAULT 'Not received' NOT NULL,
  "reconciliationNote" text DEFAULT 'Not reconciled' NOT NULL,
  "estimatedAmountCents" integer DEFAULT 0 NOT NULL,
  "currency" varchar DEFAULT 'DZD' NOT NULL,
  "odooPurchaseOrderRef" varchar,
  "neededBy" timestamp,
  "approvedAt" timestamp,
  "receivedAt" timestamp,
  "nextAction" text DEFAULT 'Review and approve request.' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "requestedBy" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "hospital_admission" ADD CONSTRAINT "hospital_admission_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hospital_admission" ADD CONSTRAINT "hospital_admission_createdBy_user_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hospital_invoice" ADD CONSTRAINT "hospital_invoice_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hospital_invoice" ADD CONSTRAINT "hospital_invoice_admissionId_hospital_admission_id_fk" FOREIGN KEY ("admissionId") REFERENCES "public"."hospital_admission"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hospital_invoice" ADD CONSTRAINT "hospital_invoice_createdBy_user_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insurance_claim" ADD CONSTRAINT "insurance_claim_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insurance_claim" ADD CONSTRAINT "insurance_claim_invoiceId_hospital_invoice_id_fk" FOREIGN KEY ("invoiceId") REFERENCES "public"."hospital_invoice"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insurance_claim" ADD CONSTRAINT "insurance_claim_createdBy_user_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "erp_sync_event" ADD CONSTRAINT "erp_sync_event_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "erp_sync_event" ADD CONSTRAINT "erp_sync_event_createdBy_user_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_request" ADD CONSTRAINT "purchase_request_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_request" ADD CONSTRAINT "purchase_request_stockItemId_stock_item_id_fk" FOREIGN KEY ("stockItemId") REFERENCES "public"."stock_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_request" ADD CONSTRAINT "purchase_request_requestedBy_user_id_fk" FOREIGN KEY ("requestedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "hospital_admission_profile_status_idx" ON "hospital_admission" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "hospital_admission_profile_identity_idx" ON "hospital_admission" ("profileId", "identityStatus");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "hospital_admission_profile_encounter_unique_idx" ON "hospital_admission" ("profileId", "encounterNumber");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "hospital_admission_profile_visit_unique_idx" ON "hospital_admission" ("profileId", "visitNumber");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "hospital_invoice_profile_status_idx" ON "hospital_invoice" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "hospital_invoice_admission_idx" ON "hospital_invoice" ("admissionId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "hospital_invoice_profile_number_unique_idx" ON "hospital_invoice" ("profileId", "invoiceNumber");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "insurance_claim_profile_status_idx" ON "insurance_claim" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "insurance_claim_invoice_idx" ON "insurance_claim" ("invoiceId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "insurance_claim_profile_number_unique_idx" ON "insurance_claim" ("profileId", "claimNumber");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "erp_sync_event_profile_status_idx" ON "erp_sync_event" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "erp_sync_event_kind_status_idx" ON "erp_sync_event" ("kind", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "erp_sync_event_aggregate_idx" ON "erp_sync_event" ("aggregateType", "aggregateId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "purchase_request_profile_status_idx" ON "purchase_request" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "purchase_request_stock_item_idx" ON "purchase_request" ("stockItemId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "purchase_request_profile_number_unique_idx" ON "purchase_request" ("profileId", "requestNumber");
