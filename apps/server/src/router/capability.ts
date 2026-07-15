import { buildCapabilityManifest, type CapabilityInstallation } from '../lib/modules/capability-manifest';
import { filterFlexCareCatalog, type FlexCareCatalogEntry } from '../lib/modules/flexcare-catalog';
import { o } from '../lib/orpc';
import { requireTenantScope } from '../lib/tenant-scope';
import { clinicContextMiddleware } from '../middlewares/clinic-context-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  clinicLocation,
  clinicModuleInstallation,
  clinicWorkflowConfiguration,
  db,
  eq,
  gte,
  isNull,
  lte,
  moduleDefinition,
  or,
  practitionerAssignment,
  specialtyDefinition,
  workflowDefinition,
  workflowDefinitionVersion
} from '@repo/database';
import { z } from 'zod';

const manifest = o.use(clinicContextMiddleware).handler(async ({ context }) => {
  const scope = requireTenantScope(context.tenant);
  const isAdministrator = context.clinicContext.organizationRoles.some((role) =>
    ['OWNER', 'ADMIN', 'CLINIC_ADMIN'].includes(role)
  );
  const clinicRole = isAdministrator ? 'ADMIN' : context.clinicContext.practitionerRoles[0] ?? 'MEMBER';
  const installations = await db
    .select({
      moduleKey: clinicModuleInstallation.moduleKey,
      installedVersion: clinicModuleInstallation.installedVersion,
      status: clinicModuleInstallation.status,
      manifest: moduleDefinition.manifest
    })
    .from(clinicModuleInstallation)
    .innerJoin(moduleDefinition, eq(moduleDefinition.id, clinicModuleInstallation.moduleDefinitionId))
    .where(
      and(
        eq(clinicModuleInstallation.organizationId, scope.organizationId),
        eq(clinicModuleInstallation.clinicId, scope.clinicId),
        isNull(clinicModuleInstallation.deletedAt)
      )
    );

  return buildCapabilityManifest({
    scope,
    actorId: context.session!.user.id,
    clinicRole,
    installations: installations as CapabilityInstallation[]
  });
});

const permissionsForRole = (manifest: unknown, clinicRole: string): string[] => {
  if (!manifest || typeof manifest !== 'object') return ['workflow.read'];
  const permissions = (manifest as Record<string, unknown>).permissions;
  if (!permissions || typeof permissions !== 'object') return ['workflow.read'];
  const actions = (permissions as Record<string, unknown>)[clinicRole];
  return Array.isArray(actions) && actions.every((action) => typeof action === 'string')
    ? actions
    : ['workflow.read'];
};

