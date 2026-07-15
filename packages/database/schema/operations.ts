import { timestamps } from '../utils/timestamps';
import { clinic, organization } from './tenant';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const operationalJobKindEnum = pgEnum('operational_job_kind', [
  'WORKFLOW_DUE_SCAN',
  'WEBHOOK_DELIVERY',
  'PATIENT_CONTEXT_REFRESH'
]);
export const operationalJobStatusEnum = pgEnum('operational_job_status', [
  'PENDING',
  'RUNNING',
  'RETRYING',
  'COMPLETED',
  'DEAD_LETTER',
  'CANCELLED'
]);

export const operationalJob = pgTable('operational_job', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().references(() => clinic.id, { onDelete: 'cascade' }),
  kind: operationalJobKindEnum().notNull(),
  status: operationalJobStatusEnum().notNull().default('PENDING'),
  deduplicationKey: t.varchar().notNull(),
  payload: jsonb().notNull().default({}),
  attemptCount: t.integer().notNull().default(0),
  maxAttempts: t.integer().notNull().default(5),
  availableAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
  startedAt: t.timestamp({ mode: 'string' }),
  completedAt: t.timestamp({ mode: 'string' }),
  deadLetteredAt: t.timestamp({ mode: 'string' }),
  lastFailureClass: t.varchar(),
  lastFailureReason: t.text(),
  traceId: t.varchar(),
  ...timestamps
}), (table) => [
  uniqueIndex('operational_job_deduplication_unique_idx').on(table.kind, table.deduplicationKey),
  index('operational_job_dispatch_idx').on(table.status, table.availableAt),
  index('operational_job_scope_status_idx').on(table.organizationId, table.clinicId, table.status)
]);

export const selectOperationalJobSchema = createSelectSchema(operationalJob);
export const insertOperationalJobSchema = createInsertSchema(operationalJob);
export type OperationalJob = typeof operationalJob.$inferSelect;
