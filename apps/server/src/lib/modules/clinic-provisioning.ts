import { getReferenceSpecialtyPack, validateSpecialtyPack } from './pack-contract';
import { compileWorkflowDefinition } from '../workflow/definition-compiler';
import {
  and, clinic, clinicBlueprint, clinicLocation, clinicModuleInstallation, clinicWorkflowConfiguration,
  db, eq, formDefinition, moduleDefinition, practitionerAssignment, specialtyDefinition, workflowDefinition,
  workflowDefinitionVersion, workflowStepDefinition, workflowTransitionDefinition
} from '@repo/database';
import type { ClinicModuleInstallation } from '@repo/database';

export type ProvisionClinicInput = {
  organizationId: string; actorUserId: string; name: string; slug: string; timezone: string;
  locations: Array<{ name: string; slug: string; address?: string }>;
  packKeys: string[]; operatingHours?: Record<string, unknown>; saveBlueprint?: boolean;
  readiness: { privacyReviewed: boolean; staffReady: boolean; recoveryReady: boolean };
};

export const provisionClinic = async (input: ProvisionClinicInput) => {
  if (!input.readiness.privacyReviewed || !input.readiness.staffReady || !input.readiness.recoveryReady) {
    throw new Error('Privacy, staffing, and recovery readiness must be confirmed before activation.');
  }
  const packs = [...new Set(input.packKeys)].map(key => {
    const pack = getReferenceSpecialtyPack(key);
    if (!pack) throw new Error(`Unknown specialty pack: ${key}`);
    return pack;
  });
  if (packs.length === 0) throw new Error('Select at least one specialty pack.');

  return db.transaction(async tx => {
    const [createdClinic] = await tx.insert(clinic).values({
      organizationId: input.organizationId, name: input.name, slug: input.slug,
      timezone: input.timezone, status: 'ACTIVE'
    }).returning();
    if (!createdClinic) throw new Error('Clinic could not be created.');

    const createdLocations = input.locations.length > 0 ? await tx.insert(clinicLocation).values(
      input.locations.map(location => ({ organizationId: input.organizationId, clinicId: createdClinic.id,
        name: location.name, slug: location.slug, address: location.address, timezone: input.timezone, status: 'ACTIVE' as const }))
    ).returning() : [];

    await tx.insert(practitionerAssignment).values({
      organizationId: input.organizationId, clinicId: createdClinic.id, userId: input.actorUserId,
      clinicRole: 'ADMIN', status: 'ACTIVE'
    });

    const installations: ClinicModuleInstallation[] = [];
    for (const pack of packs) installations.push(await installPack(tx, input.organizationId, createdClinic.id, input.actorUserId, pack));

    const [blueprint] = input.saveBlueprint ? await tx.insert(clinicBlueprint).values({
      organizationId: input.organizationId, name: `${input.name} blueprint`, slug: input.slug,
      version: '1.0.0', status: 'ACTIVE', createdBy: input.actorUserId, activatedBy: input.actorUserId,
      activatedAt: new Date().toISOString(), configuration: {
        timezone: input.timezone, packKeys: packs.map(pack => pack.key),
        locations: input.locations.map(({ name, slug, address }) => ({ name, slug, address })),
        operatingHours: input.operatingHours ?? {}
      }
    }).returning() : [];

    return { clinic: createdClinic, locations: createdLocations, installations, blueprint: blueprint ?? null };
  });
};

export const installSpecialtyPackIntoClinic = async ({
  organizationId, clinicId, actorUserId, pack: packInput
}: { organizationId: string; clinicId: string; actorUserId: string; pack: unknown }) => {
  const pack = validateSpecialtyPack(packInput);
  return db.transaction(tx => installPack(tx, organizationId, clinicId, actorUserId, pack));
};

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Pack = NonNullable<ReturnType<typeof getReferenceSpecialtyPack>>;

