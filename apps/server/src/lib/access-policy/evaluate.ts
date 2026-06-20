import { clinicRolePermissions } from '@repo/database/schema';
import type { AccessLevel } from '@repo/database/schema';
import type { ConsentGrant, PolicyDecision, PolicyRequest, PolicyResource, RelationshipType } from './types';

const READ_ACTIONS = new Set(['read', 'export']);
const WRITE_ACTIONS = new Set(['create', 'update', 'delete', 'approve', 'reject', 'share', 'sign']);

const resourceToModule: Partial<Record<PolicyResource, keyof typeof clinicRolePermissions.ADMIN>> = {
  document: 'documents',
  appointment: 'appointments',
  stock: 'stock',
  billing: 'billing',
  profile: 'profiles',
  history: 'history',
  member: 'admin',
  admin: 'admin',
  deviceImport: 'integrations',
  wearable: 'integrations',
  diagnosis: 'history'
};

const relationshipDefaults: Record<RelationshipType, Partial<Record<PolicyResource, AccessLevel>>> = {
  SELF: {
    profile: 'READ',
    document: 'READ',
    appointment: 'READ',
    history: 'READ',
    wearable: 'WRITE',
    billing: 'READ'
  },
  GUARDIAN_OF: {
    profile: 'READ',
    document: 'WRITE',
    appointment: 'WRITE',
    history: 'READ',
    wearable: 'READ',
    billing: 'READ'
  },
  CAREGIVER_FOR: {
    profile: 'READ',
    document: 'READ',
    appointment: 'READ',
    wearable: 'READ'
  },
  FAMILY_HELPER_FOR: {
    profile: 'READ',
    document: 'READ',
    appointment: 'READ'
  },
  ASSIGNED_DOCTOR_OF: {
    profile: 'READ',
    document: 'WRITE',
    diagnosis: 'WRITE',
    appointment: 'WRITE',
    history: 'WRITE',
    deviceImport: 'READ',
    wearable: 'READ'
  },
  ASSIGNED_NURSE_OF: {
    profile: 'READ',
    document: 'WRITE',
    appointment: 'WRITE',
    history: 'READ',
    deviceImport: 'READ'
  },
  CLINIC_STAFF_FOR: {
    profile: 'READ',
    document: 'READ',
    appointment: 'READ'
  },
  BILLING_FOR: {
    profile: 'READ',
    billing: 'WRITE',
    appointment: 'READ'
  },
  SUPPORT_FOR: {},
  NONE: {}
};

export const evaluateAccessPolicy = ({ actor, action, resource, context }: PolicyRequest): PolicyDecision => {
  if (context.emergency && action === 'read') {
    return allow('emergency', 'Emergency read access granted; caller must audit break-glass justification.');
  }

  if (actor.clinicRole === 'ADMIN') {
    return allow('admin', 'Clinic admin role grants access.');
  }

  const explicitAccess = actor.moduleAccess?.[resource];
  const explicitDecision = decideAccessLevel(explicitAccess, action);
  if (explicitDecision) {
    return explicitDecision.allowed
      ? allow('role', `Explicit module access ${explicitAccess} grants ${action} on ${resource}.`)
      : deny(`Explicit module access ${explicitAccess} denies ${action} on ${resource}.`);
  }

  if (actor.clinicRole) {
    const module = resourceToModule[resource];
    const roleAccess = module ? clinicRolePermissions[actor.clinicRole]?.[module] : undefined;
    const roleDecision = decideAccessLevel(roleAccess, action);

    if (roleDecision?.allowed) {
      return allow('role', `${actor.clinicRole} role grants ${action} on ${resource}.`);
    }
  }

  const relationship = actor.relationship || 'NONE';
  const relationshipAccess = relationshipDefaults[relationship]?.[resource];
  const relationshipDecision = decideAccessLevel(relationshipAccess, action);

  if (relationshipDecision?.allowed && !context.sensitive) {
    return allow('relationship', `${relationship} relationship grants ${action} on ${resource}.`);
  }

  const consentGrant = findConsentGrant(actor.consentGrants ?? [], resource, action, context.now ?? new Date());
  if (consentGrant) {
    return allow('consent', `Consent grant allows ${action} on ${resource}.`);
  }

  if (context.sensitive && relationshipDecision?.allowed) {
    return deny(`Sensitive ${resource} requires explicit consent beyond ${relationship} relationship.`);
  }

  return deny(`No policy grants ${action} on ${resource}.`);
};

const decideAccessLevel = (
  accessLevel: AccessLevel | undefined,
  action: string
): { allowed: boolean } | undefined => {
  if (!accessLevel) return undefined;
  if (accessLevel === 'NONE') return { allowed: false };
  if (accessLevel === 'WRITE') return { allowed: true };
  if (accessLevel === 'READ') return { allowed: READ_ACTIONS.has(action) && !WRITE_ACTIONS.has(action) };
  return undefined;
};

const findConsentGrant = (
  grants: ConsentGrant[],
  resource: PolicyResource,
  action: string,
  now: Date
): ConsentGrant | undefined =>
  grants.find((grant) => {
    if (grant.expiresAt && new Date(grant.expiresAt).getTime() <= now.getTime()) return false;
    if (grant.resource !== 'all' && grant.resource !== resource) return false;
    if (grant.actions !== 'all' && !grant.actions.includes(action as never)) return false;
    return true;
  });

const allow = (matchedBy: NonNullable<PolicyDecision['matchedBy']>, reason: string): PolicyDecision => ({
  allowed: true,
  matchedBy,
  reason
});

const deny = (reason: string): PolicyDecision => ({
  allowed: false,
  reason
});

