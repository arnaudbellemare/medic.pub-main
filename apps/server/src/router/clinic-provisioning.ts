import { installSpecialtyPackIntoClinic, provisionClinic } from '../lib/modules/clinic-provisioning';
import { referenceSpecialtyPacks, validateSpecialtyPack } from '../lib/modules/pack-contract';
import { o } from '../lib/orpc';
import { requireTenantScope } from '../lib/tenant-scope';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { clinicContextMiddleware } from '../middlewares/clinic-context-middleware';
import { ORPCError } from '@orpc/server';
import {
  and, clinicBlueprint, clinicLocation, clinicModuleInstallation, clinicWorkflowConfiguration, db, desc, eq,
  history, inArray, isNull, moduleDefinition, organizationMember, practitionerAssignment, specialtyDefinition, user,
  workflowDefinition, workflowDefinitionVersion, workflowRun
} from '@repo/database';
import { z } from 'zod';

const ensureAdmin = (role: string) => {
  if (role !== 'ADMIN') throw new ORPCError('FORBIDDEN', { message: 'Clinic administrator access is required.' });
};

const ensureContextAdmin = (context: any) => {
  const organizationAdmin = context.clinicContext.organizationRoles.some((role: string) => ['OWNER', 'ADMIN', 'CLINIC_ADMIN'].includes(role));
  if (!organizationAdmin && !context.clinicContext.practitionerRoles.includes('ADMIN')) {
    throw new ORPCError('FORBIDDEN', { message: 'Clinic administrator access is required.' });
  }
};

const getCatalog = o.use(profileMiddleware).handler(({ context }) => {
  ensureAdmin(context.member.clinicRole);
  return referenceSpecialtyPacks.map(pack => ({ key: pack.key, version: pack.version,
    displayName: pack.displayName, description: pack.description, appointmentTypes: pack.appointmentTypes,
    workflowCount: pack.workflows.length, metrics: pack.dashboardMetrics }));
});

const provision = o.use(profileMiddleware).input(z.object({
  name: z.string().min(2).max(160), slug: z.string().regex(/^[a-z][a-z0-9-]*$/),
  timezone: z.string().min(1).max(80),
  locations: z.array(z.object({ name: z.string().min(1).max(160), slug: z.string().regex(/^[a-z][a-z0-9-]*$/),
    address: z.string().max(500).optional() })).min(1).max(20),
  packKeys: z.array(z.string()).min(1).max(10), operatingHours: z.record(z.string(), z.unknown()).optional(),
  saveBlueprint: z.boolean().optional(),
  readiness: z.object({ privacyReviewed: z.literal(true), staffReady: z.literal(true), recoveryReady: z.literal(true) })
})).handler(async ({ input, context }) => {
  ensureAdmin(context.member.clinicRole);
  const scope = requireTenantScope(context.tenant);
  try {
    return await provisionClinic({ ...input, organizationId: scope.organizationId, actorUserId: context.session!.user.id });
  } catch (error) {
    throw new ORPCError('BAD_REQUEST', { message: error instanceof Error ? error.message : 'Clinic provisioning failed.' });
  }
});

const listBlueprints = o.use(profileMiddleware).handler(async ({ context }) => {
  ensureAdmin(context.member.clinicRole);
  const scope = requireTenantScope(context.tenant);
  return db.select().from(clinicBlueprint).where(eq(clinicBlueprint.organizationId, scope.organizationId));
});

const setModuleStatus = o.use(profileMiddleware).input(z.object({
  installationId: z.string().uuid(), status: z.enum(['ACTIVE', 'DISABLED'])
})).handler(async ({ input, context }) => {
  ensureAdmin(context.member.clinicRole);
  const scope = requireTenantScope(context.tenant);
  if (input.status === 'DISABLED') await assertNoActiveModuleRuns(scope, input.installationId);
  const [updated] = await db.update(clinicModuleInstallation).set({
    status: input.status, activatedAt: input.status === 'ACTIVE' ? new Date().toISOString() : null,
    activatedBy: input.status === 'ACTIVE' ? context.session!.user.id : null, updatedAt: new Date().toISOString()
  }).where(and(eq(clinicModuleInstallation.id, input.installationId),
    eq(clinicModuleInstallation.organizationId, scope.organizationId),
    eq(clinicModuleInstallation.clinicId, scope.clinicId))).returning();
  if (!updated) throw new ORPCError('NOT_FOUND', { message: 'Module installation not found.' });
  return updated;
});

