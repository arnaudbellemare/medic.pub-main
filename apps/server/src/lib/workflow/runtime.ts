import {
  and,
  clinicWorkflowConfiguration,
  db,
  domainEvent,
  eq,
  inArray,
  patientClinicEnrollment,
  reviewItem,
  sql,
  workflowDefinitionVersion,
  workflowRun,
  workflowStepDefinition,
  workflowStepRun,
  workflowTask,
  workflowTransition
} from '@repo/database';
import type { WorkflowRun, WorkflowStepRun } from '@repo/database';
import { assertRecordInTenantScope, type TenantScope } from '../tenant-scope';
import {
  compileWorkflowDefinition,
  evaluateWorkflowGuardRules,
  resolveWorkflowTransition,
  type CompiledWorkflowDefinition
} from './definition-compiler';
import {
  canAdvanceRun,
  resolveRunLifecycleAction,
  WorkflowLifecycleError,
  type WorkflowLifecycleAction
} from './run-lifecycle';

export type WorkflowRuntimeErrorCode =
  | 'NOT_FOUND'
  | 'NOT_ENABLED'
  | 'INVALID_DEFINITION'
  | 'INVALID_TRANSITION'
  | 'GUARD_REJECTED'
  | 'VERSION_CONFLICT';

export class WorkflowRuntimeError extends Error {
  readonly code: WorkflowRuntimeErrorCode;

  constructor(code: WorkflowRuntimeErrorCode, message: string) {
    super(message);
    this.name = 'WorkflowRuntimeError';
    this.code = code;
  }
}

type StartWorkflowRunInput = {
  scope: TenantScope;
  profileId: string;
  enrollmentId?: string;
  workflowDefinitionVersionId: string;
  locationId?: string;
  title?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  actorUserId: string;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
};

type TransitionWorkflowRunInput = {
  scope: TenantScope;
  profileId: string;
  workflowRunId: string;
  action: string;
  expectedLockVersion: number;
  actorUserId: string;
  idempotencyKey: string;
  reason?: string;
  facts?: Record<string, unknown>;
  allowedCapabilities?: string[];
};

