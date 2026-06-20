import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { profile } from './profile';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const wearableProviderEnum = pgEnum('wearable_provider', [
  'APPLE_HEALTH',
  'FITBIT',
  'OURA',
  'GARMIN',
  'WHOOP',
  'SAMSUNG_HEALTH',
  'GOOGLE_FIT',
  'MANUAL_IMPORT',
  'OTHER'
]);

export const wearableConnectionStatusEnum = pgEnum('wearable_connection_status', [
  'CONNECTED',
  'NEEDS_RECONNECT',
  'PAUSED',
  'DISCONNECTED'
]);

export const wearableSharingStatusEnum = pgEnum('wearable_sharing_status', [
  'NOT_SHARED',
  'SHARED_WITH_CLINIC',
  'REVOKED'
]);

export const wearableMetricKindEnum = pgEnum('wearable_metric_kind', [
  'HEART_RATE',
  'RESTING_HEART_RATE',
  'HEART_RATE_VARIABILITY',
  'STEPS',
  'SLEEP',
  'SPO2',
  'RESPIRATORY_RATE',
  'TEMPERATURE',
  'BLOOD_PRESSURE',
  'GLUCOSE',
  'ACTIVITY',
  'READINESS',
  'STRESS'
]);

export const wearableConnection = pgTable(
  'wearable_connection',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    connectedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    provider: wearableProviderEnum().notNull().default('OTHER'),
    displayName: t.varchar().notNull(),
    status: wearableConnectionStatusEnum().notNull().default('CONNECTED'),
    sharingStatus: wearableSharingStatusEnum().notNull().default('NOT_SHARED'),
    scopes: jsonb().notNull().default([]),
    lastSyncedAt: t.timestamp({ mode: 'string' }),
    syncError: t.text(),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('wearable_connection_profile_status_idx').on(table.profileId, table.status),
    index('wearable_connection_profile_sharing_idx').on(table.profileId, table.sharingStatus),
    uniqueIndex('wearable_connection_profile_provider_unique_idx')
      .on(table.profileId, table.provider)
      .where(sql`"deletedAt" IS NULL`)
  ]
);

export const wearableMetricDaily = pgTable(
  'wearable_metric_daily',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    connectionId: t.uuid().references(() => wearableConnection.id, { onDelete: 'set null' }),
    provider: wearableProviderEnum().notNull().default('OTHER'),
    kind: wearableMetricKindEnum().notNull(),
    measuredOn: t.date().notNull(),
    value: t.real().notNull(),
    unit: t.varchar().notNull(),
    minValue: t.real(),
    maxValue: t.real(),
    averageValue: t.real(),
    sourceConfidence: t.integer().notNull().default(100),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('wearable_metric_profile_kind_date_idx').on(table.profileId, table.kind, table.measuredOn),
    index('wearable_metric_profile_provider_date_idx').on(table.profileId, table.provider, table.measuredOn),
    uniqueIndex('wearable_metric_profile_kind_date_provider_unique_idx')
      .on(table.profileId, table.kind, table.measuredOn, table.provider)
      .where(sql`"deletedAt" IS NULL`)
  ]
);

export const selectWearableConnectionSchema = createSelectSchema(wearableConnection);
export const insertWearableConnectionSchema = createInsertSchema(wearableConnection);
export const updateWearableConnectionSchema = createInsertSchema(wearableConnection).partial().extend({
  id: z.string().uuid()
});

export const selectWearableMetricDailySchema = createSelectSchema(wearableMetricDaily);
export const insertWearableMetricDailySchema = createInsertSchema(wearableMetricDaily);
export const updateWearableMetricDailySchema = createInsertSchema(wearableMetricDaily).partial().extend({
  id: z.string().uuid()
});

export type WearableConnection = typeof wearableConnection.$inferSelect;
export type WearableConnectionInsert = typeof wearableConnection.$inferInsert;
export type WearableMetricDaily = typeof wearableMetricDaily.$inferSelect;
export type WearableMetricDailyInsert = typeof wearableMetricDaily.$inferInsert;
