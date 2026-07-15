import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { clinicRoleEnum } from './member';
import { profile } from './profile';
import { clinic, organization, organizationStatusEnum } from './tenant';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const specialtyDefinitionStatusEnum = pgEnum('specialty_definition_status', ['DRAFT', 'ACTIVE', 'RETIRED']);
export const moduleDefinitionKindEnum = pgEnum('module_definition_kind', [
  'CORE',
  'SPECIALTY',
  'OPERATIONAL',
  'INTEGRATION'
]);
export const moduleDefinitionStatusEnum = pgEnum('module_definition_status', ['DRAFT', 'PUBLISHED', 'RETIRED']);
export const moduleInstallationStatusEnum = pgEnum('module_installation_status', [
  'INSTALLED',
  'ACTIVE',
  'DISABLED',
  'FAILED'
]);
export const practitionerAssignmentStatusEnum = pgEnum('practitioner_assignment_status', [
  'PENDING',
  'ACTIVE',
  'INACTIVE'
]);
export const patientClinicEnrollmentStatusEnum = pgEnum('patient_clinic_enrollment_status', [
  'PENDING',
  'ACTIVE',
  'INACTIVE',
  'TRANSFERRED'
]);
export const enrollmentConsentStateEnum = pgEnum('enrollment_consent_state', [
  'NOT_RECORDED',
  'PENDING',
  'GRANTED',
  'RESTRICTED',
  'REVOKED'
]);
export const clinicBlueprintStatusEnum = pgEnum('clinic_blueprint_status', ['DRAFT', 'ACTIVE', 'ARCHIVED']);

export const specialtyDefinition = pgTable(
  'specialty_definition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    key: t.varchar().notNull(),
    displayName: t.varchar().notNull(),
    description: t.text().notNull().default(''),
    localizedNames: jsonb().notNull().default({}),
    terminologySystem: t.varchar(),
    terminologyCode: t.varchar(),
    status: specialtyDefinitionStatusEnum().notNull().default('DRAFT'),
    metadata: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('specialty_definition_key_unique_idx').on(table.key),
    index('specialty_definition_status_idx').on(table.status)
  ]
);

export const clinicLocation = pgTable(
  'clinic_location',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'cascade' }),
    name: t.varchar().notNull(),
    slug: t.varchar().notNull(),
    address: t.text(),
    timezone: t.varchar().notNull().default('UTC'),
    externalIdentifiers: jsonb().notNull().default({}),
    status: organizationStatusEnum().notNull().default('ACTIVE'),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('clinic_location_scope_slug_unique_idx').on(table.organizationId, table.clinicId, table.slug),
    index('clinic_location_clinic_status_idx').on(table.organizationId, table.clinicId, table.status)
  ]
);

export const practitionerAssignment = pgTable(
  'practitioner_assignment',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'cascade' }),
    locationId: t.uuid().references(() => clinicLocation.id, { onDelete: 'cascade' }),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    specialtyDefinitionId: t.uuid().references(() => specialtyDefinition.id, { onDelete: 'set null' }),
    clinicRole: clinicRoleEnum().notNull(),
    status: practitionerAssignmentStatusEnum().notNull().default('PENDING'),
    effectiveFrom: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    effectiveUntil: t.timestamp({ mode: 'string' }),
    metadata: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('practitioner_assignment_scope_unique_idx')
      .on(
        table.organizationId,
        table.clinicId,
        table.userId,
        sql`coalesce(${table.locationId}, '00000000-0000-0000-0000-000000000000'::uuid)`,
        sql`coalesce(${table.specialtyDefinitionId}, '00000000-0000-0000-0000-000000000000'::uuid)`
      )
      .where(sql`"deletedAt" IS NULL`),
    index('practitioner_assignment_user_status_idx').on(table.userId, table.status),
    index('practitioner_assignment_clinic_status_idx').on(table.organizationId, table.clinicId, table.status),
    index('practitioner_assignment_specialty_idx').on(table.specialtyDefinitionId)
  ]
);

