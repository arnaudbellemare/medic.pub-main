import { o } from '../lib/orpc';
import { requireTenantScope } from '../lib/tenant-scope';
import { clinicContextMiddleware } from '../middlewares/clinic-context-middleware';
import { ORPCError } from '@orpc/server';
import {
  and, db, departmentAssignment, departmentMetric, departmentModule, departmentWorkItem, eq,
  hospitalDepartment, hospitalFacility, hospitalResource, hospitalUnit, history, isNull
} from '@repo/database';
import { z } from 'zod';

const administratorRoles = new Set(['OWNER', 'ADMIN', 'CLINIC_ADMIN']);
const isAdministrator = (context: any) => context.clinicContext.organizationRoles.some((role: string) => administratorRoles.has(role)) || context.clinicContext.practitionerRoles.includes('ADMIN');

const getAuthorizedModule = async (context: any, key: string, write = false) => {
  const scope = requireTenantScope(context.tenant);
  const [record] = await db.select({ module: departmentModule, department: hospitalDepartment, facility: hospitalFacility })
    .from(departmentModule).innerJoin(hospitalDepartment, eq(hospitalDepartment.id, departmentModule.departmentId))
    .innerJoin(hospitalFacility, eq(hospitalFacility.id, hospitalDepartment.facilityId))
    .where(and(eq(departmentModule.organizationId, scope.organizationId), eq(departmentModule.clinicId, scope.clinicId), eq(departmentModule.key, key), eq(departmentModule.status, 'ACTIVE'), isNull(departmentModule.deletedAt))).limit(1);
  if (!record) throw new ORPCError('NOT_FOUND', { message: 'This department module is not installed in the active hospital.' });
  if (!isAdministrator(context)) {
    const [assignment] = await db.select({ id: departmentAssignment.id }).from(departmentAssignment).where(and(
      eq(departmentAssignment.organizationId, scope.organizationId), eq(departmentAssignment.clinicId, scope.clinicId),
      eq(departmentAssignment.departmentId, record.department.id), eq(departmentAssignment.userId, context.session.user.id),
      eq(departmentAssignment.status, 'ACTIVE'), isNull(departmentAssignment.deletedAt)
    )).limit(1);
    if (!assignment) throw new ORPCError('FORBIDDEN', { message: 'An active department assignment is required.' });
  }
  if (write && record.module.status !== 'ACTIVE') throw new ORPCError('FORBIDDEN', { message: 'The department module is not active.' });
  return { scope, ...record };
};

const getModule = o.use(clinicContextMiddleware).input(z.object({ key: z.string().min(1).max(96) }))
  .handler(async ({ input, context }) => {
    const record = await getAuthorizedModule(context, input.key);
    const [metrics, workItems, units] = await Promise.all([
      db.select().from(departmentMetric).where(and(eq(departmentMetric.departmentModuleId, record.module.id), eq(departmentMetric.organizationId, record.scope.organizationId), eq(departmentMetric.clinicId, record.scope.clinicId), isNull(departmentMetric.deletedAt))),
      db.select().from(departmentWorkItem).where(and(eq(departmentWorkItem.departmentModuleId, record.module.id), eq(departmentWorkItem.organizationId, record.scope.organizationId), eq(departmentWorkItem.clinicId, record.scope.clinicId), isNull(departmentWorkItem.deletedAt))),
      db.select().from(hospitalUnit).where(and(eq(hospitalUnit.departmentId, record.department.id), isNull(hospitalUnit.deletedAt)))
    ]);
    return { module: record.module, department: record.department, facility: record.facility, units, metrics, workItems };
  });

