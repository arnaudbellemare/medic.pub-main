import { timestamps } from '../utils/timestamps';
import { pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const diagnosisCodingSystemEnum = pgEnum('diagnosis_coding_system', ['ICD-11', 'SNOMED CT']);

export const diagnosis = pgTable('diagnosis', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),

  codingSystem: diagnosisCodingSystemEnum().notNull().default('ICD-11'),

  code: t.varchar().notNull(),
  name: t.varchar().notNull(),

  description: t.text(),

  isCategory: t.boolean().default(false),
  parentCode: t.varchar(),

  ...timestamps
}));

export const selectDiagnosisSchema = createSelectSchema(diagnosis);
export const insertDiagnosisSchema = createInsertSchema(diagnosis);
export const updateDiagnosisSchema = createInsertSchema(diagnosis).partial().extend({
  id: z.string().uuid()
});

export type Diagnosis = typeof diagnosis.$inferSelect;
export type DiagnosisInsert = typeof diagnosis.$inferInsert;
