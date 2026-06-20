CREATE TYPE "public"."wearable_provider" AS ENUM('APPLE_HEALTH', 'FITBIT', 'OURA', 'GARMIN', 'WHOOP', 'SAMSUNG_HEALTH', 'GOOGLE_FIT', 'MANUAL_IMPORT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."wearable_connection_status" AS ENUM('CONNECTED', 'NEEDS_RECONNECT', 'PAUSED', 'DISCONNECTED');--> statement-breakpoint
CREATE TYPE "public"."wearable_sharing_status" AS ENUM('NOT_SHARED', 'SHARED_WITH_CLINIC', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."wearable_metric_kind" AS ENUM('HEART_RATE', 'RESTING_HEART_RATE', 'HEART_RATE_VARIABILITY', 'STEPS', 'SLEEP', 'SPO2', 'RESPIRATORY_RATE', 'TEMPERATURE', 'BLOOD_PRESSURE', 'GLUCOSE', 'ACTIVITY', 'READINESS', 'STRESS');--> statement-breakpoint
ALTER TYPE "public"."history_resource_type" ADD VALUE IF NOT EXISTS 'WEARABLE_CONNECTION';--> statement-breakpoint
ALTER TYPE "public"."history_resource_type" ADD VALUE IF NOT EXISTS 'WEARABLE_METRIC';--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "wearable_connection" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "connectedBy" text,
  "provider" "wearable_provider" DEFAULT 'OTHER' NOT NULL,
  "displayName" varchar NOT NULL,
  "status" "wearable_connection_status" DEFAULT 'CONNECTED' NOT NULL,
  "sharingStatus" "wearable_sharing_status" DEFAULT 'NOT_SHARED' NOT NULL,
  "scopes" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "lastSyncedAt" timestamp,
  "syncError" text,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "wearable_metric_daily" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profileId" uuid NOT NULL,
  "connectionId" uuid,
  "provider" "wearable_provider" DEFAULT 'OTHER' NOT NULL,
  "kind" "wearable_metric_kind" NOT NULL,
  "measuredOn" date NOT NULL,
  "value" real NOT NULL,
  "unit" varchar NOT NULL,
  "minValue" real,
  "maxValue" real,
  "averageValue" real,
  "sourceConfidence" integer DEFAULT 100 NOT NULL,
  "metadata" jsonb,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "wearable_connection" ADD CONSTRAINT "wearable_connection_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wearable_connection" ADD CONSTRAINT "wearable_connection_connectedBy_user_id_fk" FOREIGN KEY ("connectedBy") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wearable_metric_daily" ADD CONSTRAINT "wearable_metric_daily_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wearable_metric_daily" ADD CONSTRAINT "wearable_metric_daily_connectionId_wearable_connection_id_fk" FOREIGN KEY ("connectionId") REFERENCES "public"."wearable_connection"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "wearable_connection_profile_status_idx" ON "wearable_connection" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "wearable_connection_profile_sharing_idx" ON "wearable_connection" ("profileId", "sharingStatus");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wearable_connection_profile_provider_unique_idx" ON "wearable_connection" ("profileId", "provider");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "wearable_metric_profile_kind_date_idx" ON "wearable_metric_daily" ("profileId", "kind", "measuredOn");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "wearable_metric_profile_provider_date_idx" ON "wearable_metric_daily" ("profileId", "provider", "measuredOn");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wearable_metric_profile_kind_date_provider_unique_idx" ON "wearable_metric_daily" ("profileId", "kind", "measuredOn", "provider");--> statement-breakpoint