const transitionWorkItem = o.use(clinicContextMiddleware).input(z.object({
  moduleKey: z.string().min(1).max(96), workItemId: z.string().uuid(), expectedLockVersion: z.number().int().positive(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED']), reason: z.string().max(2000).optional()
})).handler(async ({ input, context }) => {
  const record = await getAuthorizedModule(context, input.moduleKey, true);
  const now = new Date().toISOString();
  const [updated] = await db.update(departmentWorkItem).set({
    status: input.status, lockVersion: input.expectedLockVersion + 1,
    completedAt: input.status === 'COMPLETED' ? now : null, updatedAt: now,
    metadata: input.reason ? { transitionReason: input.reason } : undefined
  }).where(and(eq(departmentWorkItem.id, input.workItemId), eq(departmentWorkItem.departmentModuleId, record.module.id),
    eq(departmentWorkItem.organizationId, record.scope.organizationId), eq(departmentWorkItem.clinicId, record.scope.clinicId),
    eq(departmentWorkItem.lockVersion, input.expectedLockVersion), isNull(departmentWorkItem.deletedAt))).returning();
  if (!updated) throw new ORPCError('CONFLICT', { message: 'The work item changed; reload it before applying the transition.' });
  await db.insert(history).values({ userId: context.session!.user.id, sessionId: context.session!.session.id, organizationId: record.scope.organizationId, clinicId: record.scope.clinicId, profileId: updated.profileId, action: 'UPDATE', resourceType: 'OTHER', resourceId: updated.id, accessSource: 'WEB_APP', description: `Department work item changed to ${updated.status}.`, changes: { status: updated.status, reason: input.reason } });
  return updated;
});

const createWorkItem = o.use(clinicContextMiddleware).input(z.object({
  moduleKey: z.string().min(1).max(96), unitId: z.string().uuid().nullable().optional(), resourceId: z.string().uuid().nullable().optional(), profileId: z.string().uuid().nullable().optional(),
  lane: z.string().min(1).max(96), title: z.string().min(1).max(200), detail: z.string().max(2000), owner: z.string().max(160),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']), nextAction: z.string().max(2000), evidence: z.string().max(2000), dueAt: z.string().datetime().nullable().optional()
})).handler(async ({ input, context }) => {
  const record = await getAuthorizedModule(context, input.moduleKey, true);
  const [created] = await db.insert(departmentWorkItem).values({
    ...input, organizationId: record.scope.organizationId, clinicId: record.scope.clinicId,
    departmentModuleId: record.module.id, departmentId: record.department.id, createdBy: context.session!.user.id
  }).returning();
  return created!;
});

const upsertMetric = o.use(clinicContextMiddleware).input(z.object({
  moduleKey: z.string().min(1).max(96), key: z.string().min(1).max(96), label: z.string().min(1).max(160), value: z.string().max(80), detail: z.string().max(500), tone: z.enum(['red', 'amber', 'green', 'blue', 'teal', 'gray'])
})).handler(async ({ input, context }) => {
  requireAdmin(context);
  const { moduleKey, ...metric } = input;
  const record = await getAuthorizedModule(context, moduleKey, true);
  const [stored] = await db.insert(departmentMetric).values({ ...metric, organizationId: record.scope.organizationId, clinicId: record.scope.clinicId, departmentModuleId: record.module.id })
    .onConflictDoUpdate({ target: [departmentMetric.departmentModuleId, departmentMetric.key], set: { ...metric, measuredAt: new Date().toISOString(), updatedAt: new Date().toISOString() } }).returning();
  return stored!;
});

const requireAdmin = (context: any) => { if (!isAdministrator(context)) throw new ORPCError('FORBIDDEN', { message: 'Hospital administrator access is required.' }); };
const createFacility = o.use(clinicContextMiddleware).input(z.object({ name: z.string().min(1).max(160), slug: z.string().regex(/^[a-z][a-z0-9-]*$/), facilityType: z.string().max(80), timezone: z.string().max(80), address: z.string().max(500).optional() })).handler(async ({ input, context }) => { requireAdmin(context); const scope = requireTenantScope(context.tenant); const [created] = await db.insert(hospitalFacility).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId }).returning(); return created!; });
const createDepartment = o.use(clinicContextMiddleware).input(z.object({ facilityId: z.string().uuid(), parentDepartmentId: z.string().uuid().nullable().optional(), name: z.string().min(1).max(160), slug: z.string().regex(/^[a-z][a-z0-9-]*$/), kind: z.string().max(80), costCentreCode: z.string().max(80).optional() })).handler(async ({ input, context }) => { requireAdmin(context); const scope = requireTenantScope(context.tenant); await assertScoped(hospitalFacility, input.facilityId, scope); const [created] = await db.insert(hospitalDepartment).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId }).returning(); return created!; });
const createUnit = o.use(clinicContextMiddleware).input(z.object({ departmentId: z.string().uuid(), name: z.string().min(1).max(160), slug: z.string().regex(/^[a-z][a-z0-9-]*$/), unitType: z.string().max(80), capacity: z.number().int().nonnegative().optional() })).handler(async ({ input, context }) => { requireAdmin(context); const scope = requireTenantScope(context.tenant); await assertScoped(hospitalDepartment, input.departmentId, scope); const [created] = await db.insert(hospitalUnit).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId }).returning(); return created!; });
const createResource = o.use(clinicContextMiddleware).input(z.object({ unitId: z.string().uuid(), parentResourceId: z.string().uuid().nullable().optional(), name: z.string().min(1).max(160), code: z.string().min(1).max(80), type: z.enum(['ROOM', 'BED', 'EQUIPMENT', 'SERVICE_POINT', 'OTHER']) })).handler(async ({ input, context }) => { requireAdmin(context); const scope = requireTenantScope(context.tenant); await assertScoped(hospitalUnit, input.unitId, scope); const [created] = await db.insert(hospitalResource).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId }).returning(); return created!; });
const createDepartmentAssignment = o.use(clinicContextMiddleware).input(z.object({ departmentId: z.string().uuid(), unitId: z.string().uuid().nullable().optional(), userId: z.string().min(1).max(128), role: z.string().min(1).max(80), effectiveUntil: z.string().datetime().nullable().optional() })).handler(async ({ input, context }) => { requireAdmin(context); const scope = requireTenantScope(context.tenant); await assertScoped(hospitalDepartment, input.departmentId, scope); if (input.unitId) { const [unit] = await db.select({ id: hospitalUnit.id }).from(hospitalUnit).where(and(eq(hospitalUnit.id, input.unitId), eq(hospitalUnit.departmentId, input.departmentId), eq(hospitalUnit.organizationId, scope.organizationId), eq(hospitalUnit.clinicId, scope.clinicId), isNull(hospitalUnit.deletedAt))).limit(1); if (!unit) throw new ORPCError('NOT_FOUND', { message: 'Unit is outside the selected department.' }); } const [created] = await db.insert(departmentAssignment).values({ ...input, organizationId: scope.organizationId, clinicId: scope.clinicId }).returning(); return created!; });

