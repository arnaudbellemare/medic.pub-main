import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const source = (filePath: string) => readFileSync(path.join(process.cwd(), 'src', filePath), 'utf8');
const repoSource = (filePath: string) => readFileSync(path.join(process.cwd(), '..', '..', filePath), 'utf8');

describe('patient data authorization regressions', () => {
  it.each([
    ['./router/document.ts', 'document.profileId'],
    ['./router/doctor.ts', 'doctor.profileId'],
    ['./router/appointment.ts', 'appointment.profileId'],
    ['./router/member.ts', 'member.profileId'],
    ['./router/profile-diagnosis.ts', 'profileDiagnosis.profileId'],
    ['./router/device.ts', 'medicalDevice.profileId'],
    ['./router/history.ts', 'fields.profileId']
  ])('%s keeps write operations scoped to the active profile', (filePath, profileColumn) => {
    const routerSource = source(filePath);

    expect(routerSource).toContain(profileColumn);
    expect(routerSource).toContain('context.profile.id');
  });

  it('protects file reads by document ownership in the active profile', () => {
    const routerSource = source('./router/file.ts');

    expect(routerSource).toContain('fields.path');
    expect(routerSource).toContain('fields.profileId');
    expect(routerSource).toContain('context.profile.id');
    expect(routerSource).toContain('documentAccessLevel');
    expect(routerSource).not.toContain('buffer, contentType');
  });

  it('does not trust supplied profile ids for profile update/delete', () => {
    const routerSource = source('./router/profile.ts');

    expect(routerSource).toContain('id !== context.profile.id');
    expect(routerSource).toContain('input.id !== context.profile.id');
    expect(routerSource).toMatch(/where\(and\(eq\(profile\.id,\s*context\.profile\.id\),\s*isNull\(profile\.deletedAt\)\)\)/);
  });

  it('admin-gates global user and diagnosis mutation routes', () => {
    expect(source('./router/user.ts')).toContain('adminMiddleware');
    expect(source('./router/diagnosis.ts')).toContain('.use(adminMiddleware)');
  });

  it('keeps invitation acceptance email-bound and atomically claimed', () => {
    const routerSource = source('./router/invitation.ts');

    expect(routerSource).toContain('invitationData.email.toLowerCase()');
    expect(routerSource).toContain('context.session.user.email.toLowerCase()');
    expect(routerSource).toContain('getInvitationExpiry');
    expect(routerSource).toContain('isExpired(invitationData.expiresAt)');
    expect(routerSource).toContain('pendingInvitation');
    expect(routerSource).toContain('db.transaction');
    expect(routerSource).toContain('isNull(invitation.accessGrantedAt)');
  });

  it('keeps device import updates scoped to active profile documents and matches', () => {
    const routerSource = source('./router/device.ts');

    expect(routerSource).toContain('ensureProfileDocument');
    expect(routerSource).toContain('ensureMatchedProfile');
    expect(routerSource).toContain('ensureNoDuplicateImport');
    expect(routerSource).toContain('getReviewQueue');
    expect(routerSource).toContain('markImportReviewed');
  });

  it('records failed authenticated API requests without request bodies', () => {
    expect(source('./app.ts')).toContain('trackFailedRequest');
    expect(source('./lib/history-tracker.ts')).toContain('success: false');
    expect(source('./lib/history-tracker.ts')).toContain('path: new URL(request.url).pathname');
  });

  it('keeps audit history append-only at the database level', () => {
    const migration = repoSource('packages/database/drizzle/0005_append_only_history.sql');

    expect(migration).toContain('prevent_history_mutation');
    expect(migration).toContain('BEFORE UPDATE ON "history"');
    expect(migration).toContain('BEFORE DELETE ON "history"');
  });

  it('keeps membership and active invitation uniqueness enforced by migrations', () => {
    const migration = repoSource('packages/database/drizzle/0004_security_constraints_indexes.sql');

    expect(migration).toContain('member_profile_user_unique_idx');
    expect(migration).toContain('invitation_active_profile_email_unique_idx');
    expect(migration).toContain('document_profile_path_unique_idx');
    expect(migration).toContain('medical_device_import_profile_status_idx');
  });

  it('keeps invitation expiry, safer defaults, and clinic roles in migrations', () => {
    const expiryMigration = repoSource('packages/database/drizzle/0006_invitation_expiry_safe_permission_defaults.sql');
    const roleMigration = repoSource('packages/database/drizzle/0007_clinic_roles.sql');
    const memberSchema = repoSource('packages/database/schema/member.ts');

    expect(expiryMigration).toContain('"expiresAt"');
    expect(expiryMigration).toContain("SET DEFAULT 'READ'");
    expect(expiryMigration).toContain("SET DEFAULT 'NONE'");
    expect(roleMigration).toContain('"clinic_role"');
    expect(roleMigration).toContain('"member_profile_clinic_role_idx"');
    expect(memberSchema).toContain('clinicRolePermissions');
    expect(memberSchema).toContain('STOCK_MANAGER');
    expect(memberSchema).toContain('integrations');
  });

  it('adds the modular clinic foundation without recreating existing clinical tables', () => {
    const migration = repoSource('packages/database/drizzle/0018_modular_platform_foundation.sql');

    for (const table of [
      'specialty_definition',
      'clinic_location',
      'practitioner_assignment',
      'patient_clinic_enrollment',
      'module_definition',
      'clinic_module_installation',
      'clinic_blueprint'
    ]) {
      expect(migration).toContain(`CREATE TABLE "${table}"`);
    }

    expect(migration).toContain('patient_clinic_enrollment_scope_unique_idx');
    expect(migration).toContain('clinic_module_installation_key_unique_idx');
    expect(migration).not.toContain('CREATE TABLE "profile"');
    expect(migration).not.toContain('CREATE TABLE "clinical_session"');
    expect(migration).not.toContain('CREATE TABLE "evidence_node"');
  });

  it('keeps published workflow definitions immutable and runtime commands idempotent', () => {
    const migration = repoSource('packages/database/drizzle/0019_versioned_workflow_runtime.sql');

    expect(migration).toContain('prevent_published_definition_mutation');
    expect(migration).toContain('prevent_published_workflow_component_mutation');
    expect(migration).toContain('workflow_definition_version_immutable');
    expect(migration).toContain('workflow_step_definition_immutable');
    expect(migration).toContain('workflow_transition_definition_immutable');
    expect(migration).toContain('workflow_run_start_idempotency_unique_idx');
    expect(migration).toContain('workflow_transition_idempotency_unique_idx');
    expect(migration).toContain('workflow_run_scope_status_idx');
  });

  it('persists scoped agent grants, request manifests, snapshots, and webhook delivery state', () => {
    const migration = repoSource('packages/database/drizzle/0020_agent_context_webhooks.sql');

    expect(migration).toContain('CREATE TABLE "agent_service_identity"');
    expect(migration).toContain('CREATE TABLE "agent_grant"');
    expect(migration).toContain('CREATE TABLE "agent_request"');
    expect(migration).toContain('CREATE TABLE "patient_context_snapshot"');
    expect(migration).toContain('CREATE TABLE "webhook_subscription"');
    expect(migration).toContain('secretReference');
    expect(migration).not.toContain('"secret" text');
    expect(migration).toContain('webhook_delivery_subscription_event_unique_idx');
  });

  it('keeps clinic blueprints configuration-only', () => {
    const provisioning = source('./lib/modules/clinic-provisioning.ts');

    expect(provisioning).toContain('packKeys: packs.map');
    expect(provisioning).toContain('operatingHours: input.operatingHours');
    expect(provisioning).not.toContain('profileId');
    expect(provisioning).not.toContain('documentId');
    expect(provisioning).not.toContain('encounterId');
    expect(provisioning).not.toContain('secret:');
  });

  it('persists bounded operational retries and dead-letter evidence', () => {
    const migration = repoSource('packages/database/drizzle/0021_operational_readiness.sql');
    expect(migration).toContain('CREATE TABLE "operational_job"');
    expect(migration).toContain('operational_job_attempts_positive');
    expect(migration).toContain('operational_job_dispatch_idx');
    expect(migration).toContain('DEAD_LETTER');
  });

  it('blocks deployment until tenant assignments are complete and consistent', () => {
    const migration = repoSource('packages/database/drizzle/0022_mandatory_tenant_assignments.sql');
    const profileMiddleware = source('./middlewares/profile-middleware.ts');

    expect(migration).toContain('Tenant enforcement blocked');
    expect(migration).toContain('ALTER COLUMN "organizationId" SET NOT NULL');
    expect(migration).toContain('ALTER COLUMN "clinicId" SET NOT NULL');
    expect(migration).toContain('mismatched_members');
    expect(profileMiddleware).toContain('resolveMatchingTenantScope(profileData, memberData)');
  });

  it('derives FlexCare from active clinic configuration and practitioner assignments', () => {
    const capabilityRouter = source('./router/capability.ts');

    expect(capabilityRouter).toContain("eq(clinicModuleInstallation.status, 'ACTIVE')");
    expect(capabilityRouter).toContain('eq(clinicWorkflowConfiguration.enabled, true)');
    expect(capabilityRouter).toContain("eq(workflowDefinitionVersion.status, 'PUBLISHED')");
    expect(capabilityRouter).toContain('eq(practitionerAssignment.userId, context.session!.user.id)');
    expect(capabilityRouter).toContain("eq(practitionerAssignment.status, 'ACTIVE')");
    expect(capabilityRouter).toContain('filterFlexCareCatalog');
  });

  it('requires clinic context, enrollment, assignment, specialty, location and capability for workflows', () => {
    const router = source('./router/workflow.ts');
    const authorization = source('./lib/workflow/authorization.ts');
    const runtime = source('./lib/workflow/runtime.ts');
    expect(router).toContain('.use(clinicContextMiddleware)');
    expect(router).not.toContain('.use(profileMiddleware)');
    expect(router).toContain('enrollmentId: z.string().uuid()');
    expect(authorization).toContain("eq(patientClinicEnrollment.consentState, 'GRANTED')");
    expect(authorization).toContain('eq(practitionerAssignment.specialtyDefinitionId');
    expect(authorization).toContain('eq(practitionerAssignment.locationId');
    expect(authorization).toContain('requiredRole ? eq(practitionerAssignment.clinicRole');
    expect(runtime).toContain('transition.requiredCapability');
    expect(runtime).toContain('input.allowedCapabilities');
  });

  it('keeps workflow queues and hospital modules inside the active clinic', () => {
    const workflow = source('./router/workflow.ts');
    const departments = source('./router/department-modules.ts');
    for (const router of [workflow, departments]) {
      expect(router).toContain('scope.organizationId');
      expect(router).toContain('scope.clinicId');
    }
    expect(workflow).toContain('eq(workflowRun.organizationId, scope.organizationId)');
    expect(workflow).toContain('eq(workflowRun.clinicId, scope.clinicId)');
    expect(departments).toContain('eq(departmentModule.organizationId, scope.organizationId)');
    expect(departments).toContain('eq(departmentModule.clinicId, scope.clinicId)');
    expect(departments).toContain('eq(departmentAssignment.userId, context.session.user.id)');
  });

  it('makes signed forms immutable and blocks incomplete FORM transitions', () => {
    const migration = repoSource('packages/database/drizzle/0024_immutable_signed_forms.sql');
    const workflow = source('./router/workflow.ts');
    expect(migration).toContain('prevent_final_form_response_mutation');
    expect(migration).toContain("('SIGNED', 'AMENDED', 'SUPERSEDED')");
    expect(workflow).toContain('assertCurrentFormReadyForTransition');
  });

  it('persists the complete hospital hierarchy and department work state', () => {
    const migration = repoSource('packages/database/drizzle/0025_hospital_hierarchy_modules.sql');
    for (const table of ['hospital_facility', 'hospital_department', 'hospital_unit', 'hospital_resource', 'department_assignment', 'department_module', 'department_metric', 'department_work_item']) {
      expect(migration).toContain(`CREATE TABLE "${table}"`);
    }
    expect(migration).toContain('department_work_scope_status_idx');
    expect(migration).toContain('"lockVersion" integer DEFAULT 1 NOT NULL');
  });
});
