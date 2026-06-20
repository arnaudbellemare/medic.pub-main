ALTER TABLE "invitation" ADD COLUMN IF NOT EXISTS "expiresAt" timestamp DEFAULT (now() + interval '7 days') NOT NULL;--> statement-breakpoint

ALTER TABLE "invitation" ALTER COLUMN "documentAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "doctorAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "diagnosisAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "appointmentAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "profileAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "historyAccessLevel" SET DEFAULT 'NONE';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "memberAccessLevel" SET DEFAULT 'NONE';--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "relationType" SET DEFAULT 'OTHER';--> statement-breakpoint

ALTER TABLE "member" ALTER COLUMN "documentAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "doctorAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "diagnosisAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "appointmentAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "profileAccessLevel" SET DEFAULT 'READ';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "historyAccessLevel" SET DEFAULT 'NONE';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "memberAccessLevel" SET DEFAULT 'NONE';--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "relationType" SET DEFAULT 'OTHER';--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "invitation_profile_expires_idx" ON "invitation" ("profileId", "expiresAt");
