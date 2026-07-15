import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { requireTenantScope, TenantScopeError } from '../lib/tenant-scope';
import {
  applyWorkflowRunLifecycleAction,
  assignWorkflowTask,
  startWorkflowRun,
  transitionWorkflowRun,
  WorkflowRuntimeError
} from '../lib/workflow/runtime';
import { clinicContextMiddleware } from '../middlewares/clinic-context-middleware';
import { compileWorkflowDefinition } from '../lib/workflow/definition-compiler';
import { getPatientContext } from '../lib/patient-context';
import { assertCurrentFormReadyForTransition, WorkflowFormGuardError } from '../lib/forms/workflow-form';
import {
  authorizeWorkflowRun,
  authorizeWorkflowStart,
  validateWorkflowAssignee,
  WorkflowAuthorizationError
} from '../lib/workflow/authorization';
import { ORPCError } from '@orpc/server';
import {
  and,
  db,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  member,
  or,
  profile,
  specialtyDefinition,
  sql,
  workflowRun,
  workflowDefinition,
  workflowDefinitionVersion,
  workflowStepRun,
  workflowTask,
  workflowTransition
} from '@repo/database';
import { z } from 'zod';

const start = o
  .use(clinicContextMiddleware)
  .input(
    z.object({
      profileId: z.string().uuid(),
      workflowDefinitionVersionId: z.string().uuid(),
      enrollmentId: z.string().uuid(),
      locationId: z.string().uuid().optional(),
      title: z.string().min(1).max(200).optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
      idempotencyKey: z.string().min(8).max(160),
      metadata: z.record(z.string(), z.unknown()).optional()
    })
  )
  .handler(async ({ input, context }) => {
    try {
      const scope = requireTenantScope(context.tenant);
      const authorization = await authorizeWorkflowStart({
        scope,
        clinicContext: context.clinicContext,
        userId: context.session!.user.id,
        profileId: input.profileId,
        enrollmentId: input.enrollmentId,
        workflowDefinitionVersionId: input.workflowDefinitionVersionId,
        locationId: input.locationId
      });
      const created = await startWorkflowRun({
        ...input,
        locationId: authorization.locationId,
        scope,
        actorUserId: context.session!.user.id
      });
      return created;
    } catch (error) {
      throw mapWorkflowError(error);
    }
  });

const transition = o
  .use(clinicContextMiddleware)
  .input(
    z.object({
      workflowRunId: z.string().uuid(),
      action: z.string().min(1).max(96).regex(/^[a-z][a-z0-9_-]*$/),
      expectedLockVersion: z.number().int().positive(),
      idempotencyKey: z.string().min(8).max(160),
      reason: z.string().max(2000).optional(),
      facts: z.record(z.string(), z.unknown()).optional()
    })
  )
  .handler(async ({ input, context }) => {
    try {
      const scope = requireTenantScope(context.tenant);
      const authorization = await authorizeWorkflowRun({
        scope,
        clinicContext: context.clinicContext,
        userId: context.session!.user.id,
        workflowRunId: input.workflowRunId,
        requiredCapability: 'workflow.transition',
        requireCurrentAssignment: true
      });
      await assertCurrentFormReadyForTransition(authorization.run.id, authorization.run.currentStepKey);
      const updated = await transitionWorkflowRun({
        ...input,
        scope,
        profileId: authorization.run.profileId,
        actorUserId: context.session!.user.id,
        allowedCapabilities: authorization.allowedActions
      });
      return updated;
    } catch (error) {
      throw mapWorkflowError(error);
    }
  });

const lifecycle = o
  .use(clinicContextMiddleware)
  .input(
    z.object({
      workflowRunId: z.string().uuid(),
      action: z.enum(['pause', 'block', 'resume', 'cancel']),
      expectedLockVersion: z.number().int().positive(),
      idempotencyKey: z.string().min(8).max(160),
      reason: z.string().max(2000).optional()
    })
  )
  .handler(async ({ input, context }) => {
    try {
      const scope = requireTenantScope(context.tenant);
      const authorization = await authorizeWorkflowRun({
        scope,
        clinicContext: context.clinicContext,
        userId: context.session!.user.id,
        workflowRunId: input.workflowRunId,
        requiredCapability: 'workflow.transition',
        requireCurrentAssignment: true
      });
      const updated = await applyWorkflowRunLifecycleAction({
        ...input,
        scope,
        profileId: authorization.run.profileId,
        actorUserId: context.session!.user.id
      });
      return updated;
    } catch (error) {
      throw mapWorkflowError(error);
    }
  });

