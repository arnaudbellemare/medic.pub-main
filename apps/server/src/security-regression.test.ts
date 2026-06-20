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
});
