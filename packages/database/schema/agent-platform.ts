import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { profile } from './profile';
import { clinic, organization } from './tenant';
import { workflowRun } from './workflow';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const agentIdentityStatusEnum = pgEnum('agent_identity_status', ['ACTIVE', 'SUSPENDED', 'REVOKED']);
export const agentRequestStatusEnum = pgEnum('agent_request_status', [
  'REQUESTED', 'AUTHORIZED', 'COMPLETED', 'FAILED', 'REJECTED_BY_POLICY'
]);
export const webhookSubscriptionStatusEnum = pgEnum('webhook_subscription_status', ['ACTIVE', 'PAUSED', 'REVOKED']);
export const webhookDeliveryStatusEnum = pgEnum('webhook_delivery_status', [
  'PENDING', 'DELIVERED', 'RETRYING', 'DEAD_LETTER', 'CANCELLED'
]);

export const agentServiceIdentity = pgTable('agent_service_identity', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  name: t.varchar().notNull(),
  clientId: t.varchar().notNull(),
  status: agentIdentityStatusEnum().notNull().default('ACTIVE'),
  keyReference: t.varchar().notNull(),
  lastAuthenticatedAt: t.timestamp({ mode: 'string' }),
  createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
  ...timestamps
}), (table) => [
  uniqueIndex('agent_service_identity_client_unique_idx').on(table.clientId),
  index('agent_service_identity_org_status_idx').on(table.organizationId, table.status)
]);

export const agentGrant = pgTable('agent_grant', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  serviceIdentityId: t.uuid().notNull().references(() => agentServiceIdentity.id, { onDelete: 'cascade' }),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().references(() => clinic.id, { onDelete: 'cascade' }),
  profileId: t.uuid().references(() => profile.id, { onDelete: 'cascade' }),
  workflowRunId: t.uuid().references(() => workflowRun.id, { onDelete: 'cascade' }),
  purpose: t.varchar().notNull(),
  allowedTools: jsonb().notNull().default([]),
  scopes: jsonb().notNull().default([]),
  expiresAt: t.timestamp({ mode: 'string' }).notNull(),
  revokedAt: t.timestamp({ mode: 'string' }),
  revokedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
  createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
  ...timestamps
}), (table) => [
  index('agent_grant_identity_expiry_idx').on(table.serviceIdentityId, table.expiresAt),
  index('agent_grant_scope_idx').on(table.organizationId, table.clinicId, table.profileId)
]);

export const agentRequest = pgTable('agent_request', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  serviceIdentityId: t.uuid().notNull().references(() => agentServiceIdentity.id, { onDelete: 'restrict' }),
  grantId: t.uuid().references(() => agentGrant.id, { onDelete: 'set null' }),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'restrict' }),
  clinicId: t.uuid().references(() => clinic.id, { onDelete: 'restrict' }),
  profileId: t.uuid().references(() => profile.id, { onDelete: 'restrict' }),
  workflowRunId: t.uuid().references(() => workflowRun.id, { onDelete: 'restrict' }),
  purpose: t.varchar().notNull(),
  tool: t.varchar().notNull(),
  status: agentRequestStatusEnum().notNull().default('REQUESTED'),
  policyDecision: jsonb().notNull().default({}),
  inputManifest: jsonb().notNull().default({}),
  inputHash: t.varchar(),
  outputManifest: jsonb(),
  outputHash: t.varchar(),
  reviewRequired: t.boolean().notNull().default(false),
  startedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
  completedAt: t.timestamp({ mode: 'string' }),
  failureReason: t.text(),
  ...timestamps
}), (table) => [
  index('agent_request_identity_started_idx').on(table.serviceIdentityId, table.startedAt),
  index('agent_request_scope_started_idx').on(table.organizationId, table.clinicId, table.startedAt),
  index('agent_request_profile_status_idx').on(table.profileId, table.status)
]);

export const patientContextSnapshot = pgTable('patient_context_snapshot', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  profileId: t.uuid().notNull().references(() => profile.id, { onDelete: 'cascade' }),
  anchorType: t.varchar().notNull(),
  anchorId: t.uuid(),
  asOf: t.timestamp({ mode: 'string' }).notNull(),
  sourceWatermark: t.varchar().notNull(),
  snapshotVersion: t.integer().notNull().default(1),
  snapshotHash: t.varchar().notNull(),
  snapshot: jsonb().notNull(),
  expiresAt: t.timestamp({ mode: 'string' }),
  ...timestamps
}), (table) => [
  uniqueIndex('patient_context_snapshot_watermark_unique_idx').on(
    table.organizationId, table.clinicId, table.profileId, table.sourceWatermark
  ),
  index('patient_context_snapshot_profile_asof_idx').on(table.profileId, table.asOf)
]);

export const webhookSubscription = pgTable('webhook_subscription', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().references(() => clinic.id, { onDelete: 'cascade' }),
  serviceIdentityId: t.uuid().notNull().references(() => agentServiceIdentity.id, { onDelete: 'cascade' }),
  endpointUrl: t.text().notNull(),
  secretReference: t.varchar().notNull(),
  eventTypes: jsonb().notNull().default([]),
  status: webhookSubscriptionStatusEnum().notNull().default('ACTIVE'),
  createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
  ...timestamps
}), (table) => [index('webhook_subscription_scope_status_idx').on(table.organizationId, table.clinicId, table.status)]);

export const webhookDelivery = pgTable('webhook_delivery', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  subscriptionId: t.uuid().notNull().references(() => webhookSubscription.id, { onDelete: 'cascade' }),
  eventId: t.uuid().notNull(),
  eventType: t.varchar().notNull(),
  status: webhookDeliveryStatusEnum().notNull().default('PENDING'),
  payloadHash: t.varchar().notNull(),
  attemptCount: t.integer().notNull().default(0),
  nextAttemptAt: t.timestamp({ mode: 'string' }),
  deliveredAt: t.timestamp({ mode: 'string' }),
  responseStatus: t.integer(),
  failureClass: t.varchar(),
  ...timestamps
}), (table) => [
  uniqueIndex('webhook_delivery_subscription_event_unique_idx').on(table.subscriptionId, table.eventId),
  index('webhook_delivery_status_attempt_idx').on(table.status, table.nextAttemptAt)
]);

export const selectAgentServiceIdentitySchema = createSelectSchema(agentServiceIdentity);
export const insertAgentServiceIdentitySchema = createInsertSchema(agentServiceIdentity);
export const selectAgentGrantSchema = createSelectSchema(agentGrant);
export const insertAgentGrantSchema = createInsertSchema(agentGrant);
export const selectAgentRequestSchema = createSelectSchema(agentRequest);
export const insertAgentRequestSchema = createInsertSchema(agentRequest);
export const selectPatientContextSnapshotSchema = createSelectSchema(patientContextSnapshot);
export const insertPatientContextSnapshotSchema = createInsertSchema(patientContextSnapshot);
export const selectWebhookSubscriptionSchema = createSelectSchema(webhookSubscription);
export const insertWebhookSubscriptionSchema = createInsertSchema(webhookSubscription);
export const selectWebhookDeliverySchema = createSelectSchema(webhookDelivery);
export const insertWebhookDeliverySchema = createInsertSchema(webhookDelivery);

export type AgentGrant = typeof agentGrant.$inferSelect;
export type AgentRequest = typeof agentRequest.$inferSelect;
export type PatientContextSnapshot = typeof patientContextSnapshot.$inferSelect;
