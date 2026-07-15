ALTER TABLE "review_item" ADD COLUMN "organizationId" uuid;--> statement-breakpoint
ALTER TABLE "review_item" ADD COLUMN "clinicId" uuid;--> statement-breakpoint
ALTER TABLE "domain_event" ADD COLUMN "organizationId" uuid;--> statement-breakpoint
ALTER TABLE "domain_event" ADD COLUMN "clinicId" uuid;--> statement-breakpoint

UPDATE "review_item" item SET "organizationId" = profile."organizationId", "clinicId" = profile."clinicId"
FROM "profile" profile WHERE item."profileId" = profile."id";--> statement-breakpoint
UPDATE "domain_event" event SET "organizationId" = profile."organizationId", "clinicId" = profile."clinicId"
FROM "profile" profile WHERE event."profileId" = profile."id";--> statement-breakpoint

ALTER TABLE "review_item" ADD CONSTRAINT "review_item_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "review_item" ADD CONSTRAINT "review_item_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "domain_event" ADD CONSTRAINT "domain_event_organizationId_organization_id_fk" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "domain_event" ADD CONSTRAINT "domain_event_clinicId_clinic_id_fk" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE cascade;--> statement-breakpoint
CREATE INDEX "review_item_scope_status_idx" ON "review_item" ("organizationId", "clinicId", "status");--> statement-breakpoint
CREATE INDEX "domain_event_scope_status_idx" ON "domain_event" ("organizationId", "clinicId", "status");
