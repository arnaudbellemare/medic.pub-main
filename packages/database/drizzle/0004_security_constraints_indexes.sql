CREATE UNIQUE INDEX IF NOT EXISTS "member_profile_user_unique_idx" ON "member" ("profileId", "userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_user_idx" ON "member" ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "member_profile_idx" ON "member" ("profileId");--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "invitation_token_unique_idx" ON "invitation" ("token");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "invitation_profile_email_idx" ON "invitation" ("profileId", "email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "invitation_profile_access_granted_idx" ON "invitation" ("profileId", "accessGrantedAt");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "invitation_active_profile_email_unique_idx" ON "invitation" ("profileId", lower("email")) WHERE "accessGrantedAt" IS NULL AND "deletedAt" IS NULL;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "profile_deleted_at_idx" ON "profile" ("deletedAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "document_profile_idx" ON "document" ("profileId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "document_profile_path_unique_idx" ON "document" ("profileId", "path");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "appointment_profile_idx" ON "appointment" ("profileId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "appointment_profile_start_idx" ON "appointment" ("profileId", "startDate");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "doctor_profile_idx" ON "doctor" ("profileId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "profile_diagnosis_profile_idx" ON "profile_diagnosis" ("profileId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "profile_diagnosis_profile_diagnosis_idx" ON "profile_diagnosis" ("profileId", "diagnosisId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_profile_timestamp_idx" ON "history" ("profileId", "timestamp");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "history_resource_idx" ON "history" ("resourceType", "resourceId");--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "medical_device_profile_idx" ON "medical_device" ("profileId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "medical_device_profile_status_idx" ON "medical_device" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "medical_device_import_profile_status_idx" ON "medical_device_import" ("profileId", "status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "medical_device_import_device_idx" ON "medical_device_import" ("deviceId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "medical_device_import_document_idx" ON "medical_device_import" ("importedDocumentId");