const installPack = async (tx: Transaction, organizationId: string, clinicId: string, actorUserId: string, pack: Pack) => {
  await tx.insert(specialtyDefinition).values({ key: pack.specialty.key, displayName: pack.specialty.displayName,
    description: pack.description, status: 'ACTIVE' }).onConflictDoNothing();
  const [specialty] = await tx.select().from(specialtyDefinition).where(eq(specialtyDefinition.key, pack.specialty.key)).limit(1);
  if (!specialty) throw new Error(`Specialty ${pack.specialty.key} could not be registered.`);

  await tx.insert(moduleDefinition).values({ key: pack.key, version: pack.version, kind: 'SPECIALTY',
    displayName: pack.displayName, description: pack.description, specialtyDefinitionId: specialty.id,
    minimumPlatformVersion: pack.minimumPlatformVersion, dependencies: pack.dependencies,
    manifest: pack, status: 'PUBLISHED', publishedAt: new Date().toISOString() }).onConflictDoNothing();
  const [module] = await tx.select().from(moduleDefinition).where(and(
    eq(moduleDefinition.key, pack.key), eq(moduleDefinition.version, pack.version)
  )).limit(1);
  if (!module) throw new Error(`Module ${pack.key} could not be registered.`);

  const formIds = new Map<string, string>();
  for (const form of pack.forms) {
    await tx.insert(formDefinition).values({
      moduleDefinitionId: module.id, specialtyDefinitionId: specialty.id, key: form.key, version: form.version,
      title: form.title, description: form.description, schema: form.schema, uiSchema: form.uiSchema,
      terminologyBindings: form.terminologyBindings, validationRules: form.validationRules,
      status: 'PUBLISHED', authoredBy: actorUserId, publishedBy: actorUserId, publishedAt: new Date().toISOString()
    }).onConflictDoNothing();
    const [storedForm] = await tx.select({ id: formDefinition.id }).from(formDefinition).where(and(
      eq(formDefinition.moduleDefinitionId, module.id), eq(formDefinition.key, form.key), eq(formDefinition.version, form.version)
    )).limit(1);
    if (!storedForm) throw new Error(`Form ${form.key} could not be registered.`);
    formIds.set(form.key, storedForm.id);
  }

  const [existingInstallation] = await tx.select().from(clinicModuleInstallation).where(and(
    eq(clinicModuleInstallation.organizationId, organizationId), eq(clinicModuleInstallation.clinicId, clinicId),
    eq(clinicModuleInstallation.moduleKey, pack.key)
  )).limit(1);
  const [installation] = existingInstallation
    ? await tx.update(clinicModuleInstallation).set({ moduleDefinitionId: module.id, installedVersion: pack.version,
        status: 'ACTIVE', activatedBy: actorUserId, activatedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
        .where(eq(clinicModuleInstallation.id, existingInstallation.id)).returning()
    : await tx.insert(clinicModuleInstallation).values({
        organizationId, clinicId, moduleDefinitionId: module.id, moduleKey: pack.key,
        installedVersion: pack.version, status: 'ACTIVE', configuration: {}, installedBy: actorUserId,
        activatedBy: actorUserId, activatedAt: new Date().toISOString()
      }).returning();

  for (const workflow of pack.workflows) {
    const compiled = compileWorkflowDefinition(workflow);
    await tx.insert(workflowDefinition).values({ moduleDefinitionId: module.id,
      specialtyDefinitionId: specialty.id, key: workflow.key, status: 'DRAFT' }).onConflictDoNothing();
    const [definition] = await tx.select().from(workflowDefinition).where(and(
      eq(workflowDefinition.moduleDefinitionId, module.id), eq(workflowDefinition.key, workflow.key)
    )).limit(1);
    if (!definition) throw new Error(`Workflow ${workflow.key} could not be registered.`);

    let [version] = await tx.select().from(workflowDefinitionVersion).where(and(
      eq(workflowDefinitionVersion.workflowDefinitionId, definition.id),
      eq(workflowDefinitionVersion.version, workflow.version)
    )).limit(1);
    if (!version) {
      [version] = await tx.insert(workflowDefinitionVersion).values({
        workflowDefinitionId: definition.id, version: workflow.version, schemaVersion: workflow.schemaVersion,
        title: workflow.title, description: workflow.description, initialStepKey: workflow.initialStepKey,
        trigger: workflow.trigger, completionRules: workflow.completionRules, compiledDefinition: compiled,
        status: 'DRAFT', authoredBy: actorUserId
      }).returning();
      if (!version) throw new Error(`Workflow version ${workflow.key} could not be created.`);
      await tx.insert(workflowStepDefinition).values(compiled.steps.map((step, position) => ({
        workflowDefinitionVersionId: version!.id, key: step.key, position, type: step.type,
        title: step.title, description: step.description, assignedRole: step.assignedRole,
        formDefinitionId: step.formKey ? formIds.get(step.formKey) : undefined,
        slaMinutes: step.slaMinutes, entryRules: step.entryRules, exitRules: step.exitRules, metadata: step.metadata
      })));
      await tx.insert(workflowTransitionDefinition).values(compiled.transitions.map(transition => ({
        workflowDefinitionVersionId: version!.id, fromStepKey: transition.fromStepKey,
        action: transition.action, toStepKey: transition.toStepKey, guardRules: transition.guardRules,
        requiredCapability: transition.requiredCapability
      })));
      await tx.update(workflowDefinitionVersion).set({ status: 'PUBLISHED', publishedBy: actorUserId,
        publishedAt: new Date().toISOString() }).where(eq(workflowDefinitionVersion.id, version.id));
      await tx.update(workflowDefinition).set({ status: 'PUBLISHED' }).where(eq(workflowDefinition.id, definition.id));
    }
    await tx.insert(clinicWorkflowConfiguration).values({ organizationId, clinicId,
      workflowDefinitionId: definition.id, activeVersionId: version.id, enabled: true }).onConflictDoNothing();
  }
  return installation!;
};
