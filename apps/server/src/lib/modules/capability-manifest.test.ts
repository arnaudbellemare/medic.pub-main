import { buildCapabilityManifest, manifestAllowsRoute } from './capability-manifest';
import { describe, expect, it } from 'vitest';

const scope = { organizationId: 'org-1', clinicId: 'clinic-1' };

describe('capability manifest', () => {
  it('returns no workflow capabilities for patients or non-clinical roles', () => {
    for (const clinicRole of ['PATIENT', 'RECEPTIONIST', 'FINANCE', 'STOCK_MANAGER']) {
      const manifest = buildCapabilityManifest({
        scope,
        actorId: 'user-1',
        clinicRole,
        installations: [{ moduleKey: 'cardiology', installedVersion: '1.0.0', status: 'ACTIVE' }]
      });
      expect(manifest.modules).toHaveLength(0);
      expect(manifestAllowsRoute(manifest, '/workflows')).toBe(false);
      expect(manifestAllowsRoute(manifest, '/flexcare')).toBe(false);
    }
  });

  it('grants core workspace routes to clinical roles and stamps the tenant scope', () => {
    const manifest = buildCapabilityManifest({
      scope,
      actorId: 'user-1',
      clinicRole: 'NURSE',
      installations: []
    });
    expect(manifest.organizationId).toBe('org-1');
    expect(manifest.clinicId).toBe('clinic-1');
    expect(manifest.actorId).toBe('user-1');
    expect(manifestAllowsRoute(manifest, '/workflows')).toBe(true);
    expect(manifestAllowsRoute(manifest, '/flexcare')).toBe(true);
  });

  it('includes installed specialty packs with role-scoped actions', () => {
    const manifest = buildCapabilityManifest({
      scope,
      actorId: 'user-1',
      clinicRole: 'DOCTOR',
      installations: [{ moduleKey: 'cardiology', installedVersion: '1.0.0', status: 'ACTIVE',
        manifest: { permissions: { DOCTOR: ['workflow.transition', 'encounter.sign'] } } }]
    });
    const cardiology = manifest.modules.find((module) => module.key === 'cardiology');
    expect(cardiology).toBeDefined();
    expect(cardiology?.actions).toContain('workflow.transition');
    expect(cardiology?.actions).toContain('encounter.sign');
  });

  it('excludes disabled or failed module installations', () => {
    const manifest = buildCapabilityManifest({
      scope,
      actorId: 'user-1',
      clinicRole: 'DOCTOR',
      installations: [
        { moduleKey: 'cardiology', installedVersion: '1.0.0', status: 'DISABLED' },
        { moduleKey: 'nephrology', installedVersion: '1.0.0', status: 'FAILED' }
      ]
    });
    expect(manifest.modules.map((module) => module.key)).toEqual(['core.workflows', 'core.flexcare-catalog']);
  });

  it('reserves module installation to clinic administrators', () => {
    const admin = buildCapabilityManifest({ scope, actorId: 'user-1', clinicRole: 'ADMIN', installations: [] });
    const doctor = buildCapabilityManifest({ scope, actorId: 'user-2', clinicRole: 'DOCTOR', installations: [] });
    expect(admin.modules.find((module) => module.key === 'core.flexcare-catalog')?.actions).toContain('module.install');
    expect(doctor.modules.find((module) => module.key === 'core.flexcare-catalog')?.actions).not.toContain(
      'module.install'
    );
  });
});