export const startWorkflowRun = async (input: StartWorkflowRunInput) => {
  const scopedIdempotencyKey = scopeIdempotencyKey(input.scope, input.idempotencyKey);
  const [existing] = await db
    .select()
    .from(workflowRun)
    .where(eq(workflowRun.startIdempotencyKey, scopedIdempotencyKey))
    .limit(1);

  if (existing) {
    assertRecordInTenantScope(input.scope, existing);
    if (existing.profileId !== input.profileId) {
      throw new WorkflowRuntimeError('VERSION_CONFLICT', 'The idempotency key belongs to another patient workflow.');
    }
    return existing;
  }

  const [version] = await db
    .select()
    .from(workflowDefinitionVersion)
    .where(eq(workflowDefinitionVersion.id, input.workflowDefinitionVersionId))
    .limit(1);

  if (!version || version.status !== 'PUBLISHED') {
    throw new WorkflowRuntimeError('NOT_FOUND', 'Published workflow definition version not found.');
  }

  const [configuration] = await db
    .select()
    .from(clinicWorkflowConfiguration)
    .where(
      and(
        eq(clinicWorkflowConfiguration.organizationId, input.scope.organizationId),
        eq(clinicWorkflowConfiguration.clinicId, input.scope.clinicId),
        eq(clinicWorkflowConfiguration.workflowDefinitionId, version.workflowDefinitionId),
        eq(clinicWorkflowConfiguration.activeVersionId, version.id),
        eq(clinicWorkflowConfiguration.enabled, true)
      )
    )
    .limit(1);

  if (!configuration) {
    throw new WorkflowRuntimeError('NOT_ENABLED', 'This workflow version is not enabled for the active clinic.');
  }

  if (input.enrollmentId) {
    const [enrollment] = await db
      .select()
      .from(patientClinicEnrollment)
      .where(eq(patientClinicEnrollment.id, input.enrollmentId))
      .limit(1);
    if (!enrollment || enrollment.profileId !== input.profileId || enrollment.status !== 'ACTIVE') {
      throw new WorkflowRuntimeError('NOT_FOUND', 'Active patient enrollment not found.');
    }
    assertRecordInTenantScope(input.scope, enrollment);
  }

  const compiled = parseCompiledDefinition(version.compiledDefinition);
  const initialStep = compiled.steps.find((step) => step.key === compiled.initialStepKey);
  if (!initialStep) throw new WorkflowRuntimeError('INVALID_DEFINITION', 'Initial workflow step is missing.');

  const [initialStepRecord] = await db
    .select()
    .from(workflowStepDefinition)
    .where(
      and(
        eq(workflowStepDefinition.workflowDefinitionVersionId, version.id),
        eq(workflowStepDefinition.key, initialStep.key)
      )
    )
    .limit(1);
  if (!initialStepRecord) throw new WorkflowRuntimeError('INVALID_DEFINITION', 'Initial step record is missing.');
  const effectiveInitialStep = applyStepOverrides(initialStep, configuration);
  const presentation = asRecord(configuration.presentationOverrides);

  return db.transaction(async (tx) => {
    const [createdRun] = await tx
      .insert(workflowRun)
      .values({
        organizationId: input.scope.organizationId,
        clinicId: input.scope.clinicId,
        locationId: input.locationId,
        profileId: input.profileId,
        enrollmentId: input.enrollmentId,
        workflowDefinitionId: version.workflowDefinitionId,
        workflowDefinitionVersionId: version.id,
        title: input.title ?? (typeof presentation.title === 'string' ? presentation.title : version.title),
        status: 'ACTIVE',
        currentStepKey: initialStep.key,
        priority: input.priority ?? 'MEDIUM',
        startIdempotencyKey: scopedIdempotencyKey,
        startedBy: input.actorUserId,
        metadata: input.metadata ?? {}
      })
      .returning();

    if (!createdRun) throw new WorkflowRuntimeError('VERSION_CONFLICT', 'Workflow start could not be committed.');

    const [stepRun] = await tx
      .insert(workflowStepRun)
      .values({
        workflowRunId: createdRun.id,
        workflowStepDefinitionId: initialStepRecord.id,
        stepKey: initialStep.key,
        status: 'READY',
        assignedRole: effectiveInitialStep.assignedRole,
        dueAt: dueAt(effectiveInitialStep.slaMinutes)
      })
      .returning();

    await createWorkForStep(tx, createdRun, stepRun!, effectiveInitialStep);
    await tx.insert(workflowTransition).values({
      workflowRunId: createdRun.id,
      workflowStepRunId: stepRun!.id,
      fromRunStatus: null,
      toRunStatus: 'ACTIVE',
      toStepKey: initialStep.key,
      action: 'start',
      actorUserId: input.actorUserId,
      idempotencyKey: `${scopedIdempotencyKey}:start`
    });
    await emitWorkflowEvent(tx, createdRun, 'workflow.run.started', `${scopedIdempotencyKey}:started`, {
      workflowDefinitionVersionId: createdRun.workflowDefinitionVersionId
    });
    await emitWorkflowEvent(tx, createdRun, 'workflow.step.ready', `${scopedIdempotencyKey}:step:${initialStep.key}`, {
      stepKey: initialStep.key,
      workflowStepRunId: stepRun!.id
    });

    return createdRun;
  });
};

