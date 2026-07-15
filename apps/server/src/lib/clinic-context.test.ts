import { resolveAuthorizedClinicContext, type AuthorizedClinicContext } from './clinic-context';
import { describe, expect, it } from 'vitest';

const contexts: AuthorizedClinicContext[] = [
  {
    organizationId: 'org-1',
    organizationName: 'Organization',
    clinicId: 'clinic-1',
    clinicName: 'Clinic One',
    organizationRoles: ['ADMIN'],
    practitionerRoles: [],
    hasAllSpecialties: true,
    specialties: [],
    locations: [{ id: 'location-1', name: 'Main' }]
  },
  {
    organizationId: 'org-1',
    organizationName: 'Organization',
    clinicId: 'clinic-2',
    clinicName: 'Clinic Two',
    organizationRoles: [],
    practitionerRoles: ['DOCTOR'],
    hasAllSpecialties: false,
    specialties: [{ id: 'cardiology-id', key: 'cardiology', displayName: 'Cardiology' }],
    locations: [{ id: 'location-2', name: 'North' }]
  }
];

describe('clinic context selection', () => {
  it('restores an authorized clinic and location', () => {
    expect(
      resolveAuthorizedClinicContext(contexts, {
        organizationId: 'org-1',
        clinicId: 'clinic-2',
        locationId: 'location-2'
      })
    ).toMatchObject({ clinicId: 'clinic-2', locationId: 'location-2' });
  });

  it('falls back without carrying an unauthorized location', () => {
    expect(
      resolveAuthorizedClinicContext(contexts, {
        organizationId: 'org-1',
        clinicId: 'clinic-2',
        locationId: 'location-1'
      })
    ).toMatchObject({ clinicId: 'clinic-1', locationId: null });
  });

  it('returns no context when the user has no clinic assignment', () => {
    expect(resolveAuthorizedClinicContext([], null)).toBeNull();
  });
});