const assign = o
  .use(clinicContextMiddleware)
  .input(
    z.object({
      workflowRunId: z.string().uuid(),
      taskId: z.string().uuid(),
      assigneeUserId: z.string().min(1).max(128),
      idempotencyKey: z.string().min(8).max(160)
    })
  )
  .handler(async ({ input, context }) => {
    try {
      const scope = requireTenantScope(context.tenant);
      const authorization = await authorizeWorkflowRun({
        scope,
        clinicContext: context.clinicContext,
        userId: context.session!.user.id,
        workflowRunId: input.workflowRunId,
        requiredCapability: 'workflow.transition'
      });
      const task = await db.query.workflowTask.findFirst({
        where: and(eq(workflowTask.id, input.taskId), eq(workflowTask.workflowRunId, input.workflowRunId))
      });
      if (!task) throw new WorkflowRuntimeError('NOT_FOUND', 'Workflow task not found.');
      await validateWorkflowAssignee({
        scope,
        workflow: authorization,
        assigneeUserId: input.assigneeUserId,
        requiredRole: task.assignedRole
      });
      const updated = await assignWorkflowTask({
        ...input,
        scope,
        profileId: authorization.run.profileId,
        actorUserId: context.session!.user.id
      });
      return updated;
    } catch (error) {
      throw mapWorkflowError(error);
    }
  });

