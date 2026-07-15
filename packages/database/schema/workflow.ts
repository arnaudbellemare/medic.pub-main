import { timestamps } from '../utils/timestamps';
import { appointment } from './appointment';
import { user } from './auth';
import { history } from './history';
import { clinicRoleEnum } from './member';
import {
  clinicLocation,
  moduleDefinition,
  patientClinicEnrollment,
  specialtyDefinition
} from './modular-platform';
import { profile } from './profile';
import { reviewItem } from './clinical-operations';
import { clinic, organization } from './tenant';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const workflowDefinitionStatusEnum = pgEnum('workflow_definition_status', [
  'DRAFT',
  'PUBLISHED',
  'RETIRED'
]);
export const workflowStepTypeEnum = pgEnum('workflow_step_type', [
  'FORM',
  'REVIEW',
  'TASK',
  'AUTOMATION',
  'WAIT'
]);
export const workflowRunStatusEnum = pgEnum('workflow_run_status', [
  'DRAFT',
  'READY',
  'ACTIVE',
  'WAITING',
  'BLOCKED',
  'COMPLETED',
  'CANCELLED'
]);
export const workflowStepRunStatusEnum = pgEnum('workflow_step_run_status', [
  'PENDING',
  'READY',
  'IN_PROGRESS',
  'WAITING',
  'BLOCKED',
  'COMPLETED',
  'SKIPPED',
  'CANCELLED'
]);
export const workflowTaskStatusEnum = pgEnum('workflow_task_status', [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED'
]);
export const workflowPriorityEnum = pgEnum('workflow_priority', ['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export const encounterStatusEnum = pgEnum('encounter_status', [
  'PLANNED',
  'IN_PROGRESS',
  'FINISHED',
  'CANCELLED',
  'ENTERED_IN_ERROR'
]);
export const formResponseStatusEnum = pgEnum('form_response_status', [
  'DRAFT',
  'COMPLETED',
  'SIGNED',
  'AMENDED',
  'SUPERSEDED'
]);

export const formDefinition = pgTable(
  'form_definition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    moduleDefinitionId: t
      .uuid()
      .notNull()
      .references(() => moduleDefinition.id, { onDelete: 'restrict' }),
    specialtyDefinitionId: t.uuid().references(() => specialtyDefinition.id, { onDelete: 'set null' }),
    key: t.varchar().notNull(),
    version: t.varchar().notNull(),
    title: t.varchar().notNull(),
    description: t.text().notNull().default(''),
    schema: jsonb().notNull(),
    uiSchema: jsonb().notNull().default({}),
    terminologyBindings: jsonb().notNull().default({}),
    validationRules: jsonb().notNull().default({}),
    status: workflowDefinitionStatusEnum().notNull().default('DRAFT'),
    authoredBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    publishedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    publishedAt: t.timestamp({ mode: 'string' }),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('form_definition_key_version_unique_idx').on(table.moduleDefinitionId, table.key, table.version),
    index('form_definition_module_status_idx').on(table.moduleDefinitionId, table.status),
    index('form_definition_specialty_idx').on(table.specialtyDefinitionId)
  ]
);

export const workflowDefinition = pgTable(
  'workflow_definition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    moduleDefinitionId: t
      .uuid()
      .notNull()
      .references(() => moduleDefinition.id, { onDelete: 'restrict' }),
    specialtyDefinitionId: t.uuid().references(() => specialtyDefinition.id, { onDelete: 'set null' }),
    ownerOrganizationId: t.uuid().references(() => organization.id, { onDelete: 'cascade' }),
    key: t.varchar().notNull(),
    status: workflowDefinitionStatusEnum().notNull().default('DRAFT'),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('workflow_definition_module_key_unique_idx').on(table.moduleDefinitionId, table.key),
    index('workflow_definition_specialty_status_idx').on(table.specialtyDefinitionId, table.status),
    index('workflow_definition_owner_idx').on(table.ownerOrganizationId)
  ]
);

