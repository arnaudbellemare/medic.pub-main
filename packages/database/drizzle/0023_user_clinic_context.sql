CREATE TABLE "user_clinic_context" (
  "userId" text PRIMARY KEY NOT NULL,
  "organizationId" uuid NOT NULL,
  "clinicId" uuid NOT NULL,
  "locationId" uuid,
  "selectedAt" timestamp DEFAULT now() NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now(),
  "deletedAt" timestamp
);--> statement-breakpoint

ALTER TABLE "user_clinic_context" ADD CONSTRAINT "user_clinic_context_userId_user_id_fk"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_clinic_context" ADD CONSTRAINT "user_clinic_context_organizationId_organization_id_fk"
  FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_clinic_context" ADD CONSTRAINT "user_clinic_context_clinicId_clinic_id_fk"
  FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_clinic_context" ADD CONSTRAINT "user_clinic_context_locationId_clinic_location_id_fk"
  FOREIGN KEY ("locationId") REFERENCES "clinic_location"("id") ON DELETE SET NULL;--> statement-breakpoint

CREATE INDEX "user_clinic_context_scope_idx"
  ON "user_clinic_context" ("organizationId", "clinicId", "locationId");
