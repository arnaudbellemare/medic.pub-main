-- Backfill tenant scope only from an unambiguous, already-related record.
UPDATE "profile" p
SET "organizationId" = source."organizationId", "clinicId" = source."clinicId"
FROM (
  SELECT "profileId", min("organizationId"::text)::uuid AS "organizationId",
    min("clinicId"::text)::uuid AS "clinicId"
  FROM "member"
  WHERE "organizationId" IS NOT NULL AND "clinicId" IS NOT NULL AND "deletedAt" IS NULL
  GROUP BY "profileId"
  HAVING count(DISTINCT "organizationId") = 1 AND count(DISTINCT "clinicId") = 1
) source
WHERE p.id = source."profileId"
  AND (p."organizationId" IS NULL OR p."clinicId" IS NULL);--> statement-breakpoint

UPDATE "member" m
SET "organizationId" = p."organizationId", "clinicId" = p."clinicId"
FROM "profile" p
WHERE m."profileId" = p.id
  AND (m."organizationId" IS NULL OR m."clinicId" IS NULL)
  AND p."organizationId" IS NOT NULL AND p."clinicId" IS NOT NULL;--> statement-breakpoint

UPDATE "invitation" i
SET "organizationId" = p."organizationId", "clinicId" = p."clinicId"
FROM "profile" p
WHERE i."profileId" = p.id
  AND (i."organizationId" IS NULL OR i."clinicId" IS NULL)
  AND p."organizationId" IS NOT NULL AND p."clinicId" IS NOT NULL;--> statement-breakpoint

UPDATE "history" h
SET "organizationId" = p."organizationId", "clinicId" = p."clinicId"
FROM "profile" p
WHERE h."profileId" = p.id
  AND (h."organizationId" IS NULL OR h."clinicId" IS NULL)
  AND p."organizationId" IS NOT NULL AND p."clinicId" IS NOT NULL;--> statement-breakpoint

DO $$
DECLARE
  unresolved_profiles bigint;
  unresolved_members bigint;
  unresolved_invitations bigint;
  mismatched_members bigint;
  mismatched_invitations bigint;
BEGIN
  SELECT count(*) INTO unresolved_profiles FROM "profile"
    WHERE "organizationId" IS NULL OR "clinicId" IS NULL;
  SELECT count(*) INTO unresolved_members FROM "member"
    WHERE "organizationId" IS NULL OR "clinicId" IS NULL;
  SELECT count(*) INTO unresolved_invitations FROM "invitation"
    WHERE "organizationId" IS NULL OR "clinicId" IS NULL;
  SELECT count(*) INTO mismatched_members
    FROM "member" m JOIN "profile" p ON p.id = m."profileId"
    WHERE m."organizationId" <> p."organizationId" OR m."clinicId" <> p."clinicId";
  SELECT count(*) INTO mismatched_invitations
    FROM "invitation" i JOIN "profile" p ON p.id = i."profileId"
    WHERE i."organizationId" <> p."organizationId" OR i."clinicId" <> p."clinicId";

  IF unresolved_profiles + unresolved_members + unresolved_invitations + mismatched_members + mismatched_invitations > 0 THEN
    RAISE EXCEPTION
      'Tenant enforcement blocked: profiles=%, members=%, invitations=%, member mismatches=%, invitation mismatches=%. Reconcile these records before retrying migration 0022.',
      unresolved_profiles, unresolved_members, unresolved_invitations, mismatched_members, mismatched_invitations;
  END IF;
END $$;--> statement-breakpoint

ALTER TABLE "profile" ALTER COLUMN "organizationId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ALTER COLUMN "clinicId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "organizationId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "member" ALTER COLUMN "clinicId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "organizationId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "clinicId" SET NOT NULL;--> statement-breakpoint

ALTER TABLE "profile" DROP CONSTRAINT IF EXISTS "profile_organizationId_organization_id_fk";--> statement-breakpoint
ALTER TABLE "profile" DROP CONSTRAINT IF EXISTS "profile_clinicId_clinic_id_fk";--> statement-breakpoint
ALTER TABLE "member" DROP CONSTRAINT IF EXISTS "member_organizationId_organization_id_fk";--> statement-breakpoint
ALTER TABLE "member" DROP CONSTRAINT IF EXISTS "member_clinicId_clinic_id_fk";--> statement-breakpoint
ALTER TABLE "invitation" DROP CONSTRAINT IF EXISTS "invitation_organizationId_organization_id_fk";--> statement-breakpoint
ALTER TABLE "invitation" DROP CONSTRAINT IF EXISTS "invitation_clinicId_clinic_id_fk";--> statement-breakpoint

ALTER TABLE "profile" ADD CONSTRAINT "profile_organizationId_organization_id_fk"
  FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_clinicId_clinic_id_fk"
  FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organizationId_organization_id_fk"
  FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_clinicId_clinic_id_fk"
  FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organizationId_organization_id_fk"
  FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_clinicId_clinic_id_fk"
  FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT;