const createModule = o.use(clinicContextMiddleware).input(z.object({
  departmentId: z.string().uuid(), key: z.string().regex(/^[a-z][a-z0-9-]*$/), version: z.string().regex(/^\d+\.\d+\.\d+$/), title: z.string().min(1).max(200), description: z.string().max(2000),
  configuration: z.record(z.string(), z.unknown()).default({}),
  metrics: z.array(z.object({ key: z.string().min(1).max(96), label: z.string().min(1).max(160), value: z.string().max(80), detail: z.string().max(500), tone: z.string().max(20) })).max(30),
  workItems: z.array(z.object({ lane: z.string().min(1).max(96), title: z.string().min(1).max(200), detail: z.string().max(2000), owner: z.string().max(160), priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']), nextAction: z.string().max(2000), evidence: z.string().max(2000) })).max(200)
})).handler(async ({ input, context }) => {
  requireAdmin(context); const scope = requireTenantScope(context.tenant); await assertScoped(hospitalDepartment, input.departmentId, scope);
  return db.transaction(async tx => { const [module] = await tx.insert(departmentModule).values({ organizationId: scope.organizationId, clinicId: scope.clinicId, departmentId: input.departmentId, key: input.key, version: input.version, title: input.title, description: input.description, configuration: input.configuration }).returning();
    if (input.metrics.length) await tx.insert(departmentMetric).values(input.metrics.map(metric => ({ ...metric, departmentModuleId: module!.id, organizationId: scope.organizationId, clinicId: scope.clinicId })));
    if (input.workItems.length) await tx.insert(departmentWorkItem).values(input.workItems.map(item => ({ ...item, departmentModuleId: module!.id, departmentId: input.departmentId, organizationId: scope.organizationId, clinicId: scope.clinicId, createdBy: context.session!.user.id })));
    return module!; });
});

const listHierarchy = o.use(clinicContextMiddleware).handler(async ({ context }) => {
  requireAdmin(context); const scope = requireTenantScope(context.tenant);
  const [facilities, departments, units, resources, modules] = await Promise.all([
    db.select().from(hospitalFacility).where(and(eq(hospitalFacility.organizationId, scope.organizationId), eq(hospitalFacility.clinicId, scope.clinicId), isNull(hospitalFacility.deletedAt))),
    db.select().from(hospitalDepartment).where(and(eq(hospitalDepartment.organizationId, scope.organizationId), eq(hospitalDepartment.clinicId, scope.clinicId), isNull(hospitalDepartment.deletedAt))),
    db.select().from(hospitalUnit).where(and(eq(hospitalUnit.organizationId, scope.organizationId), eq(hospitalUnit.clinicId, scope.clinicId), isNull(hospitalUnit.deletedAt))),
    db.select().from(hospitalResource).where(and(eq(hospitalResource.organizationId, scope.organizationId), eq(hospitalResource.clinicId, scope.clinicId), isNull(hospitalResource.deletedAt))),
    db.select().from(departmentModule).where(and(eq(departmentModule.organizationId, scope.organizationId), eq(departmentModule.clinicId, scope.clinicId), isNull(departmentModule.deletedAt)))
  ]);
  return { facilities, departments, units, resources, modules };
});

const assertScoped = async (table: any, id: string, scope: { organizationId: string; clinicId: string }) => { const [record] = await db.select({ id: table.id }).from(table).where(and(eq(table.id, id), eq(table.organizationId, scope.organizationId), eq(table.clinicId, scope.clinicId), isNull(table.deletedAt))).limit(1); if (!record) throw new ORPCError('NOT_FOUND', { message: 'Parent hospital entity not found in the active clinic.' }); };

export const departmentModulesRouter = { getModule, transitionWorkItem, createWorkItem, upsertMetric, listHierarchy, createFacility, createDepartment, createUnit, createResource, createDepartmentAssignment, createModule };
