import { timestamps } from '../utils/timestamps';
import { profile } from './profile';
import { index, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const documentTypeEnum = pgEnum('document_type', [
  'INSURANCE',
  'PRESCRIPTION',
  'LAB_RESULT',
  'DISCHARGE_SUMMARY',
  'CONSENT_FORMS',
  'MEDICAL_HISTORY',
  'PROGRESS_NOTES',
  'DIAGNOSES',
  'OPERATIVE_REPORTS',
  'ADMISSION_NOTES',
  'ADVANCE_DIRECTIVES',
  'CLINICAL_NOTES',
  'FINANCIAL_INFORMATION',
  'IDENTIFICATION_INFORMATION',
  'PATIENT_EOBS',
  'REFERRALS',
  'ADMINISTRATIVE_RECORDS',
  'ALLERGIES',
  'FAMILY_HISTORY',
  'MEDICATION_RECORDS',
  'PATIENT_INFORMATION_FORM',
  'TREATMENT_HISTORY',
  'OTHER'
]);

export const documentSourceEnum = pgEnum('document_source', [
  'PATIENT_UPLOAD',
  'CLINIC_UPLOAD',
  'DEVICE_IMPORT',
  'SYSTEM_ARCHIVE'
]);

export const document = pgTable(
  'document',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    title: t.varchar().notNull(),
    path: t.varchar().notNull(),
    description: t.varchar().default('').notNull(),
    type: documentTypeEnum().default('OTHER').notNull(),
    source: documentSourceEnum().default('CLINIC_UPLOAD').notNull(),
    timestamp: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    ...timestamps
  }),
  (table) => [index('document_profile_idx').on(table.profileId), uniqueIndex('document_profile_path_unique_idx').on(table.profileId, table.path)]
);

export const selectDocumentSchema = createSelectSchema(document);
export const insertDocumentSchema = createInsertSchema(document);
export const updateDocumentSchema = createInsertSchema(document).partial().extend({
  id: z.string().uuid()
});

export type Document = typeof document.$inferSelect;
export type DocumentInsert = typeof document.$inferInsert;
