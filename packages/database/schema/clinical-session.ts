import { timestamps } from '../utils/timestamps';
import { appointment } from './appointment';
import { doctor } from './doctor';
import { document } from './document';
import { profile } from './profile';
import { index, jsonb, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const clinicalSessionStatusEnum = pgEnum('clinical_session_status', [
  'DRAFT',
  'IN_PROGRESS',
  'NEEDS_REVIEW',
  'SIGNED',
  'CANCELLED'
]);

export const clinicalSpecialtyEnum = pgEnum('clinical_specialty', [
  'GENERAL',
  'CARDIOLOGY',
  'DIALYSIS',
  'OPHTHALMOLOGY',
  'REANIMATION',
  'OTHER'
]);

export const clinicalSession = pgTable(
  'clinical_session',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    doctorId: t.uuid().references(() => doctor.id, { onDelete: 'set null' }),
    appointmentId: t.uuid().references(() => appointment.id, { onDelete: 'set null' }),
    linkedDocumentId: t.uuid().references(() => document.id, { onDelete: 'set null' }),
    title: t.varchar().notNull(),
    specialty: clinicalSpecialtyEnum().notNull().default('GENERAL'),
    status: clinicalSessionStatusEnum().notNull().default('DRAFT'),
    reasonForVisit: t.text().notNull().default(''),
    vitals: jsonb(),
    structuredInputs: jsonb(),
    assessment: t.text().notNull().default(''),
    treatmentPlan: t.text().notNull().default(''),
    prescriptionNotes: t.text().notNull().default(''),
    followUpInstructions: t.text().notNull().default(''),
    followUpDate: t.timestamp({ mode: 'string' }),
    signedAt: t.timestamp({ mode: 'string' }),
    ...timestamps
  }),
  (table) => [
    index('clinical_session_profile_status_idx').on(table.profileId, table.status),
    index('clinical_session_profile_specialty_idx').on(table.profileId, table.specialty),
    index('clinical_session_profile_created_idx').on(table.profileId, table.createdAt)
  ]
);

export const selectClinicalSessionSchema = createSelectSchema(clinicalSession);
export const insertClinicalSessionSchema = createInsertSchema(clinicalSession);
export const updateClinicalSessionSchema = createInsertSchema(clinicalSession).partial().extend({
  id: z.string().uuid()
});

export type ClinicalSession = typeof clinicalSession.$inferSelect;
export type ClinicalSessionInsert = typeof clinicalSession.$inferInsert;