const getSettings = o.use(clinicContextMiddleware).handler(async ({ context }) => {
  ensureContextAdmin(context);
  const scope = requireTenantScope(context.tenant);
  const [modules, workflowRows, locations, assignments, candidates, audit] = await Promise.all([
    db.select({ installation: clinicModuleInstallation, definition: moduleDefinition })
      .from(clinicModuleInstallation)
      .innerJoin(moduleDefinition, eq(moduleDefinition.id, clinicModuleInstallation.moduleDefinitionId))
      .where(and(eq(clinicModuleInstallation.organizationId, scope.organizationId), eq(clinicModuleInstallation.clinicId, scope.clinicId), isNull(clinicModuleInstallation.deletedAt))),
    db.select({ configuration: clinicWorkflowConfiguration, definition: workflowDefinition, activeVersion: workflowDefinitionVersion, specialty: specialtyDefinition })
      .from(clinicWorkflowConfiguration)
      .innerJoin(workflowDefinition, eq(workflowDefinition.id, clinicWorkflowConfiguration.workflowDefinitionId))
      .innerJoin(workflowDefinitionVersion, eq(workflowDefinitionVersion.id, clinicWorkflowConfiguration.activeVersionId))
      .leftJoin(specialtyDefinition, eq(specialtyDefinition.id, workflowDefinition.specialtyDefinitionId))
      .where(and(eq(clinicWorkflowConfiguration.organizationId, scope.organizationId), eq(clinicWorkflowConfiguration.clinicId, scope.clinicId), isNull(clinicWorkflowConfiguration.deletedAt))),
    db.select().from(clinicLocation).where(and(eq(clinicLocation.organizationId, scope.organizationId), eq(clinicLocation.clinicId, scope.clinicId), isNull(clinicLocation.deletedAt))),
    db.select({ assignment: practitionerAssignment, practitionerName: user.name, practitionerEmail: user.email, specialtyName: specialtyDefinition.displayName, locationName: clinicLocation.name })
      .from(practitionerAssignment)
      .innerJoin(user, eq(user.id, practitionerAssignment.userId))
      .leftJoin(specialtyDefinition, eq(specialtyDefinition.id, practitionerAssignment.specialtyDefinitionId))
      .leftJoin(clinicLocation, eq(clinicLocation.id, practitionerAssignment.locationId))
      .where(and(eq(practitionerAssignment.organizationId, scope.organizationId), eq(practitionerAssignment.clinicId, scope.clinicId), isNull(practitionerAssignment.deletedAt))),
    db.select({ userId: user.id, name: user.name, email: user.email })
      .from(organizationMember).innerJoin(user, eq(user.id, organizationMember.userId))
      .where(and(eq(organizationMember.organizationId, scope.organizationId), isNull(organizationMember.deletedAt))),
    db.select().from(history).where(and(eq(history.organizationId, scope.organizationId), eq(history.clinicId, scope.clinicId))).orderBy(desc(history.timestamp)).limit(50)
  ]);
  const definitionIds = workflowRows.map(row => row.definition.id);
  const versions = definitionIds.length ? await db.select().from(workflowDefinitionVersion)
    .where(and(inArray(workflowDefinitionVersion.workflowDefinitionId, definitionIds), isNull(workflowDefinitionVersion.deletedAt))) : [];
  return {
    modules,
    workflows: workflowRows.map(row => ({ ...row, versions: versions.filter(version => version.workflowDefinitionId === row.definition.id) })),
    locations,
    assignments,
    candidates: [...new Map(candidates.map(candidate => [candidate.userId, candidate])).values()],
    audit
  };
});

