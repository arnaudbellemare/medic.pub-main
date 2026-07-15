import {
  and,
  clinic,
  clinicLocation,
  db,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  or,
  organization,
  organizationMember,
  practitionerAssignment,
  specialtyDefinition,
  userClinicContext
} from '@repo/database';

export type AuthorizedClinicContext = {
  organizationId: string;
  organizationName: string;
  clinicId: string;
  clinicName: string;
  organizationRoles: string[];
  practitionerRoles: string[];
  hasAllSpecialties: boolean;
  specialties: Array<{ id: string; key: string; displayName: string }>;
  locations: Array<{ id: string; name: string }>;
};

export const resolveAuthorizedClinicContext = (
  contexts: AuthorizedClinicContext[],
  selected?: { organizationId: string; clinicId: string; locationId: string | null } | null
) => {
  if (contexts.length === 0) return null;
  const authorized = selected
    ? contexts.find(
        (context) =>
          context.organizationId === selected.organizationId &&
          context.clinicId === selected.clinicId &&
          (!selected.locationId || context.locations.some((location) => location.id === selected.locationId))
      )
    : undefined;
  const context = authorized ?? contexts[0]!;
  return { ...context, locationId: authorized ? selected?.locationId ?? null : null };
};

export const getAuthorizedClinicContexts = async (userId: string): Promise<AuthorizedClinicContext[]> => {
  const now = new Date().toISOString();
  const [memberships, assignments] = await Promise.all([
    db
      .select({
        organizationId: organizationMember.organizationId,
        clinicId: organizationMember.clinicId,
        role: organizationMember.role
      })
      .from(organizationMember)
      .innerJoin(organization, eq(organization.id, organizationMember.organizationId))
      .where(
        and(
          eq(organizationMember.userId, userId),
          eq(organization.status, 'ACTIVE'),
          isNull(organizationMember.deletedAt),
          isNull(organization.deletedAt)
        )
      ),
    db
      .select({
        organizationId: practitionerAssignment.organizationId,
        clinicId: practitionerAssignment.clinicId,
        locationId: practitionerAssignment.locationId,
        clinicRole: practitionerAssignment.clinicRole,
        specialtyId: specialtyDefinition.id,
        specialtyKey: specialtyDefinition.key,
        specialtyDisplayName: specialtyDefinition.displayName
      })
      .from(practitionerAssignment)
      .leftJoin(specialtyDefinition, eq(specialtyDefinition.id, practitionerAssignment.specialtyDefinitionId))
      .where(
        and(
          eq(practitionerAssignment.userId, userId),
          eq(practitionerAssignment.status, 'ACTIVE'),
          lte(practitionerAssignment.effectiveFrom, now),
          or(isNull(practitionerAssignment.effectiveUntil), gte(practitionerAssignment.effectiveUntil, now)),
          isNull(practitionerAssignment.deletedAt)
        )
      )
  ]);

  const organizationIds = [...new Set([...memberships, ...assignments].map((item) => item.organizationId))];
  if (organizationIds.length === 0) return [];

  const clinics = await db
    .select({
      id: clinic.id,
      name: clinic.name,
      organizationId: clinic.organizationId,
      organizationName: organization.name
    })
    .from(clinic)
    .innerJoin(organization, eq(organization.id, clinic.organizationId))
    .where(
      and(
        inArray(clinic.organizationId, organizationIds),
        eq(clinic.status, 'ACTIVE'),
        eq(organization.status, 'ACTIVE'),
        isNull(clinic.deletedAt),
        isNull(organization.deletedAt)
      )
    );

  const authorizedClinics = clinics.filter((candidate) =>
    memberships.some(
      (membership) =>
        membership.organizationId === candidate.organizationId &&
        (membership.clinicId === null || membership.clinicId === candidate.id)
    ) ||
    assignments.some(
      (assignment) =>
        assignment.organizationId === candidate.organizationId && assignment.clinicId === candidate.id
    )
  );
  if (authorizedClinics.length === 0) return [];

  const locations = await db
    .select({ id: clinicLocation.id, name: clinicLocation.name, clinicId: clinicLocation.clinicId })
    .from(clinicLocation)
    .where(
      and(
        inArray(clinicLocation.clinicId, authorizedClinics.map((item) => item.id)),
        eq(clinicLocation.status, 'ACTIVE'),
        isNull(clinicLocation.deletedAt)
      )
    );

  return authorizedClinics.map((candidate) => {
    const clinicMemberships = memberships.filter(
      (membership) =>
        membership.organizationId === candidate.organizationId &&
        (membership.clinicId === null || membership.clinicId === candidate.id)
    );
    const clinicAssignments = assignments.filter(
      (assignment) =>
        assignment.organizationId === candidate.organizationId && assignment.clinicId === candidate.id
    );
    const isOrganizationOperator = clinicMemberships.length > 0;
    const assignedLocationIds = new Set(
      clinicAssignments.map((assignment) => assignment.locationId).filter((id): id is string => Boolean(id))
    );
    const hasClinicWideAssignment = clinicAssignments.some((assignment) => assignment.locationId === null);
    const visibleLocations = locations.filter(
      (location) =>
        location.clinicId === candidate.id &&
        (isOrganizationOperator || hasClinicWideAssignment || assignedLocationIds.has(location.id))
    );
    const specialties = new Map<string, { id: string; key: string; displayName: string }>();
    for (const assignment of clinicAssignments) {
      if (assignment.specialtyId && assignment.specialtyKey && assignment.specialtyDisplayName) {
        specialties.set(assignment.specialtyId, {
          id: assignment.specialtyId,
          key: assignment.specialtyKey,
          displayName: assignment.specialtyDisplayName
        });
      }
    }

    return {
      organizationId: candidate.organizationId,
      organizationName: candidate.organizationName,
      clinicId: candidate.id,
      clinicName: candidate.name,
      organizationRoles: [...new Set(clinicMemberships.map((membership) => membership.role))],
      practitionerRoles: [...new Set(clinicAssignments.map((assignment) => assignment.clinicRole))],
      hasAllSpecialties: isOrganizationOperator || clinicAssignments.some((assignment) => assignment.specialtyId === null),
      specialties: [...specialties.values()],
      locations: visibleLocations.map(({ id, name }) => ({ id, name }))
    };
  });
};

export const resolveSelectedClinicContext = async (userId: string) => {
  const contexts = await getAuthorizedClinicContexts(userId);
  if (contexts.length === 0) return { contexts, current: null };
  const selected = await db.query.userClinicContext.findFirst({ where: eq(userClinicContext.userId, userId) });
  return {
    contexts,
    current: resolveAuthorizedClinicContext(contexts, selected)
  };
};