export const transitionWorkflowRun = async (input: TransitionWorkflowRunInput) => {
  const scopedIdempotencyKey = scopeIdempotencyKey(input.scope, input.idempotencyKey);
  const [existingTransition] = await db
    .select()
    .from(workflowTransition)
    .where(eq(workflowTransition.idempotencyKey, scopedIdempotencyKey))
    .limit(1);

  if (existingTransition) {
    const [existingRun] = await db
      .select()
      .from(workflowRun)
      .where(eq(workflowRun.id, existingTransition.workflowRunId))
      .limit(1);
    if (!existingRun) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow run not found.');
    assertRecordInTenantScope(input.scope, existingRun);
    return existingRun;
  }

  const [run] = await db
    .select()
    .from(workflowRun)
    .where(
      and(
        eq(workflowRun.id, input.workflowRunId),
        eq(workflowRun.organizationId, input.scope.organizationId),
        eq(workflowRun.clinicId, input.scope.clinicId),
        eq(workflowRun.profileId, input.profileId)
      )
    )
    .limit(1);
  if (!run) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow run not found.');
  if (run.lockVersion !== input.expectedLockVersion) {
    throw new WorkflowRuntimeError('VERSION_CONFLICT', 'The workflow changed; reload it before applying an action.');
  }
  if (!canAdvanceRun(run.status)) {
    throw new WorkflowRuntimeError(
      'INVALID_TRANSITION',
      run.status === 'COMPLETED' || run.status === 'CANCELLED'
        ? 'A terminal workflow cannot be advanced.'
        : `A ${run.status.toLowerCase()} workflow must be resumed before it can be advanced.`
    );
  }

  const [version] = await db
    .select()
    .from(workflowDefinitionVersion)
    .where(eq(workflowDefinitionVersion.id, run.workflowDefinitionVersionId))
    .limit(1);
  if (!version) throw new WorkflowRuntimeError('INVALID_DEFINITION', 'Workflow definition version not found.');
  const [configuration] = await db.select().from(clinicWorkflowConfiguration).where(and(
    eq(clinicWorkflowConfiguration.organizationId, input.scope.organizationId),
    eq(clinicWorkflowConfiguration.clinicId, input.scope.clinicId),
    eq(clinicWorkflowConfiguration.workflowDefinitionId, run.workflowDefinitionId),
    eq(clinicWorkflowConfiguration.enabled, true)
  )).limit(1);
  if (!configuration) throw new WorkflowRuntimeError('NOT_ENABLED', 'This workflow is no longer enabled for the active clinic.');
  const compiled = parseCompiledDefinition(version.compiledDefinition);
  const transition = resolveWorkflowTransition(compiled, run.currentStepKey, input.action);
  if (!transition) {
    throw new WorkflowRuntimeError('INVALID_TRANSITION', 'The action is not valid from the current workflow step.');
  }
  if (
    transition.requiredCapability &&
    !input.allowedCapabilities?.includes('*') &&
    !input.allowedCapabilities?.includes(transition.requiredCapability)
  ) {
    throw new WorkflowRuntimeError(
      'GUARD_REJECTED',
      `The transition requires capability ${transition.requiredCapability}.`
    );
  }
  if (!evaluateWorkflowGuardRules(transition.guardRules, input.facts ?? {})) {
    throw new WorkflowRuntimeError('GUARD_REJECTED', 'The workflow transition requirements were not satisfied.');
  }

  const [currentStepRun] = await db
    .select()
    .from(workflowStepRun)
    .where(and(eq(workflowStepRun.workflowRunId, run.id), eq(workflowStepRun.stepKey, run.currentStepKey)))
    .orderBy(sql`${workflowStepRun.attempt} DESC`)
    .limit(1);
  if (!currentStepRun) throw new WorkflowRuntimeError('INVALID_DEFINITION', 'Current workflow step run is missing.');

  const targetStep = transition.toStepKey
    ? compiled.steps.find((step) => step.key === transition.toStepKey)
    : undefined;
  const [targetStepRecord] = targetStep
    ? await db
        .select()
        .from(workflowStepDefinition)
        .where(
          and(
            eq(workflowStepDefinition.workflowDefinitionVersionId, version.id),
            eq(workflowStepDefinition.key, targetStep.key)
          )
        )
        .limit(1)
    : [];
  if (targetStep && !targetStepRecord) {
    throw new WorkflowRuntimeError('INVALID_DEFINITION', 'Target workflow step record is missing.');
  }
  const effectiveTargetStep = targetStep ? applyStepOverrides(targetStep, configuration) : undefined;

  return db.transaction(async (tx) => {
    const now = new Date().toISOString();
    await tx
      .update(workflowStepRun)
      .set({ status: 'COMPLETED', completedAt: now, updatedAt: now })
      .where(eq(workflowStepRun.id, currentStepRun.id));

    const nextStatus = transition.toStepKey ? 'ACTIVE' : 'COMPLETED';
    const [updatedRun] = await tx
      .update(workflowRun)
      .set({
        status: nextStatus,
        currentStepKey: transition.toStepKey ?? run.currentStepKey,
        lockVersion: run.lockVersion + 1,
        completedAt: nextStatus === 'COMPLETED' ? now : null,
        updatedAt: now
      })
      .where(and(eq(workflowRun.id, run.id), eq(workflowRun.lockVersion, input.expectedLockVersion)))
      .returning();
    if (!updatedRun) throw new WorkflowRuntimeError('VERSION_CONFLICT', 'The workflow changed during the action.');

    const [nextStepRun] = targetStep
      ? await tx
          .insert(workflowStepRun)
          .values({
            workflowRunId: run.id,
            workflowStepDefinitionId: targetStepRecord!.id,
            stepKey: targetStep.key,
            status: 'READY',
            assignedRole: effectiveTargetStep!.assignedRole,
            dueAt: dueAt(effectiveTargetStep!.slaMinutes)
          })
          .returning()
      : [];

    if (effectiveTargetStep && nextStepRun) await createWorkForStep(tx, updatedRun, nextStepRun, effectiveTargetStep);

    await tx.insert(workflowTransition).values({
      workflowRunId: run.id,
      workflowStepRunId: currentStepRun.id,
      fromStepKey: run.currentStepKey,
      toStepKey: transition.toStepKey,
      fromRunStatus: run.status,
      toRunStatus: nextStatus,
      action: input.action,
      actorUserId: input.actorUserId,
      reason: input.reason,
      idempotencyKey: scopedIdempotencyKey,
      metadata: { facts: input.facts ?? {} }
    });

    if (targetStep && nextStepRun) {
      await emitWorkflowEvent(tx, updatedRun, 'workflow.step.ready', `${scopedIdempotencyKey}:step:${targetStep.key}`, {
        stepKey: targetStep.key,
        workflowStepRunId: nextStepRun.id
      });
    }
    if (nextStatus === 'COMPLETED') {
      await emitWorkflowEvent(tx, updatedRun, 'workflow.run.completed', `${scopedIdempotencyKey}:completed`, {
        finalStepKey: run.currentStepKey
      });
    }

    return updatedRun;
  });
};

