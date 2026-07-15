import { filterFlexCareCatalog, type FlexCareCatalogEntry } from './flexcare-catalog';
import { describe, expect, it } from 'vitest';

const entry = (specialtyId: string, key: string): FlexCareCatalogEntry => ({
  moduleKey: key,
  moduleVersion: '1.0.0',
  workflowDefinitionId: `${key}-definition`,
  workflowDefinitionVersionId: `${key}-version`,
  workflowKey: `${key}-follow-up`,
  workflowVersion: '1.0.0',
  title: `${key} follow-up`,
  description: '',
  initialStepKey: 'intake',
  stepCount: 3,
  specialty: { id: specialtyId, key, displayName: key },
  allowedActions: ['workflow.read', 'workflow.transition'],
  availableLocationIds: ['location-a', 'location-b']
});

describe('FlexCare catalog authorization', () => {
  const entries = [entry('specialty-cardio', 'cardiology'), entry('specialty-chiro', 'chiropractic')];

  it('lets clinic administrators see every active configured workflow', () => {
    expect(filterFlexCareCatalog({ clinicRole: 'ADMIN', assignments: [], entries })).toEqual(entries);
  });

  it('limits clinicians to their assigned specialties', () => {
    const visible = filterFlexCareCatalog({
      clinicRole: 'DOCTOR',
      assignments: [{ locationId: null, specialtyDefinitionId: 'specialty-cardio' }],
      entries
    });

    expect(visible.map((item) => item.moduleKey)).toEqual(['cardiology']);
  });

  it('enforces the selected location while accepting clinic-wide assignments', () => {
    expect(
      filterFlexCareCatalog({
        clinicRole: 'DOCTOR',
        locationId: 'location-b',
        assignments: [{ locationId: 'location-a', specialtyDefinitionId: 'specialty-cardio' }],
        entries
      })
    ).toEqual([]);

    expect(
      filterFlexCareCatalog({
        clinicRole: 'DOCTOR',
        locationId: 'location-b',
        assignments: [{ locationId: null, specialtyDefinitionId: 'specialty-cardio' }],
        entries
      }).map((item) => item.moduleKey)
    ).toEqual(['cardiology']);
  });

  it('excludes workflows whose module is not configured for the selected location', () => {
    const locationAOnly = [{ ...entries[0]!, availableLocationIds: ['location-a'] }];

    expect(
      filterFlexCareCatalog({
        clinicRole: 'ADMIN',
        locationId: 'location-b',
        assignments: [],
        entries: locationAOnly
      })
    ).toEqual([]);
  });

  it('returns no clinical workflows when the actor has no active assignment', () => {
    expect(filterFlexCareCatalog({ clinicRole: 'NURSE', assignments: [], entries })).toEqual([]);
  });
});
