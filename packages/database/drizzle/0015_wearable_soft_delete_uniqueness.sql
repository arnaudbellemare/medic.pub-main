DROP INDEX IF EXISTS "wearable_connection_profile_provider_unique_idx";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wearable_connection_profile_provider_unique_idx" ON "wearable_connection" ("profileId", "provider") WHERE "deletedAt" IS NULL;--> statement-breakpoint
DROP INDEX IF EXISTS "wearable_metric_profile_kind_date_provider_unique_idx";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "wearable_metric_profile_kind_date_provider_unique_idx" ON "wearable_metric_daily" ("profileId", "kind", "measuredOn", "provider") WHERE "deletedAt" IS NULL;