type LifecycleWorkflowRunInput = {
  scope: TenantScope;
  profileId: string;
  workflowRunId: string;
  action: WorkflowLifecycleAction;
  expectedLockVersion: number;
  actorUserId: string;
  idempotencyKey: string;
  reason?: string;
};

const OPEN_STEP_RUN_STATUSES = ['PENDING', 'READY', 'IN_PROGRESS', 'WAITING', 'BLOCKED'] as const;
const OPEN_TASK_STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] as const;

export const applyWorkflowRunLifecycleAction = async (input: LifecycleWorkflowRunInput) => {
  const scopedIdempotencyKey = scopeIdempotencyKey(input.scope, input.idempotencyKey);
  const [existingTransition] = await db
    .select()
    .from(workflowTransition)
    .where(eq(workflowTransition.idempotencyKey, scopedIdempotencyKey))
    .limit(1);

  if (existingTransition) {
    const [existingRun] = await db
      .select()
      .from(workflowRun)
      .where(eq(workflowRun.id, existingTransition.workflowRunId))
      .limit(1);
    if (!existingRun) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow run not found.');
    assertRecordInTenantScope(input.scope, existingRun);
    return existingRun;
  }

  const [run] = await db
    .select()
    .from(workflowRun)
    .where(
      and(
        eq(workflowRun.id, input.workflowRunId),
        eq(workflowRun.organizationId, input.scope.organizationId),
        eq(workflowRun.clinicId, input.scope.clinicId),
        eq(workflowRun.profileId, input.profileId)
      )
    )
    .limit(1);
  if (!run) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow run not found.');
  if (run.lockVersion !== input.expectedLockVersion) {
    throw new WorkflowRuntimeError('VERSION_CONFLICT', 'The workflow changed; reload it before applying an action.');
  }

  let resolution;
  try {
    resolution = resolveRunLifecycleAction(run.status, input.action, input.reason);
  } catch (error) {
    if (error instanceof WorkflowLifecycleError) {
      throw new WorkflowRuntimeError(
        error.code === 'REASON_REQUIRED' ? 'GUARD_REJECTED' : 'INVALID_TRANSITION',
        error.message
      );
    }
    throw error;
  }

  return db.transaction(async (tx) => {
    const now = new Date().toISOString();

    if (input.action === 'cancel') {
      await tx
        .update(workflowStepRun)
        .set({ status: 'CANCELLED', updatedAt: now })
        .where(
          and(eq(workflowStepRun.workflowRunId, run.id), inArray(workflowStepRun.status, [...OPEN_STEP_RUN_STATUSES]))
        );
      await tx
        .update(workflowTask)
        .set({ status: 'CANCELLED', updatedAt: now })
        .where(and(eq(workflowTask.workflowRunId, run.id), inArray(workflowTask.status, [...OPEN_TASK_STATUSES])));
    } else {
      await tx
        .update(workflowStepRun)
        .set({
          status: resolution.currentStepStatus,
          blockerReason: input.action === 'block' ? input.reason : null,
          updatedAt: now
        })
        .where(
          and(
            eq(workflowStepRun.workflowRunId, run.id),
            eq(workflowStepRun.stepKey, run.currentStepKey),
            inArray(workflowStepRun.status, [...OPEN_STEP_RUN_STATUSES])
          )
        );
    }

    const [updatedRun] = await tx
      .update(workflowRun)
      .set({
        status: resolution.toRunStatus,
        lockVersion: run.lockVersion + 1,
        cancelledAt: input.action === 'cancel' ? now : run.cancelledAt,
        updatedAt: now
      })
      .where(and(eq(workflowRun.id, run.id), eq(workflowRun.lockVersion, input.expectedLockVersion)))
      .returning();
    if (!updatedRun) throw new WorkflowRuntimeError('VERSION_CONFLICT', 'The workflow changed during the action.');

    await tx.insert(workflowTransition).values({
      workflowRunId: run.id,
      fromStepKey: run.currentStepKey,
      toStepKey: input.action === 'cancel' ? null : run.currentStepKey,
      fromRunStatus: run.status,
      toRunStatus: resolution.toRunStatus,
      action: input.action,
      actorUserId: input.actorUserId,
      reason: input.reason,
      idempotencyKey: scopedIdempotencyKey
    });
    await emitWorkflowEvent(tx, updatedRun, resolution.eventType, `${scopedIdempotencyKey}:${input.action}`, {
      stepKey: run.currentStepKey,
      reason: input.reason ?? null
    });

    return updatedRun;
  });
};

