'use client';

import { getActiveDemoMember, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export type CapabilityManifest = {
  organizationId: string;
  clinicId: string;
  actorId: string;
  modules: Array<{ key: string; version: string; routes: string[]; actions: string[] }>;
};

const DEMO_WORKFLOW_ROLES = new Set(['ADMIN', 'DOCTOR', 'NURSE', 'TECHNICIAN']);

const buildDemoManifest = (): CapabilityManifest => {
  const demoMember = getActiveDemoMember();
  const clinicRole = demoMember?.clinicRole ?? 'PATIENT';
  const hasWorkflowAccess = DEMO_WORKFLOW_ROLES.has(clinicRole);

  return {
    organizationId: demoMember?.organizationId ?? 'demo-organization',
    clinicId: demoMember?.clinicId ?? 'demo-clinic',
    actorId: demoMember?.userId ?? 'demo-user',
    modules: hasWorkflowAccess
      ? [
          { key: 'core.workflows', version: '1.0.0', routes: ['/workflows'], actions: ['workflow.read'] },
          { key: 'core.flexcare-catalog', version: '1.0.0', routes: ['/flexcare'], actions: ['module.read'] }
        ]
      : []
  };
};

export function useCapabilityManifest() {
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'capabilityManifest'],
          queryFn: async () => buildDemoManifest()
        }
      : orpc.capability.manifest.queryOptions()
  );
}

export const capabilityManifestAllowsRoute = (
  manifest: CapabilityManifest | undefined,
  route: string
): boolean => Boolean(manifest?.modules.some((module) => module.routes.includes(route)));
