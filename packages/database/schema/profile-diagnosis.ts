import { timestamps } from '../utils/timestamps';
import { diagnosis } from './diagnosis';
import { profile } from './profile';
import { index, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const diagnosisSeverityEnum = pgEnum('diagnosis_severity', ['MILD', 'MODERATE', 'SEVERE', 'LIFE_THREATENING']);
export const diagnosisStatusEnum = pgEnum('diagnosis_status', [
  'ACTIVE',
  'CHRONIC',
  'REMISSION',
  'CURED',
  'MANAGED',
  'UNKNOWN'
]);

export const profileDiagnosis = pgTable(
  'profile_diagnosis',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id),
    diagnosisId: t
      .uuid()
      .notNull()
      .references(() => diagnosis.id),
    severity: diagnosisSeverityEnum().default('MILD'),
    status: diagnosisStatusEnum().default('ACTIVE'),
    firstObserved: t.date(),
    lastOccurrence: t.date(),
    diagnosedBy: t.varchar(),
    personalSymptoms: t.text(),
    personalTriggers: t.text(),
    treatment: t.text(),
    notes: t.text(),
    isActive: t.boolean().default(true),
    ...timestamps
  }),
  (table) => [index('profile_diagnosis_profile_idx').on(table.profileId), index('profile_diagnosis_profile_diagnosis_idx').on(table.profileId, table.diagnosisId)]
);

export const selectProfileDiagnosisSchema = createSelectSchema(profileDiagnosis);
export const insertProfileDiagnosisSchema = createInsertSchema(profileDiagnosis);
export const updateProfileDiagnosisSchema = createInsertSchema(profileDiagnosis).partial().extend({
  id: z.string().uuid()
});

export type ProfileDiagnosis = typeof profileDiagnosis.$inferSelect;
export type ProfileDiagnosisInsert = typeof profileDiagnosis.$inferInsert;