const getById = o
  .use(clinicContextMiddleware)
  .input(z.object({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    const scope = requireTenantScope(context.tenant);
    let authorization;
    try {
      authorization = await authorizeWorkflowRun({
        scope,
        clinicContext: context.clinicContext,
        userId: context.session!.user.id,
        workflowRunId: input.id,
        requiredCapability: 'workflow.read'
      });
    } catch (error) {
      throw mapWorkflowError(error);
    }
    const run = authorization.run;

    const [steps, tasks, transitions, definitionVersions, patientContext] = await Promise.all([
      db.select().from(workflowStepRun).where(eq(workflowStepRun.workflowRunId, run.id)),
      db.select().from(workflowTask).where(eq(workflowTask.workflowRunId, run.id)),
      db
        .select()
        .from(workflowTransition)
        .where(eq(workflowTransition.workflowRunId, run.id))
        .orderBy(workflowTransition.occurredAt),
      db
        .select()
        .from(workflowDefinitionVersion)
        .where(eq(workflowDefinitionVersion.id, run.workflowDefinitionVersionId))
        .limit(1),
      getPatientContext({ scope, profileId: run.profileId })
    ]);
    const compiled = definitionVersions[0]
      ? compileWorkflowDefinition(definitionVersions[0].compiledDefinition)
      : null;
    const currentStep = compiled?.steps.find((step) => step.key === run.currentStepKey) ?? null;
    const canTransition = authorization.allowedActions.includes('*') || authorization.allowedActions.includes('workflow.transition');
    const availableActions = compiled && canTransition
      ? Object.values(compiled.transitionsByStep[run.currentStepKey] ?? {}).filter(
          (transition) => !transition.requiredCapability ||
            authorization.allowedActions.includes('*') ||
            authorization.allowedActions.includes(transition.requiredCapability)
        )
      : [];
    return { run, steps, tasks, transitions, currentStep, availableActions, patientContext };
  });

const list = o
  .use(clinicContextMiddleware)
  .input(
    paginationInputSchema.unwrap().extend({
      status: z.enum(['DRAFT', 'READY', 'ACTIVE', 'WAITING', 'BLOCKED', 'COMPLETED', 'CANCELLED']).optional(),
      view: z.enum(['mine', 'due', 'waiting', 'blocked', 'unassigned', 'all']).default('mine'),
      specialtyDefinitionId: z.string().uuid().optional(),
      locationId: z.string().uuid().optional(),
      query: z.string().max(120).optional()
    }).optional()
  )
  .handler(async ({ input, context }) => {
    const scope = requireTenantScope(context.tenant);
    const { limit, offset } = paginationFields(input);
    const administrativeRoles = new Set(['OWNER', 'ADMIN', 'CLINIC_ADMIN']);
    const isClinicAdministrator = context.clinicContext.organizationRoles.some((role) => administrativeRoles.has(role));
    if (!isClinicAdministrator && context.clinicContext.practitionerRoles.length === 0) {
      throw new ORPCError('FORBIDDEN', { message: 'A clinic staff assignment is required to view the workflow queue.' });
    }

    const requestedLocationId = context.clinicContext.locationId ?? input?.locationId;
    if (
      requestedLocationId &&
      !context.clinicContext.locations.some((location) => location.id === requestedLocationId)
    ) {
      throw new ORPCError('FORBIDDEN', { message: 'The requested location is outside the active clinic context.' });
    }

    const assignedSpecialtyIds = context.clinicContext.specialties.map((specialty) => specialty.id);
    if (
      input?.specialtyDefinitionId &&
      !context.clinicContext.hasAllSpecialties &&
      !assignedSpecialtyIds.includes(input.specialtyDefinitionId)
    ) {
      throw new ORPCError('FORBIDDEN', { message: 'The requested specialty is not assigned to this user.' });
    }

    const view = input?.view ?? 'mine';
    const openTaskStatuses = ['OPEN', 'ASSIGNED', 'IN_PROGRESS'];
    const patientAuthorization = isClinicAdministrator
      ? undefined
      : sql`(
          EXISTS (
            SELECT 1 FROM "member" patient_member
            WHERE patient_member."profileId" = ${workflowRun.profileId}
              AND patient_member."userId" = ${context.session!.user.id}
              AND patient_member."deletedAt" IS NULL
          ) OR EXISTS (
            SELECT 1 FROM "patient_clinic_enrollment" enrollment
            WHERE enrollment."profileId" = ${workflowRun.profileId}
              AND enrollment."organizationId" = ${scope.organizationId}
              AND enrollment."clinicId" = ${scope.clinicId}
              AND enrollment."primaryPractitionerUserId" = ${context.session!.user.id}
              AND enrollment.status = 'ACTIVE'
              AND enrollment."deletedAt" IS NULL
          )
        )`;
    const viewPredicate =
      view === 'mine'
        ? sql`EXISTS (SELECT 1 FROM "workflow_task" task WHERE task."workflowRunId" = ${workflowRun.id} AND task."assignedUserId" = ${context.session!.user.id} AND task.status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS'))`
        : view === 'due'
          ? sql`EXISTS (SELECT 1 FROM "workflow_task" task WHERE task."workflowRunId" = ${workflowRun.id} AND task."dueAt" <= now() AND task.status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS'))`
          : view === 'unassigned'
            ? sql`EXISTS (SELECT 1 FROM "workflow_task" task WHERE task."workflowRunId" = ${workflowRun.id} AND task."assignedUserId" IS NULL AND task.status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS'))`
            : view === 'waiting'
              ? eq(workflowRun.status, 'WAITING')
              : view === 'blocked'
                ? eq(workflowRun.status, 'BLOCKED')
                : undefined;
    const specialtyPredicate = input?.specialtyDefinitionId
      ? eq(workflowDefinition.specialtyDefinitionId, input.specialtyDefinitionId)
      : !context.clinicContext.hasAllSpecialties
        ? assignedSpecialtyIds.length > 0
          ? inArray(workflowDefinition.specialtyDefinitionId, assignedSpecialtyIds)
          : sql`false`
        : undefined;
    const normalizedQuery = input?.query?.trim();

    const runs = await db
      .select({
        id: workflowRun.id,
        title: workflowRun.title,
        status: workflowRun.status,
        currentStepKey: workflowRun.currentStepKey,
        priority: workflowRun.priority,
        lockVersion: workflowRun.lockVersion,
        startedAt: workflowRun.startedAt,
        updatedAt: workflowRun.updatedAt,
        locationId: workflowRun.locationId,
        profileId: workflowRun.profileId,
        workflowDefinitionVersionId: workflowRun.workflowDefinitionVersionId,
        patientFirstName: profile.firstName,
        patientLastName: profile.lastName,
        specialtyId: specialtyDefinition.id,
        specialtyKey: specialtyDefinition.key,
        specialtyDisplayName: specialtyDefinition.displayName
      })
      .from(workflowRun)
      .innerJoin(profile, eq(profile.id, workflowRun.profileId))
      .innerJoin(workflowDefinition, eq(workflowDefinition.id, workflowRun.workflowDefinitionId))
      .leftJoin(specialtyDefinition, eq(specialtyDefinition.id, workflowDefinition.specialtyDefinitionId))
      .where(
        and(
          eq(workflowRun.organizationId, scope.organizationId),
          eq(workflowRun.clinicId, scope.clinicId),
          requestedLocationId ? eq(workflowRun.locationId, requestedLocationId) : undefined,
          input?.status ? eq(workflowRun.status, input.status) : undefined,
          specialtyPredicate,
          patientAuthorization,
          viewPredicate,
          normalizedQuery
            ? or(
                ilike(workflowRun.title, `%${normalizedQuery}%`),
                ilike(profile.firstName, `%${normalizedQuery}%`),
                ilike(profile.lastName, `%${normalizedQuery}%`)
              )
            : undefined,
          isNull(workflowRun.deletedAt),
          isNull(profile.deletedAt)
        )
      )
      .orderBy(desc(workflowRun.updatedAt))
      .limit(limit)
      .offset(offset);

    if (runs.length === 0) return [];
    const tasks = await db
      .select({
        id: workflowTask.id,
        workflowRunId: workflowTask.workflowRunId,
        title: workflowTask.title,
        status: workflowTask.status,
        assignedRole: workflowTask.assignedRole,
        assignedUserId: workflowTask.assignedUserId,
        dueAt: workflowTask.dueAt,
        priority: workflowTask.priority
      })
      .from(workflowTask)
      .where(
        and(
          inArray(workflowTask.workflowRunId, runs.map((run) => run.id)),
          inArray(workflowTask.status, openTaskStatuses as Array<'OPEN' | 'ASSIGNED' | 'IN_PROGRESS'>),
          isNull(workflowTask.deletedAt)
        )
      )
      .orderBy(workflowTask.dueAt);

    return runs.map((run) => ({
      ...run,
      patient: { id: run.profileId, firstName: run.patientFirstName, lastName: run.patientLastName },
      specialty: run.specialtyId
        ? { id: run.specialtyId, key: run.specialtyKey!, displayName: run.specialtyDisplayName! }
        : null,
      currentTask: tasks.find((task) => task.workflowRunId === run.id) ?? null
    }));
  });

const mapWorkflowError = (error: unknown): ORPCError<string, unknown> => {
  if (error instanceof TenantScopeError) {
    return new ORPCError('FORBIDDEN', { message: error.message });
  }
  if (!(error instanceof WorkflowRuntimeError)) {
    if (error instanceof WorkflowFormGuardError) return new ORPCError('BAD_REQUEST', { message: error.message });
    if (error instanceof WorkflowAuthorizationError) {
      if (error.code === 'NOT_FOUND') return new ORPCError('NOT_FOUND', { message: error.message });
      return new ORPCError('FORBIDDEN', { message: error.message });
    }
    return new ORPCError('INTERNAL_SERVER_ERROR', { message: 'The workflow operation failed.' });
  }
  if (error.code === 'NOT_FOUND') return new ORPCError('NOT_FOUND', { message: error.message });
  if (error.code === 'NOT_ENABLED') return new ORPCError('FORBIDDEN', { message: error.message });
  if (error.code === 'VERSION_CONFLICT') return new ORPCError('CONFLICT', { message: error.message });
  return new ORPCError('BAD_REQUEST', { message: error.message });
};

export const workflowRouter = { start, transition, lifecycle, assign, getById, list };
