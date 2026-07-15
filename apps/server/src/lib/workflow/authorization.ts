import type { AuthorizedClinicContext } from '../clinic-context';
import type { TenantScope } from '../tenant-scope';
import type { ClinicRole } from '@repo/database/schema';
import {
  and,
  clinicModuleInstallation,
  clinicWorkflowConfiguration,
  db,
  eq,
  gte,
  isNull,
  lte,
  member,
  moduleDefinition,
  or,
  patientClinicEnrollment,
  practitionerAssignment,
  workflowDefinition,
  workflowDefinitionVersion,
  workflowRun,
  workflowTask
} from '@repo/database';

export type WorkflowAuthorizationErrorCode =
  | 'NOT_FOUND'
  | 'MODULE_DISABLED'
  | 'PATIENT_ACCESS_DENIED'
  | 'PRACTITIONER_ASSIGNMENT_REQUIRED'
  | 'CAPABILITY_DENIED';

export class WorkflowAuthorizationError extends Error {
  constructor(readonly code: WorkflowAuthorizationErrorCode, message: string) {
    super(message);
    this.name = 'WorkflowAuthorizationError';
  }
}

const administrativeRoles = new Set(['OWNER', 'ADMIN', 'CLINIC_ADMIN']);

const permissionsForRole = (manifest: unknown, role: string): string[] => {
  if (!manifest || typeof manifest !== 'object') return [];
  const permissions = (manifest as Record<string, unknown>).permissions;
  if (!permissions || typeof permissions !== 'object') return [];
  const actions = (permissions as Record<string, unknown>)[role];
  return Array.isArray(actions) ? actions.filter((action): action is string => typeof action === 'string') : [];
};