type AssignWorkflowTaskInput = {
  scope: TenantScope;
  profileId: string;
  workflowRunId: string;
  taskId: string;
  assigneeUserId: string;
  actorUserId: string;
  idempotencyKey: string;
};

export const assignWorkflowTask = async (input: AssignWorkflowTaskInput) => {
  const scopedIdempotencyKey = scopeIdempotencyKey(input.scope, input.idempotencyKey);
  const [run] = await db
    .select()
    .from(workflowRun)
    .where(
      and(
        eq(workflowRun.id, input.workflowRunId),
        eq(workflowRun.organizationId, input.scope.organizationId),
        eq(workflowRun.clinicId, input.scope.clinicId),
        eq(workflowRun.profileId, input.profileId)
      )
    )
    .limit(1);
  if (!run) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow run not found.');
  if (run.status === 'COMPLETED' || run.status === 'CANCELLED') {
    throw new WorkflowRuntimeError('INVALID_TRANSITION', 'Tasks on a terminal workflow cannot be reassigned.');
  }

  const [task] = await db
    .select()
    .from(workflowTask)
    .where(and(eq(workflowTask.id, input.taskId), eq(workflowTask.workflowRunId, run.id)))
    .limit(1);
  if (!task) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow task not found.');
  if (task.status === 'COMPLETED' || task.status === 'CANCELLED') {
    throw new WorkflowRuntimeError('INVALID_TRANSITION', 'A finished task cannot be reassigned.');
  }
  if (task.assignedUserId === input.assigneeUserId) return task;

  return db.transaction(async (tx) => {
    const now = new Date().toISOString();
    const [updatedTask] = await tx
      .update(workflowTask)
      .set({ assignedUserId: input.assigneeUserId, status: 'ASSIGNED', updatedAt: now })
      .where(eq(workflowTask.id, task.id))
      .returning();
    if (!updatedTask) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow task not found.');

    if (task.workflowStepRunId) {
      await tx
        .update(workflowStepRun)
        .set({ assignedUserId: input.assigneeUserId, updatedAt: now })
        .where(eq(workflowStepRun.id, task.workflowStepRunId));
    }

    await emitWorkflowEvent(tx, run, 'workflow.task.assigned', `${scopedIdempotencyKey}:assign:${task.id}`, {
      workflowTaskId: task.id,
      assigneeUserId: input.assigneeUserId,
      assignedBy: input.actorUserId
    });

    return updatedTask;
  });
};

