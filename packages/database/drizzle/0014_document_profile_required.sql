DELETE FROM "document" WHERE "profileId" IS NULL;--> statement-breakpoint
ALTER TABLE "document" ALTER COLUMN "profileId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document" DROP CONSTRAINT IF EXISTS "document_profileId_profile_id_fk";--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;