const updateInstalledModule = o.use(clinicContextMiddleware).input(z.object({
  installationId: z.string().uuid(),
  status: z.enum(['ACTIVE', 'DISABLED']),
  configuration: z.record(z.string(), z.unknown()).optional()
})).handler(async ({ input, context }) => {
  ensureContextAdmin(context);
  const scope = requireTenantScope(context.tenant);
  const now = new Date().toISOString();
  if (input.status === 'DISABLED') await assertNoActiveModuleRuns(scope, input.installationId);
  const [updated] = await db.update(clinicModuleInstallation).set({
    status: input.status,
    configuration: input.configuration,
    activatedAt: input.status === 'ACTIVE' ? now : null,
    activatedBy: input.status === 'ACTIVE' ? context.session!.user.id : null,
    updatedAt: now
  }).where(and(eq(clinicModuleInstallation.id, input.installationId), eq(clinicModuleInstallation.organizationId, scope.organizationId), eq(clinicModuleInstallation.clinicId, scope.clinicId), isNull(clinicModuleInstallation.deletedAt))).returning();
  if (!updated) throw new ORPCError('NOT_FOUND', { message: 'Module installation not found.' });
  await recordSettingsAudit(context, scope, updated.id, `Module ${updated.moduleKey} changed to ${updated.status}.`);
  return updated;
});

const updateWorkflowConfiguration = o.use(clinicContextMiddleware).input(z.object({
  configurationId: z.string().uuid(),
  activeVersionId: z.string().uuid(),
  enabled: z.boolean(),
  roleMappings: z.record(z.string(), z.unknown()),
  slaOverrides: z.record(z.string(), z.unknown()),
  presentationOverrides: z.record(z.string(), z.unknown())
})).handler(async ({ input, context }) => {
  ensureContextAdmin(context);
  const scope = requireTenantScope(context.tenant);
  const [validVersion] = await db.select({ id: workflowDefinitionVersion.id }).from(workflowDefinitionVersion)
    .innerJoin(clinicWorkflowConfiguration, eq(clinicWorkflowConfiguration.workflowDefinitionId, workflowDefinitionVersion.workflowDefinitionId))
    .where(and(eq(clinicWorkflowConfiguration.id, input.configurationId), eq(clinicWorkflowConfiguration.organizationId, scope.organizationId), eq(clinicWorkflowConfiguration.clinicId, scope.clinicId), eq(workflowDefinitionVersion.id, input.activeVersionId), eq(workflowDefinitionVersion.status, 'PUBLISHED'))).limit(1);
  if (!validVersion) throw new ORPCError('BAD_REQUEST', { message: 'Select a published version belonging to this clinic workflow.' });
  const [updated] = await db.update(clinicWorkflowConfiguration).set({ ...input, updatedAt: new Date().toISOString() })
    .where(and(eq(clinicWorkflowConfiguration.id, input.configurationId), eq(clinicWorkflowConfiguration.organizationId, scope.organizationId), eq(clinicWorkflowConfiguration.clinicId, scope.clinicId), isNull(clinicWorkflowConfiguration.deletedAt))).returning();
  if (!updated) throw new ORPCError('NOT_FOUND', { message: 'Workflow configuration not found.' });
  await recordSettingsAudit(context, scope, updated.id, `Workflow configuration ${updated.id} updated.`);
  return updated;
});

const createLocation = o.use(clinicContextMiddleware).input(z.object({
  name: z.string().min(1).max(160), slug: z.string().regex(/^[a-z][a-z0-9-]*$/), address: z.string().max(500).optional(), timezone: z.string().min(1).max(80)
})).handler(async ({ input, context }) => {
  ensureContextAdmin(context);
  const scope = requireTenantScope(context.tenant);
  const [created] = await db.insert(clinicLocation).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId }).returning();
  await recordSettingsAudit(context, scope, created!.id, `Clinic location ${created!.name} created.`);
  return created!;
});

const createPractitionerAssignment = o.use(clinicContextMiddleware).input(z.object({
  userId: z.string().min(1).max(128), locationId: z.string().uuid().nullable(), specialtyDefinitionId: z.string().uuid().nullable(),
  clinicRole: z.enum(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN']),
  effectiveUntil: z.string().datetime().nullable().optional()
})).handler(async ({ input, context }) => {
  ensureContextAdmin(context);
  const scope = requireTenantScope(context.tenant);
  if (input.locationId && !context.clinicContext.locations.some((location: any) => location.id === input.locationId)) throw new ORPCError('FORBIDDEN', { message: 'Location is outside this clinic.' });
  const [created] = await db.insert(practitionerAssignment).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId, status: 'ACTIVE' }).returning();
  await recordSettingsAudit(context, scope, created!.id, `Practitioner assignment created for ${created!.userId}.`);
  return created!;
});

