import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { sql } from 'drizzle-orm';
import { index, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const organizationStatusEnum = pgEnum('organization_status', ['ACTIVE', 'SUSPENDED', 'ARCHIVED']);
export const organizationMemberRoleEnum = pgEnum('organization_member_role', [
  'OWNER',
  'ADMIN',
  'CLINIC_ADMIN',
  'SUPPORT',
  'BILLING',
  'MEMBER'
]);

export const organization = pgTable(
  'organization',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    name: t.varchar().notNull(),
    slug: t.varchar().notNull(),
    status: organizationStatusEnum().notNull().default('ACTIVE'),
    region: t.varchar(),
    dataResidencyRegion: t.varchar(),
    supportTier: t.varchar().notNull().default('standard'),
    notes: t.text().notNull().default(''),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('organization_slug_unique_idx').on(table.slug),
    index('organization_status_idx').on(table.status)
  ]
);

export const clinic = pgTable(
  'clinic',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    name: t.varchar().notNull(),
    slug: t.varchar().notNull(),
    locationName: t.varchar(),
    address: t.text(),
    timezone: t.varchar().notNull().default('UTC'),
    status: organizationStatusEnum().notNull().default('ACTIVE'),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('clinic_organization_slug_unique_idx').on(table.organizationId, table.slug),
    index('clinic_organization_status_idx').on(table.organizationId, table.status)
  ]
);

export const organizationMember = pgTable(
  'organization_member',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t.uuid().references(() => clinic.id, { onDelete: 'cascade' }),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: organizationMemberRoleEnum().notNull().default('MEMBER'),
    supportAccessExpiresAt: t.timestamp({ mode: 'string' }),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('organization_member_scope_unique_idx').on(table.organizationId, table.clinicId, table.userId),
    uniqueIndex('organization_member_org_user_unique_idx')
      .on(table.organizationId, table.userId)
      .where(sql`"clinicId" IS NULL AND "deletedAt" IS NULL`),
    uniqueIndex('organization_member_clinic_user_unique_idx')
      .on(table.organizationId, table.clinicId, table.userId)
      .where(sql`"clinicId" IS NOT NULL AND "deletedAt" IS NULL`),
    index('organization_member_user_idx').on(table.userId),
    index('organization_member_organization_role_idx').on(table.organizationId, table.role)
  ]
);

export const selectOrganizationSchema = createSelectSchema(organization);
export const insertOrganizationSchema = createInsertSchema(organization);
export const updateOrganizationSchema = createInsertSchema(organization).partial().extend({
  id: z.string().uuid()
});

export const selectClinicSchema = createSelectSchema(clinic);
export const insertClinicSchema = createInsertSchema(clinic);
export const updateClinicSchema = createInsertSchema(clinic).partial().extend({
  id: z.string().uuid()
});

export const selectOrganizationMemberSchema = createSelectSchema(organizationMember);
export const insertOrganizationMemberSchema = createInsertSchema(organizationMember);
export const updateOrganizationMemberSchema = createInsertSchema(organizationMember).partial().extend({
  id: z.string().uuid()
});

export type Organization = typeof organization.$inferSelect;
export type OrganizationInsert = typeof organization.$inferInsert;
export type Clinic = typeof clinic.$inferSelect;
export type ClinicInsert = typeof clinic.$inferInsert;
export type OrganizationMember = typeof organizationMember.$inferSelect;
export type OrganizationMemberInsert = typeof organizationMember.$inferInsert;