export const workflowDefinitionVersion = pgTable(
  'workflow_definition_version',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    workflowDefinitionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinition.id, { onDelete: 'cascade' }),
    version: t.varchar().notNull(),
    schemaVersion: t.integer().notNull().default(1),
    title: t.varchar().notNull(),
    description: t.text().notNull().default(''),
    initialStepKey: t.varchar().notNull(),
    trigger: jsonb().notNull().default({}),
    completionRules: jsonb().notNull().default({}),
    compiledDefinition: jsonb().notNull(),
    status: workflowDefinitionStatusEnum().notNull().default('DRAFT'),
    authoredBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    publishedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    publishedAt: t.timestamp({ mode: 'string' }),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('workflow_definition_version_unique_idx').on(table.workflowDefinitionId, table.version),
    index('workflow_definition_version_status_idx').on(table.workflowDefinitionId, table.status)
  ]
);

export const workflowStepDefinition = pgTable(
  'workflow_step_definition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    workflowDefinitionVersionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinitionVersion.id, { onDelete: 'cascade' }),
    key: t.varchar().notNull(),
    position: t.integer().notNull(),
    type: workflowStepTypeEnum().notNull(),
    title: t.varchar().notNull(),
    description: t.text().notNull().default(''),
    formDefinitionId: t.uuid().references(() => formDefinition.id, { onDelete: 'restrict' }),
    assignedRole: clinicRoleEnum(),
    slaMinutes: t.integer(),
    entryRules: jsonb().notNull().default({}),
    exitRules: jsonb().notNull().default({}),
    metadata: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('workflow_step_definition_version_key_unique_idx').on(table.workflowDefinitionVersionId, table.key),
    uniqueIndex('workflow_step_definition_version_position_unique_idx').on(
      table.workflowDefinitionVersionId,
      table.position
    ),
    index('workflow_step_definition_form_idx').on(table.formDefinitionId)
  ]
);

export const workflowTransitionDefinition = pgTable(
  'workflow_transition_definition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    workflowDefinitionVersionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinitionVersion.id, { onDelete: 'cascade' }),
    fromStepKey: t.varchar().notNull(),
    action: t.varchar().notNull(),
    toStepKey: t.varchar(),
    guardRules: jsonb().notNull().default({}),
    requiredCapability: t.varchar(),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('workflow_transition_definition_action_unique_idx').on(
      table.workflowDefinitionVersionId,
      table.fromStepKey,
      table.action
    ),
    index('workflow_transition_definition_target_idx').on(table.workflowDefinitionVersionId, table.toStepKey)
  ]
);

export const clinicWorkflowConfiguration = pgTable(
  'clinic_workflow_configuration',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'cascade' }),
    workflowDefinitionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinition.id, { onDelete: 'cascade' }),
    activeVersionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinitionVersion.id, { onDelete: 'restrict' }),
    enabled: t.boolean().notNull().default(false),
    roleMappings: jsonb().notNull().default({}),
    slaOverrides: jsonb().notNull().default({}),
    presentationOverrides: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('clinic_workflow_configuration_scope_unique_idx').on(
      table.organizationId,
      table.clinicId,
      table.workflowDefinitionId
    ),
    index('clinic_workflow_configuration_enabled_idx').on(table.organizationId, table.clinicId, table.enabled)
  ]
);

export const workflowRun = pgTable(
  'workflow_run',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'restrict' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'restrict' }),
    locationId: t.uuid().references(() => clinicLocation.id, { onDelete: 'set null' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'restrict' }),
    enrollmentId: t.uuid().references(() => patientClinicEnrollment.id, { onDelete: 'restrict' }),
    workflowDefinitionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinition.id, { onDelete: 'restrict' }),
    workflowDefinitionVersionId: t
      .uuid()
      .notNull()
      .references(() => workflowDefinitionVersion.id, { onDelete: 'restrict' }),
    title: t.varchar().notNull(),
    status: workflowRunStatusEnum().notNull().default('READY'),
    currentStepKey: t.varchar().notNull(),
    priority: workflowPriorityEnum().notNull().default('MEDIUM'),
    lockVersion: t.integer().notNull().default(1),
    startIdempotencyKey: t.varchar().notNull(),
    startedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    startedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    completedAt: t.timestamp({ mode: 'string' }),
    cancelledAt: t.timestamp({ mode: 'string' }),
    metadata: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('workflow_run_start_idempotency_unique_idx').on(table.startIdempotencyKey),
    index('workflow_run_scope_status_idx').on(table.organizationId, table.clinicId, table.status),
    index('workflow_run_profile_status_idx').on(table.profileId, table.status),
    index('workflow_run_definition_version_idx').on(table.workflowDefinitionVersionId)
  ]
);