const setPractitionerAssignmentStatus = o.use(clinicContextMiddleware).input(z.object({
  assignmentId: z.string().uuid(), status: z.enum(['ACTIVE', 'INACTIVE'])
})).handler(async ({ input, context }) => {
  ensureContextAdmin(context);
  const scope = requireTenantScope(context.tenant);
  const [updated] = await db.update(practitionerAssignment).set({ status: input.status, updatedAt: new Date().toISOString() })
    .where(and(eq(practitionerAssignment.id, input.assignmentId), eq(practitionerAssignment.organizationId, scope.organizationId), eq(practitionerAssignment.clinicId, scope.clinicId), isNull(practitionerAssignment.deletedAt))).returning();
  if (!updated) throw new ORPCError('NOT_FOUND', { message: 'Practitioner assignment not found.' });
  await recordSettingsAudit(context, scope, updated.id, `Practitioner assignment changed to ${updated.status}.`);
  return updated;
});

const previewSpecialtyPack = o.use(clinicContextMiddleware).input(z.object({ pack: z.unknown() }))
  .handler(({ input, context }) => {
    ensureContextAdmin(context);
    try {
      const pack = validateSpecialtyPack(input.pack);
      return { key: pack.key, version: pack.version, displayName: pack.displayName, specialty: pack.specialty,
        workflowCount: pack.workflows.length, formCount: pack.forms.length, permissions: pack.permissions,
        workflows: pack.workflows.map(workflow => ({ key: workflow.key, title: workflow.title, steps: workflow.steps.length })) };
    } catch (error) {
      throw new ORPCError('BAD_REQUEST', { message: error instanceof Error ? error.message : 'Invalid specialty pack.' });
    }
  });

const installSpecialtyPack = o.use(clinicContextMiddleware).input(z.object({ pack: z.unknown() }))
  .handler(async ({ input, context }) => {
    ensureContextAdmin(context);
    const scope = requireTenantScope(context.tenant);
    try {
      const installation = await installSpecialtyPackIntoClinic({ organizationId: scope.organizationId, clinicId: scope.clinicId, actorUserId: context.session!.user.id, pack: input.pack });
      await recordSettingsAudit(context, scope, installation.id, `Specialty pack ${installation.moduleKey}@${installation.installedVersion} installed.`);
      return installation;
    } catch (error) {
      throw new ORPCError('BAD_REQUEST', { message: error instanceof Error ? error.message : 'Specialty pack installation failed.' });
    }
  });

const recordSettingsAudit = async (context: any, scope: { organizationId: string; clinicId: string }, resourceId: string, description: string) => {
  await db.insert(history).values({ userId: context.session.user.id, sessionId: context.session.session.id, organizationId: scope.organizationId, clinicId: scope.clinicId, action: 'UPDATE', resourceType: 'OTHER', resourceId, accessSource: 'ADMIN_PANEL', description });
};

const assertNoActiveModuleRuns = async (scope: { organizationId: string; clinicId: string }, installationId: string) => {
  const [active] = await db.select({ id: workflowRun.id }).from(workflowRun)
    .innerJoin(workflowDefinition, eq(workflowDefinition.id, workflowRun.workflowDefinitionId))
    .innerJoin(moduleDefinition, eq(moduleDefinition.id, workflowDefinition.moduleDefinitionId))
    .innerJoin(clinicModuleInstallation, and(eq(clinicModuleInstallation.id, installationId), eq(clinicModuleInstallation.moduleKey, moduleDefinition.key)))
    .where(and(eq(workflowRun.organizationId, scope.organizationId), eq(workflowRun.clinicId, scope.clinicId), inArray(workflowRun.status, ['READY', 'ACTIVE', 'WAITING', 'BLOCKED']), isNull(workflowRun.deletedAt))).limit(1);
  if (active) throw new ORPCError('CONFLICT', { message: 'Resolve or migrate active workflows before disabling this module.' });
};

export const clinicProvisioningRouter = {
  getCatalog, provision, listBlueprints, setModuleStatus, getSettings, updateInstalledModule,
  updateWorkflowConfiguration, createLocation, createPractitionerAssignment, setPractitionerAssignmentStatus,
  previewSpecialtyPack, installSpecialtyPack
};
