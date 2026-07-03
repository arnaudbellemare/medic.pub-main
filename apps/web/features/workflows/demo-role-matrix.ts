export type DemoStaffRole = 'medecin' | 'infirmier' | 'gestionnaire' | 'admin';
export type MedicDashboardRole =
  | 'PATIENT'
  | 'MEDECIN'
  | 'INFIRMIER'
  | 'GESTIONNAIRE'
  | 'ADMIN'
  | 'SALLE_ATTENTE'
  | 'BORNE';

export const demoRoleAccess: Record<DemoStaffRole, string[]> = {
  medecin: [
    'dashboard',
    'patients',
    'consultations',
    'seances',
    'prescriptions',
    'laboratoire',
    'radiologie',
    'vitals',
    'admissions',
    'lits',
    'rdv',
    'urgences',
    'bloc',
    'sortie',
    'pharmacie',
    'sang',
    'stats',
    'epidemio',
    'qualite',
    'multisite'
  ],
  infirmier: [
    'dashboard',
    'patients',
    'consultations',
    'seances',
    'prescriptions',
    'laboratoire',
    'radiologie',
    'vitals',
    'admissions',
    'lits',
    'rdv',
    'urgences',
    'sortie',
    'pharmacie',
    'sterilisation',
    'sang',
    'nutrition',
    'biomedical',
    'qualite'
  ],
  gestionnaire: [
    'dashboard',
    'lits',
    'rdv',
    'admissions',
    'pharmacie',
    'sterilisation',
    'nutrition',
    'biomedical',
    'facturation',
    'assurance',
    'inventaire',
    'rh',
    'achats',
    'stats',
    'epidemio',
    'qualite',
    'audit',
    'multisite'
  ],
  admin: [
    'dashboard',
    'patients',
    'consultations',
    'seances',
    'prescriptions',
    'laboratoire',
    'radiologie',
    'vitals',
    'admissions',
    'lits',
    'rdv',
    'urgences',
    'bloc',
    'sortie',
    'pharmacie',
    'sterilisation',
    'sang',
    'nutrition',
    'biomedical',
    'facturation',
    'assurance',
    'inventaire',
    'rh',
    'achats',
    'stats',
    'epidemio',
    'qualite',
    'audit',
    'multisite',
    'roles',
    'formulaires',
    'integrations',
    'etablissement'
  ]
};

const dashboardRoleByDemoRole: Record<DemoStaffRole, MedicDashboardRole> = {
  medecin: 'MEDECIN',
  infirmier: 'INFIRMIER',
  gestionnaire: 'GESTIONNAIRE',
  admin: 'ADMIN'
};

export const dashboardRoleFromClinicRole = (clinicRole?: string | null): MedicDashboardRole => {
  if (clinicRole === 'PATIENT') return 'PATIENT';
  if (clinicRole === 'DOCTOR') return 'MEDECIN';
  if (clinicRole === 'NURSE') return 'INFIRMIER';
  if (clinicRole === 'ADMIN') return 'ADMIN';
  if (clinicRole === 'FINANCE' || clinicRole === 'STOCK_MANAGER' || clinicRole === 'RECEPTIONIST') return 'GESTIONNAIRE';
  if (clinicRole === 'TECHNICIAN') return 'GESTIONNAIRE';
  return 'MEDECIN';
};

export const demoRoleFromClinicRole = (clinicRole?: string | null): DemoStaffRole | null => {
  const role = dashboardRoleFromClinicRole(clinicRole);

  if (role === 'PATIENT') return null;
  if (role === 'MEDECIN') return 'medecin';
  if (role === 'INFIRMIER') return 'infirmier';
  if (role === 'GESTIONNAIRE') return 'gestionnaire';
  return 'admin';
};

export const dashboardRolesForDemoModule = (moduleId: string, includePatient = false): MedicDashboardRole[] => {
  const roles = Object.entries(demoRoleAccess)
    .filter(([, modules]) => modules.includes(moduleId))
    .map(([role]) => dashboardRoleByDemoRole[role as DemoStaffRole]);

  return includePatient ? ['PATIENT', ...roles] : roles;
};

export const canAccessDemoModule = (clinicRole: string | null | undefined, moduleId: string) => {
  const role = demoRoleFromClinicRole(clinicRole);
  return Boolean(role && demoRoleAccess[role].includes(moduleId));
};