export const workflowStepRun = pgTable(
  'workflow_step_run',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    workflowRunId: t
      .uuid()
      .notNull()
      .references(() => workflowRun.id, { onDelete: 'cascade' }),
    workflowStepDefinitionId: t
      .uuid()
      .notNull()
      .references(() => workflowStepDefinition.id, { onDelete: 'restrict' }),
    stepKey: t.varchar().notNull(),
    attempt: t.integer().notNull().default(1),
    status: workflowStepRunStatusEnum().notNull().default('READY'),
    assignedRole: clinicRoleEnum(),
    assignedUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    dueAt: t.timestamp({ mode: 'string' }),
    enteredAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    completedAt: t.timestamp({ mode: 'string' }),
    blockerReason: t.text(),
    metadata: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('workflow_step_run_attempt_unique_idx').on(table.workflowRunId, table.stepKey, table.attempt),
    index('workflow_step_run_status_due_idx').on(table.status, table.dueAt),
    index('workflow_step_run_assignee_status_idx').on(table.assignedUserId, table.status)
  ]
);

export const workflowTask = pgTable(
  'workflow_task',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    workflowRunId: t
      .uuid()
      .notNull()
      .references(() => workflowRun.id, { onDelete: 'cascade' }),
    workflowStepRunId: t.uuid().references(() => workflowStepRun.id, { onDelete: 'cascade' }),
    reviewItemId: t.uuid().references(() => reviewItem.id, { onDelete: 'set null' }),
    kind: t.varchar().notNull(),
    title: t.varchar().notNull(),
    status: workflowTaskStatusEnum().notNull().default('OPEN'),
    priority: workflowPriorityEnum().notNull().default('MEDIUM'),
    assignedRole: clinicRoleEnum(),
    assignedUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    dueAt: t.timestamp({ mode: 'string' }),
    completedAt: t.timestamp({ mode: 'string' }),
    completionData: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('workflow_task_run_status_idx').on(table.workflowRunId, table.status),
    index('workflow_task_assignee_status_idx').on(table.assignedUserId, table.status),
    index('workflow_task_due_status_idx').on(table.dueAt, table.status)
  ]
);

export const workflowTransition = pgTable(
  'workflow_transition',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    workflowRunId: t
      .uuid()
      .notNull()
      .references(() => workflowRun.id, { onDelete: 'cascade' }),
    workflowStepRunId: t.uuid().references(() => workflowStepRun.id, { onDelete: 'set null' }),
    fromStepKey: t.varchar(),
    toStepKey: t.varchar(),
    fromRunStatus: workflowRunStatusEnum(),
    toRunStatus: workflowRunStatusEnum().notNull(),
    action: t.varchar().notNull(),
    actorUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    reason: t.text(),
    auditEventId: t.uuid().references(() => history.id, { onDelete: 'set null' }),
    idempotencyKey: t.varchar().notNull(),
    occurredAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    metadata: jsonb().notNull().default({})
  }),
  (table) => [
    uniqueIndex('workflow_transition_idempotency_unique_idx').on(table.idempotencyKey),
    index('workflow_transition_run_occurred_idx').on(table.workflowRunId, table.occurredAt)
  ]
);

export const encounter = pgTable(
  'encounter',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    organizationId: t
      .uuid()
      .notNull()
      .references(() => organization.id, { onDelete: 'restrict' }),
    clinicId: t
      .uuid()
      .notNull()
      .references(() => clinic.id, { onDelete: 'restrict' }),
    locationId: t.uuid().references(() => clinicLocation.id, { onDelete: 'set null' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'restrict' }),
    workflowRunId: t.uuid().references(() => workflowRun.id, { onDelete: 'set null' }),
    appointmentId: t.uuid().references(() => appointment.id, { onDelete: 'set null' }),
    specialtyDefinitionId: t.uuid().references(() => specialtyDefinition.id, { onDelete: 'set null' }),
    practitionerUserId: t.text().references(() => user.id, { onDelete: 'set null' }),
    type: t.varchar().notNull(),
    status: encounterStatusEnum().notNull().default('PLANNED'),
    startedAt: t.timestamp({ mode: 'string' }),
    endedAt: t.timestamp({ mode: 'string' }),
    fhirResourceId: t.varchar(),
    metadata: jsonb().notNull().default({}),
    ...timestamps
  }),
  (table) => [
    index('encounter_scope_status_idx').on(table.organizationId, table.clinicId, table.status),
    index('encounter_profile_started_idx').on(table.profileId, table.startedAt),
    index('encounter_workflow_run_idx').on(table.workflowRunId)
  ]
);