export const authorizeWorkflowRun = async ({
  scope,
  clinicContext,
  userId,
  workflowRunId,
  requiredCapability,
  requireCurrentAssignment = false
}: {
  scope: TenantScope;
  clinicContext: AuthorizedClinicContext & { locationId: string | null };
  userId: string;
  workflowRunId: string;
  requiredCapability?: string;
  requireCurrentAssignment?: boolean;
}) => {
  const [record] = await db
    .select({
      run: workflowRun,
      specialtyDefinitionId: workflowDefinition.specialtyDefinitionId,
      moduleDefinitionId: moduleDefinition.id,
      moduleManifest: moduleDefinition.manifest
    })
    .from(workflowRun)
    .innerJoin(workflowDefinition, eq(workflowDefinition.id, workflowRun.workflowDefinitionId))
    .innerJoin(moduleDefinition, eq(moduleDefinition.id, workflowDefinition.moduleDefinitionId))
    .innerJoin(
      clinicModuleInstallation,
      and(
        eq(clinicModuleInstallation.moduleKey, moduleDefinition.key),
        eq(clinicModuleInstallation.organizationId, scope.organizationId),
        eq(clinicModuleInstallation.clinicId, scope.clinicId),
        eq(clinicModuleInstallation.status, 'ACTIVE'),
        isNull(clinicModuleInstallation.deletedAt)
      )
    )
    .innerJoin(
      clinicWorkflowConfiguration,
      and(
        eq(clinicWorkflowConfiguration.workflowDefinitionId, workflowDefinition.id),
        eq(clinicWorkflowConfiguration.organizationId, scope.organizationId),
        eq(clinicWorkflowConfiguration.clinicId, scope.clinicId),
        eq(clinicWorkflowConfiguration.enabled, true),
        isNull(clinicWorkflowConfiguration.deletedAt)
      )
    )
    .where(
      and(
        eq(workflowRun.id, workflowRunId),
        eq(workflowRun.organizationId, scope.organizationId),
        eq(workflowRun.clinicId, scope.clinicId),
        clinicContext.locationId ? eq(workflowRun.locationId, clinicContext.locationId) : undefined,
        isNull(workflowRun.deletedAt)
      )
    )
    .limit(1);
  if (!record) throw new WorkflowAuthorizationError('NOT_FOUND', 'Workflow run not found in the active clinic.');

  const isAdministrator = clinicContext.organizationRoles.some((role) => administrativeRoles.has(role));
  if (isAdministrator) return { ...record, isAdministrator, allowedActions: ['*'] };

  const now = new Date().toISOString();
  const [patientMember, primaryEnrollment, assignments, currentTasks] = await Promise.all([
    db.query.member.findFirst({
      where: and(
        eq(member.profileId, record.run.profileId),
        eq(member.userId, userId),
        isNull(member.deletedAt)
      )
    }),
    db.query.patientClinicEnrollment.findFirst({
      where: and(
        eq(patientClinicEnrollment.organizationId, scope.organizationId),
        eq(patientClinicEnrollment.clinicId, scope.clinicId),
        eq(patientClinicEnrollment.profileId, record.run.profileId),
        eq(patientClinicEnrollment.primaryPractitionerUserId, userId),
        eq(patientClinicEnrollment.status, 'ACTIVE'),
        isNull(patientClinicEnrollment.deletedAt)
      )
    }),
    db
      .select()
      .from(practitionerAssignment)
      .where(
        and(
          eq(practitionerAssignment.organizationId, scope.organizationId),
          eq(practitionerAssignment.clinicId, scope.clinicId),
          eq(practitionerAssignment.userId, userId),
          eq(practitionerAssignment.status, 'ACTIVE'),
          record.run.locationId
            ? or(isNull(practitionerAssignment.locationId), eq(practitionerAssignment.locationId, record.run.locationId))
            : isNull(practitionerAssignment.locationId),
          or(
            isNull(practitionerAssignment.specialtyDefinitionId),
            record.specialtyDefinitionId
              ? eq(practitionerAssignment.specialtyDefinitionId, record.specialtyDefinitionId)
              : isNull(practitionerAssignment.specialtyDefinitionId)
          ),
          lte(practitionerAssignment.effectiveFrom, now),
          or(
            isNull(practitionerAssignment.effectiveUntil),
            gte(practitionerAssignment.effectiveUntil, now)
          ),
          isNull(practitionerAssignment.deletedAt)
        )
      ),
    db
      .select()
      .from(workflowTask)
      .where(
        and(
          eq(workflowTask.workflowRunId, record.run.id),
          or(eq(workflowTask.status, 'OPEN'), eq(workflowTask.status, 'ASSIGNED'), eq(workflowTask.status, 'IN_PROGRESS')),
          isNull(workflowTask.deletedAt)
        )
      )
  ]);

  if (!patientMember && !primaryEnrollment) {
    throw new WorkflowAuthorizationError('PATIENT_ACCESS_DENIED', 'The user has no authorized relationship with this patient.');
  }
  if (assignments.length === 0) {
    throw new WorkflowAuthorizationError(
      'PRACTITIONER_ASSIGNMENT_REQUIRED',
      'An active practitioner assignment for this specialty and location is required.'
    );
  }

  const allowedActions = [...new Set(assignments.flatMap((assignment) => [
    'workflow.read',
    ...permissionsForRole(record.moduleManifest, assignment.clinicRole)
  ]))];
  if (requiredCapability && !allowedActions.includes(requiredCapability)) {
    throw new WorkflowAuthorizationError('CAPABILITY_DENIED', `Capability ${requiredCapability} is required.`);
  }

  if (requireCurrentAssignment) {
    const assignedTask = currentTasks.find((task) => task.assignedUserId);
    if (assignedTask && assignedTask.assignedUserId !== userId) {
      throw new WorkflowAuthorizationError('CAPABILITY_DENIED', 'The current task is assigned to another practitioner.');
    }
    const roleRestrictedTask = currentTasks.find((task) => task.assignedRole);
    if (roleRestrictedTask && !assignments.some((assignment) => assignment.clinicRole === roleRestrictedTask.assignedRole)) {
      throw new WorkflowAuthorizationError('CAPABILITY_DENIED', 'The current task requires a different practitioner role.');
    }
  }

  return { ...record, isAdministrator, allowedActions };
};

