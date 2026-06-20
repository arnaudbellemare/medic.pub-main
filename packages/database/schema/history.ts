import { timestamps } from '../utils/timestamps';
import { session, user } from './auth';
import { profile } from './profile';
import { clinic, organization } from './tenant';
import { index, jsonb, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const accessSourceEnum = pgEnum('access_source', [
  'WEB_APP',
  'MOBILE_APP',
  'API',
  'ADMIN_PANEL',
  'EXTERNAL_SYSTEM'
]);

export const historyActionEnum = pgEnum('history_action', [
  'CREATE',
  'READ',
  'UPDATE',
  'DELETE',
  'EXPORT',
  'PRINT',
  'SHARE',
  'LOGIN',
  'LOGOUT',
  'GRANT_ACCESS',
  'REVOKE_ACCESS',
  'OTHER'
]);

export const historyResourceTypeEnum = pgEnum('history_resource_type', [
  'PROFILE',
  'DOCUMENT',
  'DIAGNOSIS',
  'APPOINTMENT',
  'DOCTOR',
  'MEMBER',
  'INVITATION',
  'WEARABLE_CONNECTION',
  'WEARABLE_METRIC',
  'OTHER'
]);

export const history = pgTable(
  'history',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    timestamp: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    userId: t
      .text()
      .notNull()
      .references(() => user.id),
    sessionId: t.text(),
    action: historyActionEnum().notNull().default('OTHER'),
    resourceType: historyResourceTypeEnum().notNull().default('OTHER'),
    resourceId: t.uuid(),
    accessSource: accessSourceEnum().notNull().default('WEB_APP'),
    organizationId: t.uuid().references(() => organization.id, { onDelete: 'set null' }),
    clinicId: t.uuid().references(() => clinic.id, { onDelete: 'set null' }),
    profileId: t.uuid().references(() => profile.id),
    ip: t.varchar(),
    userAgent: t.varchar(),
    device: t.varchar(),
    browser: t.varchar(),
    os: t.varchar(),
    location: t.varchar(),
    description: t.text(),
    changes: jsonb(),
    success: t.boolean().notNull().default(true),
    failureReason: t.text(),
    ...timestamps
  }),
  (table) => [
    index('history_profile_timestamp_idx').on(table.profileId, table.timestamp),
    index('history_organization_timestamp_idx').on(table.organizationId, table.timestamp),
    index('history_clinic_timestamp_idx').on(table.clinicId, table.timestamp),
    index('history_resource_idx').on(table.resourceType, table.resourceId)
  ]
);

export const selectHistorySchema = createSelectSchema(history);
export const insertHistorySchema = createInsertSchema(history);
export const updateHistorySchema = createInsertSchema(history).partial().extend({
  id: z.string().uuid()
});

export type History = typeof history.$inferSelect;
export type HistoryInsert = typeof history.$inferInsert;