export const formResponse = pgTable(
  'form_response',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    formDefinitionId: t
      .uuid()
      .notNull()
      .references(() => formDefinition.id, { onDelete: 'restrict' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'restrict' }),
    encounterId: t.uuid().references(() => encounter.id, { onDelete: 'set null' }),
    workflowStepRunId: t.uuid().references(() => workflowStepRun.id, { onDelete: 'set null' }),
    status: formResponseStatusEnum().notNull().default('DRAFT'),
    response: jsonb().notNull().default({}),
    contentHash: t.varchar(),
    authoredBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    signedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    signedAt: t.timestamp({ mode: 'string' }),
    supersedesResponseId: t.uuid(),
    ...timestamps
  }),
  (table) => [
    index('form_response_profile_status_idx').on(table.profileId, table.status),
    index('form_response_encounter_idx').on(table.encounterId),
    index('form_response_step_run_idx').on(table.workflowStepRunId),
    uniqueIndex('form_response_signed_content_unique_idx')
      .on(table.formDefinitionId, table.profileId, table.contentHash)
      .where(sql`"status" = 'SIGNED' AND "contentHash" IS NOT NULL`)
  ]
);

export const selectWorkflowDefinitionSchema = createSelectSchema(workflowDefinition);
export const insertWorkflowDefinitionSchema = createInsertSchema(workflowDefinition);
export const selectWorkflowDefinitionVersionSchema = createSelectSchema(workflowDefinitionVersion);
export const insertWorkflowDefinitionVersionSchema = createInsertSchema(workflowDefinitionVersion);
export const selectWorkflowStepDefinitionSchema = createSelectSchema(workflowStepDefinition);
export const insertWorkflowStepDefinitionSchema = createInsertSchema(workflowStepDefinition);
export const selectWorkflowTransitionDefinitionSchema = createSelectSchema(workflowTransitionDefinition);
export const insertWorkflowTransitionDefinitionSchema = createInsertSchema(workflowTransitionDefinition);
export const selectWorkflowRunSchema = createSelectSchema(workflowRun);
export const insertWorkflowRunSchema = createInsertSchema(workflowRun);
export const selectWorkflowStepRunSchema = createSelectSchema(workflowStepRun);
export const insertWorkflowStepRunSchema = createInsertSchema(workflowStepRun);
export const selectWorkflowTaskSchema = createSelectSchema(workflowTask);
export const insertWorkflowTaskSchema = createInsertSchema(workflowTask);
export const selectWorkflowTransitionSchema = createSelectSchema(workflowTransition);
export const insertWorkflowTransitionSchema = createInsertSchema(workflowTransition);
export const selectEncounterSchema = createSelectSchema(encounter);
export const insertEncounterSchema = createInsertSchema(encounter);
export const selectFormDefinitionSchema = createSelectSchema(formDefinition);
export const insertFormDefinitionSchema = createInsertSchema(formDefinition);
export const selectFormResponseSchema = createSelectSchema(formResponse);
export const insertFormResponseSchema = createInsertSchema(formResponse);

export type WorkflowDefinition = typeof workflowDefinition.$inferSelect;
export type WorkflowDefinitionVersion = typeof workflowDefinitionVersion.$inferSelect;
export type WorkflowStepDefinition = typeof workflowStepDefinition.$inferSelect;
export type WorkflowTransitionDefinition = typeof workflowTransitionDefinition.$inferSelect;
export type WorkflowRun = typeof workflowRun.$inferSelect;
export type WorkflowRunInsert = typeof workflowRun.$inferInsert;
export type WorkflowStepRun = typeof workflowStepRun.$inferSelect;
export type WorkflowTask = typeof workflowTask.$inferSelect;
export type WorkflowTransition = typeof workflowTransition.$inferSelect;
export type Encounter = typeof encounter.$inferSelect;
export type FormDefinition = typeof formDefinition.$inferSelect;
export type FormResponse = typeof formResponse.$inferSelect;