const flexCareCatalog = o
  .use(clinicContextMiddleware)
  .input(z.object({ locationId: z.string().uuid().optional() }).optional())
  .handler(async ({ input, context }) => {
    const scope = requireTenantScope(context.tenant);
    const now = new Date().toISOString();
    const isAdministrator = context.clinicContext.organizationRoles.some((role) =>
      ['OWNER', 'ADMIN', 'CLINIC_ADMIN'].includes(role)
    );
    const effectiveClinicRole = isAdministrator ? 'ADMIN' : context.clinicContext.practitionerRoles[0] ?? 'MEMBER';

    const [rows, assignments, locations] = await Promise.all([
      db
        .select({
          moduleKey: clinicModuleInstallation.moduleKey,
          moduleVersion: clinicModuleInstallation.installedVersion,
          installationConfiguration: clinicModuleInstallation.configuration,
          moduleManifest: moduleDefinition.manifest,
          workflowDefinitionId: workflowDefinition.id,
          workflowDefinitionVersionId: workflowDefinitionVersion.id,
          workflowKey: workflowDefinition.key,
          workflowVersion: workflowDefinitionVersion.version,
          title: workflowDefinitionVersion.title,
          description: workflowDefinitionVersion.description,
          initialStepKey: workflowDefinitionVersion.initialStepKey,
          compiledDefinition: workflowDefinitionVersion.compiledDefinition,
          specialtyId: specialtyDefinition.id,
          specialtyKey: specialtyDefinition.key,
          specialtyDisplayName: specialtyDefinition.displayName
        })
        .from(clinicModuleInstallation)
        .innerJoin(moduleDefinition, eq(moduleDefinition.id, clinicModuleInstallation.moduleDefinitionId))
        .innerJoin(workflowDefinition, eq(workflowDefinition.moduleDefinitionId, moduleDefinition.id))
        .innerJoin(
          clinicWorkflowConfiguration,
          and(
            eq(clinicWorkflowConfiguration.workflowDefinitionId, workflowDefinition.id),
            eq(clinicWorkflowConfiguration.organizationId, scope.organizationId),
            eq(clinicWorkflowConfiguration.clinicId, scope.clinicId),
            eq(clinicWorkflowConfiguration.enabled, true)
          )
        )
        .innerJoin(
          workflowDefinitionVersion,
          and(
            eq(workflowDefinitionVersion.id, clinicWorkflowConfiguration.activeVersionId),
            eq(workflowDefinitionVersion.status, 'PUBLISHED')
          )
        )
        .innerJoin(specialtyDefinition, eq(specialtyDefinition.id, workflowDefinition.specialtyDefinitionId))
        .where(
          and(
            eq(clinicModuleInstallation.organizationId, scope.organizationId),
            eq(clinicModuleInstallation.clinicId, scope.clinicId),
            eq(clinicModuleInstallation.status, 'ACTIVE'),
            eq(moduleDefinition.status, 'PUBLISHED'),
            eq(workflowDefinition.status, 'PUBLISHED'),
            eq(specialtyDefinition.status, 'ACTIVE'),
            isNull(clinicModuleInstallation.deletedAt),
            isNull(moduleDefinition.deletedAt),
            isNull(workflowDefinition.deletedAt)
          )
        ),
      db
        .select({
          locationId: practitionerAssignment.locationId,
          specialtyDefinitionId: practitionerAssignment.specialtyDefinitionId
        })
        .from(practitionerAssignment)
        .where(
          and(
            eq(practitionerAssignment.organizationId, scope.organizationId),
            eq(practitionerAssignment.clinicId, scope.clinicId),
            eq(practitionerAssignment.userId, context.session!.user.id),
            eq(practitionerAssignment.status, 'ACTIVE'),
            lte(practitionerAssignment.effectiveFrom, now),
            or(isNull(practitionerAssignment.effectiveUntil), gte(practitionerAssignment.effectiveUntil, now)),
            isNull(practitionerAssignment.deletedAt)
          )
        ),
      db
        .select({ id: clinicLocation.id, name: clinicLocation.name })
        .from(clinicLocation)
        .where(
          and(
            eq(clinicLocation.organizationId, scope.organizationId),
            eq(clinicLocation.clinicId, scope.clinicId),
            eq(clinicLocation.status, 'ACTIVE'),
            isNull(clinicLocation.deletedAt)
          )
        )
    ]);

    if (input?.locationId && !locations.some((location) => location.id === input.locationId)) {
      throw new ORPCError('FORBIDDEN', { message: 'The selected location is outside the active clinic.' });
    }

    const locationIds = locations.map((location) => location.id);
    const entries: FlexCareCatalogEntry[] = rows.map((row) => {
      const compiled = row.compiledDefinition as { steps?: unknown[] } | null;
      const configuration = row.installationConfiguration as { locationIds?: unknown } | null;
      const configuredLocationIds = Array.isArray(configuration?.locationIds)
        ? configuration.locationIds.filter(
            (locationId): locationId is string =>
              typeof locationId === 'string' && locationIds.includes(locationId)
          )
        : locationIds;
      return {
        moduleKey: row.moduleKey,
        moduleVersion: row.moduleVersion,
        workflowDefinitionId: row.workflowDefinitionId,
        workflowDefinitionVersionId: row.workflowDefinitionVersionId,
        workflowKey: row.workflowKey,
        workflowVersion: row.workflowVersion,
        title: row.title,
        description: row.description,
        initialStepKey: row.initialStepKey,
        stepCount: Array.isArray(compiled?.steps) ? compiled.steps.length : 0,
        specialty: {
          id: row.specialtyId,
          key: row.specialtyKey,
          displayName: row.specialtyDisplayName
        },
        allowedActions: isAdministrator
          ? ['*']
          : [...new Set(context.clinicContext.practitionerRoles.flatMap((role) => [
              'workflow.read',
              ...permissionsForRole(row.moduleManifest, role)
            ]))],
        availableLocationIds: configuredLocationIds
      };
    });

    return {
      organizationId: scope.organizationId,
      clinicId: scope.clinicId,
      locations,
      workflows: filterFlexCareCatalog({
        clinicRole: effectiveClinicRole,
        locationId: input?.locationId,
        assignments,
        entries
      })
    };
  });

export const capabilityRouter = { manifest, flexCareCatalog };