export const patientClinicEnrollment = pgTable(
  'patient_clinic_enrollment',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'cascade' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    status: patientClinicEnrollmentStatusEnum().notNull().default('PENDING'),
    consentState: enrollmentConsentStateEnum().notNull().default('NOT_RECORDED'),
    primaryPractitionerUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    enrolledAt: t.timestamp({ mode: 'string' }),
    dischargedAt: t.timestamp({ mode: 'string' }),
    externalIdentifiers: jsonb().notNull().default({}),
    notes: t.text().notNull().default(''),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('patient_clinic_enrollment_scope_unique_idx').on(
      table.organizationId,
      table.clinicId,
      table.profileId
    ),
    index('patient_clinic_enrollment_profile_status_idx').on(table.profileId, table.status),
    index('patient_clinic_enrollment_clinic_status_idx').on(table.organizationId, table.clinicId, table.status),
    index('patient_clinic_enrollment_primary_practitioner_idx').on(table.primaryPractitionerUserId)
  ]
);

export const moduleDefinition = pgTable(
  'module_definition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    key: t.varchar().notNull(),
    version: t.varchar().notNull(),
    kind: moduleDefinitionKindEnum().notNull(),
    displayName: t.varchar().notNull(),
    description: t.text().notNull().default(''),
    specialtyDefinitionId: t.uuid().references(() => specialtyDefinition.id, { onDelete: 'set null' }),
    minimumPlatformVersion: t.varchar(),
    dependencies: jsonb().notNull().default([]),
    manifest: jsonb().notNull().default({}),
    status: moduleDefinitionStatusEnum().notNull().default('DRAFT'),
    publishedAt: t.timestamp({ mode: 'string' }),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('module_definition_key_version_unique_idx').on(table.key, table.version),
    index('module_definition_kind_status_idx').on(table.kind, table.status),
    index('module_definition_specialty_idx').on(table.specialtyDefinitionId)
  ]
);

export const clinicModuleInstallation = pgTable(
  'clinic_module_installation',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'cascade' }),
    moduleDefinitionId: t
      .uuid()
      .notNull()
      .references(() => moduleDefinition.id, { onDelete: 'restrict' }),
    moduleKey: t.varchar().notNull(),
    installedVersion: t.varchar().notNull(),
    status: moduleInstallationStatusEnum().notNull().default('INSTALLED'),
    configuration: jsonb().notNull().default({}),
    installedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    installedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    activatedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    activatedAt: t.timestamp({ mode: 'string' }),
    failureReason: t.text(),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('clinic_module_installation_key_unique_idx')
      .on(table.organizationId, table.clinicId, table.moduleKey)
      .where(sql`"deletedAt" IS NULL`),
    index('clinic_module_installation_clinic_status_idx').on(
      table.organizationId,
      table.clinicId,
      table.status
    ),
    index('clinic_module_installation_definition_idx').on(table.moduleDefinitionId)
  ]
);

export const clinicBlueprint = pgTable(
  'clinic_blueprint',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    name: t.varchar().notNull(),
    slug: t.varchar().notNull(),
    version: t.varchar().notNull().default('1.0.0'),
    status: clinicBlueprintStatusEnum().notNull().default('DRAFT'),
    configuration: jsonb().notNull().default({}),
    createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    activatedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    activatedAt: t.timestamp({ mode: 'string' }),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('clinic_blueprint_org_slug_version_unique_idx').on(
      table.organizationId,
      table.slug,
      table.version
    ),
    index('clinic_blueprint_org_status_idx').on(table.organizationId, table.status)
  ]
);

