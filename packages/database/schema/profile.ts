import { timestamps } from '../utils/timestamps';
import { clinic, organization } from './tenant';
import { index, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const profile = pgTable(
  'profile',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'restrict' }),
    clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'restrict' }),
    firstName: t.text().notNull(),
    lastName: t.text().notNull(),
    email: t.text().notNull(),
    dateOfBirth: t.text().notNull(),
    address: t.text().notNull(),
    phoneNumber: t.text().notNull(),
    notes: t.text().notNull().default(''),
    gender: t.text().notNull(),
    imagePath: t.text(),
    ...timestamps
  }),
  (table) => [
    index('profile_deleted_at_idx').on(table.deletedAt),
    index('profile_organization_idx').on(table.organizationId),
    index('profile_clinic_idx').on(table.clinicId)
  ]
);

export const selectProfileSchema = createSelectSchema(profile);
export const insertProfileSchema = createInsertSchema(profile);
export const updateProfileSchema = createInsertSchema(profile).partial().partial().extend({
  id: z.string().uuid()
});

export type Profile = typeof profile.$inferSelect;
export type ProfileInsert = typeof profile.$inferInsert;