export const validateWorkflowAssignee = async ({
  scope,
  workflow,
  assigneeUserId,
  requiredRole
}: {
  scope: TenantScope;
  workflow: { run: typeof workflowRun.$inferSelect; specialtyDefinitionId: string | null };
  assigneeUserId: string;
  requiredRole?: ClinicRole | null;
}) => {
  const now = new Date().toISOString();
  const [assignment, patientMember, primaryEnrollment] = await Promise.all([
    db.query.practitionerAssignment.findFirst({
      where: and(
        eq(practitionerAssignment.organizationId, scope.organizationId),
        eq(practitionerAssignment.clinicId, scope.clinicId),
        eq(practitionerAssignment.userId, assigneeUserId),
        eq(practitionerAssignment.status, 'ACTIVE'),
        requiredRole ? eq(practitionerAssignment.clinicRole, requiredRole) : undefined,
        workflow.run.locationId
          ? or(isNull(practitionerAssignment.locationId), eq(practitionerAssignment.locationId, workflow.run.locationId))
          : isNull(practitionerAssignment.locationId),
        or(
          isNull(practitionerAssignment.specialtyDefinitionId),
          workflow.specialtyDefinitionId
            ? eq(practitionerAssignment.specialtyDefinitionId, workflow.specialtyDefinitionId)
            : isNull(practitionerAssignment.specialtyDefinitionId)
        ),
        lte(practitionerAssignment.effectiveFrom, now),
        or(isNull(practitionerAssignment.effectiveUntil), gte(practitionerAssignment.effectiveUntil, now)),
        isNull(practitionerAssignment.deletedAt)
      )
    }),
    db.query.member.findFirst({
      where: and(
        eq(member.profileId, workflow.run.profileId),
        eq(member.userId, assigneeUserId),
        isNull(member.deletedAt)
      )
    }),
    db.query.patientClinicEnrollment.findFirst({
      where: and(
        eq(patientClinicEnrollment.organizationId, scope.organizationId),
        eq(patientClinicEnrollment.clinicId, scope.clinicId),
        eq(patientClinicEnrollment.profileId, workflow.run.profileId),
        eq(patientClinicEnrollment.primaryPractitionerUserId, assigneeUserId),
        eq(patientClinicEnrollment.status, 'ACTIVE'),
        isNull(patientClinicEnrollment.deletedAt)
      )
    })
  ]);
  if (!assignment || (!patientMember && !primaryEnrollment)) {
    throw new WorkflowAuthorizationError(
      'PRACTITIONER_ASSIGNMENT_REQUIRED',
      'The assignee must have an active matching clinic assignment and patient relationship.'
    );
  }
};