export const userClinicContext = pgTable(
  'user_clinic_context',
  (t) => ({
    userId: t
      .text()
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'cascade' }),
    locationId: t.uuid().references(() => clinicLocation.id, { onDelete: 'set null' }),
    selectedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    ...timestamps
  }),
  (table) => [
    index('user_clinic_context_scope_idx').on(table.organizationId, table.clinicId, table.locationId)
  ]
);

export const selectSpecialtyDefinitionSchema = createSelectSchema(specialtyDefinition);
export const insertSpecialtyDefinitionSchema = createInsertSchema(specialtyDefinition);
export const updateSpecialtyDefinitionSchema = createInsertSchema(specialtyDefinition).partial().extend({
  id: z.string().uuid()
});

export const selectClinicLocationSchema = createSelectSchema(clinicLocation);
export const insertClinicLocationSchema = createInsertSchema(clinicLocation);
export const updateClinicLocationSchema = createInsertSchema(clinicLocation).partial().extend({
  id: z.string().uuid()
});

export const selectPractitionerAssignmentSchema = createSelectSchema(practitionerAssignment);
export const insertPractitionerAssignmentSchema = createInsertSchema(practitionerAssignment);
export const updatePractitionerAssignmentSchema = createInsertSchema(practitionerAssignment).partial().extend({
  id: z.string().uuid()
});

export const selectPatientClinicEnrollmentSchema = createSelectSchema(patientClinicEnrollment);
export const insertPatientClinicEnrollmentSchema = createInsertSchema(patientClinicEnrollment);
export const updatePatientClinicEnrollmentSchema = createInsertSchema(patientClinicEnrollment).partial().extend({
  id: z.string().uuid()
});

export const selectModuleDefinitionSchema = createSelectSchema(moduleDefinition);
export const insertModuleDefinitionSchema = createInsertSchema(moduleDefinition);
export const updateModuleDefinitionSchema = createInsertSchema(moduleDefinition).partial().extend({
  id: z.string().uuid()
});

export const selectClinicModuleInstallationSchema = createSelectSchema(clinicModuleInstallation);
export const insertClinicModuleInstallationSchema = createInsertSchema(clinicModuleInstallation);
export const updateClinicModuleInstallationSchema = createInsertSchema(clinicModuleInstallation).partial().extend({
  id: z.string().uuid()
});

export const selectClinicBlueprintSchema = createSelectSchema(clinicBlueprint);
export const insertClinicBlueprintSchema = createInsertSchema(clinicBlueprint);
export const updateClinicBlueprintSchema = createInsertSchema(clinicBlueprint).partial().extend({
  id: z.string().uuid()
});

export const selectUserClinicContextSchema = createSelectSchema(userClinicContext);
export const insertUserClinicContextSchema = createInsertSchema(userClinicContext);

export type SpecialtyDefinition = typeof specialtyDefinition.$inferSelect;
export type SpecialtyDefinitionInsert = typeof specialtyDefinition.$inferInsert;
export type ClinicLocation = typeof clinicLocation.$inferSelect;
export type ClinicLocationInsert = typeof clinicLocation.$inferInsert;
export type PractitionerAssignment = typeof practitionerAssignment.$inferSelect;
export type PractitionerAssignmentInsert = typeof practitionerAssignment.$inferInsert;
export type PatientClinicEnrollment = typeof patientClinicEnrollment.$inferSelect;
export type PatientClinicEnrollmentInsert = typeof patientClinicEnrollment.$inferInsert;
export type ModuleDefinition = typeof moduleDefinition.$inferSelect;
export type ModuleDefinitionInsert = typeof moduleDefinition.$inferInsert;
export type ClinicModuleInstallation = typeof clinicModuleInstallation.$inferSelect;
export type ClinicModuleInstallationInsert = typeof clinicModuleInstallation.$inferInsert;
export type ClinicBlueprint = typeof clinicBlueprint.$inferSelect;
export type ClinicBlueprintInsert = typeof clinicBlueprint.$inferInsert;
export type UserClinicContext = typeof userClinicContext.$inferSelect;
