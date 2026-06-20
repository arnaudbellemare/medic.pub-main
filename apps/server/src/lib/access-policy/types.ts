import type { AccessLevel, ClinicRole } from '@repo/database/schema';

export type PolicyAction = 'read' | 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'share' | 'sign' | 'export';

export type PolicyResource =
  | 'profile'
  | 'document'
  | 'diagnosis'
  | 'appointment'
  | 'history'
  | 'member'
  | 'deviceImport'
  | 'wearable'
  | 'billing'
  | 'stock'
  | 'admin';

export type RelationshipType =
  | 'SELF'
  | 'GUARDIAN_OF'
  | 'CAREGIVER_FOR'
  | 'FAMILY_HELPER_FOR'
  | 'ASSIGNED_DOCTOR_OF'
  | 'ASSIGNED_NURSE_OF'
  | 'CLINIC_STAFF_FOR'
  | 'BILLING_FOR'
  | 'SUPPORT_FOR'
  | 'NONE';

export type ConsentGrant = {
  resource: PolicyResource | 'all';
  actions: PolicyAction[] | 'all';
  expiresAt?: string | null;
};

export type PolicyActor = {
  userId: string;
  clinicRole?: ClinicRole | null;
  relationship?: RelationshipType | null;
  moduleAccess?: Partial<Record<PolicyResource, AccessLevel>>;
  consentGrants?: ConsentGrant[];
};

export type PolicyContext = {
  profileId: string;
  organizationId?: string | null;
  clinicId?: string | null;
  now?: Date;
  sensitive?: boolean;
  emergency?: boolean;
};

export type PolicyDecision = {
  allowed: boolean;
  reason: string;
  matchedBy?: 'admin' | 'role' | 'relationship' | 'consent' | 'emergency';
};

export type PolicyRequest = {
  actor: PolicyActor;
  action: PolicyAction;
  resource: PolicyResource;
  context: PolicyContext;
};

