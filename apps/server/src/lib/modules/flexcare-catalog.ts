export type FlexCareCatalogAssignment = {
  locationId: string | null;
  specialtyDefinitionId: string | null;
};

export type FlexCareCatalogEntry = {
  moduleKey: string;
  moduleVersion: string;
  workflowDefinitionId: string;
  workflowDefinitionVersionId: string;
  workflowKey: string;
  workflowVersion: string;
  title: string;
  description: string;
  initialStepKey: string;
  stepCount: number;
  specialty: {
    id: string;
    key: string;
    displayName: string;
  };
  allowedActions: string[];
  availableLocationIds: string[];
};

export const filterFlexCareCatalog = ({
  clinicRole,
  locationId,
  assignments,
  entries
}: {
  clinicRole: string;
  locationId?: string;
  assignments: FlexCareCatalogAssignment[];
  entries: FlexCareCatalogEntry[];
}) => {
  const locationAvailableEntries = entries.filter(
    (entry) => !locationId || entry.availableLocationIds.includes(locationId)
  );
  if (clinicRole === 'ADMIN') return locationAvailableEntries;

  const activeAssignments = assignments.filter(
    (assignment) => !locationId || assignment.locationId === null || assignment.locationId === locationId
  );

  return locationAvailableEntries
    .filter((entry) =>
      activeAssignments.some(
        (assignment) =>
          assignment.specialtyDefinitionId === null ||
          assignment.specialtyDefinitionId === entry.specialty.id
      )
    )
    .map((entry) => ({
      ...entry,
      availableLocationIds: entry.availableLocationIds.filter((candidate) =>
        activeAssignments.some(
          (assignment) => assignment.locationId === null || assignment.locationId === candidate
        )
      )
    }));
};