export const authorizeWorkflowStart = async ({
  scope,
  clinicContext,
  userId,
  profileId,
  enrollmentId,
  workflowDefinitionVersionId,
  locationId
}: {
  scope: TenantScope;
  clinicContext: AuthorizedClinicContext & { locationId: string | null };
  userId: string;
  profileId: string;
  enrollmentId: string;
  workflowDefinitionVersionId: string;
  locationId?: string;
}) => {
  const effectiveLocationId = clinicContext.locationId ?? locationId;
  if (effectiveLocationId && !clinicContext.locations.some((location) => location.id === effectiveLocationId)) {
    throw new WorkflowAuthorizationError('PRACTITIONER_ASSIGNMENT_REQUIRED', 'The workflow location is not assigned.');
  }

  const [enrollment, definition] = await Promise.all([
    db.query.patientClinicEnrollment.findFirst({
      where: and(
        eq(patientClinicEnrollment.id, enrollmentId),
        eq(patientClinicEnrollment.organizationId, scope.organizationId),
        eq(patientClinicEnrollment.clinicId, scope.clinicId),
        eq(patientClinicEnrollment.profileId, profileId),
        eq(patientClinicEnrollment.status, 'ACTIVE'),
        eq(patientClinicEnrollment.consentState, 'GRANTED'),
        isNull(patientClinicEnrollment.deletedAt)
      )
    }),
    db
      .select({
        workflowDefinitionId: workflowDefinition.id,
        specialtyDefinitionId: workflowDefinition.specialtyDefinitionId,
        moduleManifest: moduleDefinition.manifest
      })
      .from(workflowDefinitionVersion)
      .innerJoin(workflowDefinition, eq(workflowDefinition.id, workflowDefinitionVersion.workflowDefinitionId))
      .innerJoin(moduleDefinition, eq(moduleDefinition.id, workflowDefinition.moduleDefinitionId))
      .innerJoin(
        clinicModuleInstallation,
        and(
          eq(clinicModuleInstallation.moduleDefinitionId, moduleDefinition.id),
          eq(clinicModuleInstallation.organizationId, scope.organizationId),
          eq(clinicModuleInstallation.clinicId, scope.clinicId),
          eq(clinicModuleInstallation.status, 'ACTIVE'),
          isNull(clinicModuleInstallation.deletedAt)
        )
      )
      .innerJoin(
        clinicWorkflowConfiguration,
        and(
          eq(clinicWorkflowConfiguration.workflowDefinitionId, workflowDefinition.id),
          eq(clinicWorkflowConfiguration.activeVersionId, workflowDefinitionVersion.id),
          eq(clinicWorkflowConfiguration.organizationId, scope.organizationId),
          eq(clinicWorkflowConfiguration.clinicId, scope.clinicId),
          eq(clinicWorkflowConfiguration.enabled, true),
          isNull(clinicWorkflowConfiguration.deletedAt)
        )
      )
      .where(
        and(
          eq(workflowDefinitionVersion.id, workflowDefinitionVersionId),
          eq(workflowDefinitionVersion.status, 'PUBLISHED'),
          isNull(workflowDefinitionVersion.deletedAt)
        )
      )
      .limit(1)
  ]);
  if (!enrollment) {
    throw new WorkflowAuthorizationError('PATIENT_ACCESS_DENIED', 'An active patient enrollment with granted consent is required.');
  }
  if (!definition[0]) throw new WorkflowAuthorizationError('MODULE_DISABLED', 'The workflow is not active for this clinic.');
  const activeDefinition = definition[0];

  const isAdministrator = clinicContext.organizationRoles.some((role) => administrativeRoles.has(role));
  if (isAdministrator) return { locationId: effectiveLocationId, allowedActions: ['*'] };

  const [patientMember, assignments] = await Promise.all([
    db.query.member.findFirst({
      where: and(eq(member.profileId, profileId), eq(member.userId, userId), isNull(member.deletedAt))
    }),
    db
      .select()
      .from(practitionerAssignment)
      .where(
        and(
          eq(practitionerAssignment.organizationId, scope.organizationId),
          eq(practitionerAssignment.clinicId, scope.clinicId),
          eq(practitionerAssignment.userId, userId),
          eq(practitionerAssignment.status, 'ACTIVE'),
          effectiveLocationId
            ? or(isNull(practitionerAssignment.locationId), eq(practitionerAssignment.locationId, effectiveLocationId))
            : isNull(practitionerAssignment.locationId),
          or(
            isNull(practitionerAssignment.specialtyDefinitionId),
            activeDefinition.specialtyDefinitionId
              ? eq(practitionerAssignment.specialtyDefinitionId, activeDefinition.specialtyDefinitionId)
              : isNull(practitionerAssignment.specialtyDefinitionId)
          ),
          isNull(practitionerAssignment.deletedAt)
        )
      )
  ]);
  if (!patientMember && enrollment.primaryPractitionerUserId !== userId) {
    throw new WorkflowAuthorizationError('PATIENT_ACCESS_DENIED', 'The practitioner has no patient relationship.');
  }
  if (assignments.length === 0) {
    throw new WorkflowAuthorizationError('PRACTITIONER_ASSIGNMENT_REQUIRED', 'A matching practitioner assignment is required.');
  }
  const allowedActions = [...new Set(assignments.flatMap((assignment) => [
    'workflow.read',
    ...permissionsForRole(activeDefinition.moduleManifest, assignment.clinicRole)
  ]))];
  if (!allowedActions.includes('workflow.transition')) {
    throw new WorkflowAuthorizationError('CAPABILITY_DENIED', 'Capability workflow.transition is required.');
  }
  return { locationId: effectiveLocationId, allowedActions };
};