const parseCompiledDefinition = (value: unknown): CompiledWorkflowDefinition => {
  try {
    return compileWorkflowDefinition(value);
  } catch {
    throw new WorkflowRuntimeError('INVALID_DEFINITION', 'Stored workflow definition failed validation.');
  }
};

const clinicRoles = new Set(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN']);
const asRecord = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const overrideForStep = (value: unknown, stepKey: string) => {
  const record = asRecord(value);
  return record[stepKey] ?? asRecord(record.steps)[stepKey];
};
const applyStepOverrides = (
  step: CompiledWorkflowDefinition['steps'][number],
  configuration: Pick<typeof clinicWorkflowConfiguration.$inferSelect, 'roleMappings' | 'slaOverrides'>
): CompiledWorkflowDefinition['steps'][number] => {
  const role = overrideForStep(configuration.roleMappings, step.key);
  const sla = overrideForStep(configuration.slaOverrides, step.key);
  return {
    ...step,
    assignedRole: typeof role === 'string' && clinicRoles.has(role)
      ? role as CompiledWorkflowDefinition['steps'][number]['assignedRole']
      : step.assignedRole,
    slaMinutes: typeof sla === 'number' && Number.isInteger(sla) && sla > 0 ? sla : step.slaMinutes
  };
};

const dueAt = (slaMinutes?: number): string | undefined =>
  slaMinutes ? new Date(Date.now() + slaMinutes * 60_000).toISOString() : undefined;

const scopeIdempotencyKey = (scope: TenantScope, key: string) =>
  `${scope.organizationId}:${scope.clinicId}:${key}`;

type WorkflowTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type WorkflowDomainEventType =
  | 'workflow.run.started'
  | 'workflow.step.ready'
  | 'workflow.task.assigned'
  | 'workflow.run.waiting'
  | 'workflow.run.blocked'
  | 'workflow.run.resumed'
  | 'workflow.run.cancelled'
  | 'workflow.run.completed';

const emitWorkflowEvent = async (
  tx: WorkflowTransaction,
  run: WorkflowRun,
  eventType: WorkflowDomainEventType,
  idempotencyKey: string,
  payload: Record<string, unknown>
) => {
  await tx
    .insert(domainEvent)
    .values({
      profileId: run.profileId,
      organizationId: run.organizationId,
      clinicId: run.clinicId,
      type: 'OTHER',
      aggregateType: 'WORKFLOW_RUN',
      aggregateId: run.id,
      idempotencyKey,
      payload: {
        eventType,
        workflowRunId: run.id,
        organizationId: run.organizationId,
        clinicId: run.clinicId,
        ...payload
      }
    })
    .onConflictDoNothing();
};

const createWorkForStep = async (
  tx: WorkflowTransaction,
  run: WorkflowRun,
  stepRun: WorkflowStepRun,
  step: CompiledWorkflowDefinition['steps'][number]
) => {
  if (step.type !== 'TASK' && step.type !== 'REVIEW') return;
  const [createdReviewItem] = step.type === 'REVIEW'
    ? await tx.insert(reviewItem).values({
        profileId: run.profileId,
        organizationId: run.organizationId,
        clinicId: run.clinicId,
        kind: 'OTHER',
        status: 'OPEN',
        priority: run.priority,
        title: step.title,
        summary: step.description,
        sourceType: 'OTHER',
        sourceId: run.id,
        sourceLabel: run.title,
        assignedRole: step.assignedRole,
        dueAt: stepRun.dueAt,
        metadata: { workflowRunId: run.id, workflowStepRunId: stepRun.id, stepKey: step.key }
      }).returning({ id: reviewItem.id })
    : [];

  await tx.insert(workflowTask).values({
    workflowRunId: run.id,
    workflowStepRunId: stepRun.id,
    reviewItemId: createdReviewItem?.id,
    kind: step.type,
    title: step.title,
    status: step.assignedRole ? 'ASSIGNED' : 'OPEN',
    priority: run.priority,
    assignedRole: step.assignedRole,
    dueAt: stepRun.dueAt
  });
};
