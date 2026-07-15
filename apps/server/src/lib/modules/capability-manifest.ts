import type { TenantScope } from '../tenant-scope';

export type CapabilityModule = {
  key: string;
  version: string;
  routes: string[];
  actions: string[];
};

export type CapabilityManifest = {
  organizationId: string;
  clinicId: string;
  actorId: string;
  modules: CapabilityModule[];
};

export type CapabilityInstallation = {
  moduleKey: string;
  installedVersion: string;
  status: 'INSTALLED' | 'ACTIVE' | 'DISABLED' | 'FAILED';
  manifest?: unknown;
};

type BuildCapabilityManifestInput = {
  scope: TenantScope;
  actorId: string;
  clinicRole: string;
  installations: CapabilityInstallation[];
};

const WORKFLOW_ROLES = new Set(['ADMIN', 'DOCTOR', 'NURSE', 'TECHNICIAN']);

export const buildCapabilityManifest = ({
  scope,
  actorId,
  clinicRole,
  installations
}: BuildCapabilityManifestInput): CapabilityManifest => {
  const modules: CapabilityModule[] = [];

  if (WORKFLOW_ROLES.has(clinicRole)) {
    modules.push({
      key: 'core.workflows',
      version: '1.0.0',
      routes: ['/workflows'],
      actions: ['workflow.read', 'workflow.transition']
    });
    modules.push({
      key: 'core.flexcare-catalog',
      version: '1.0.0',
      routes: ['/flexcare'],
      actions: clinicRole === 'ADMIN' ? ['module.read', 'module.install'] : ['module.read']
    });

    for (const installation of installations) {
      if (installation.status !== 'ACTIVE' && installation.status !== 'INSTALLED') continue;
      const definition = installation.manifest && typeof installation.manifest === 'object'
        ? installation.manifest as Record<string, unknown> : {};
      const permissions = definition.permissions && typeof definition.permissions === 'object'
        ? definition.permissions as Record<string, unknown> : {};
      const roleActions = permissions[clinicRole];
      modules.push({
        key: installation.moduleKey,
        version: installation.installedVersion,
        routes: ['/flexcare', '/workflows'],
        actions: Array.isArray(roleActions) && roleActions.every(action => typeof action === 'string')
          ? ['workflow.read', ...roleActions]
          : ['workflow.read']
      });
    }
  }

  return {
    organizationId: scope.organizationId,
    clinicId: scope.clinicId,
    actorId,
    modules
  };
};

export const manifestAllowsRoute = (manifest: CapabilityManifest, route: string): boolean =>
  manifest.modules.some((module) => module.routes.includes(route));
