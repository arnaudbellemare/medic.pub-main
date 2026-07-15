import type {
  Appointment,
  ClinicalSession,
  Doctor,
  Document,
  History,
  MedicalDevice,
  MedicalDeviceImport,
  Member,
  Profile,
  ProfileDiagnosis,
  StockItem,
  StockMovement,
  User,
  WearableConnection,
  WearableMetricDaily
} from '@repo/database/schema';

export const demoCredentials = {
  email: 'demo@medic.pub',
  password: 'Password123!'
};

export const patientDemoCredentials = {
  email: 'patient@medic.pub',
  password: 'Password123!'
};

const clinicDemoAliasEmail = 'client@medic.pub';
const demoOrganizationId = 'demo-organization-local';
const demoClinicId = 'demo-clinic-local';

const demoSessionKey = 'medicpub-local-demo-session';
const demoSelectedProfileKey = 'medicpub-local-demo-selected-profile';
export type DemoPersona = 'admin' | 'patient';

export const isLocalDemoEnabled = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  const hostname = window.location.hostname;

  return (
    process.env.NEXT_PUBLIC_DEMO_LOGIN_ENABLED === 'true' ||
    ['localhost', '127.0.0.1', '::1'].includes(hostname) ||
    hostname.endsWith('.vercel.app') ||
    hostname === 'app.medic.pub' ||
    hostname === 'medic.pub' ||
    hostname === 'www.medic.pub'
  );
};

export const getDemoPersonaForCredentials = ({
  email,
  password
}: {
  email: string;
  password: string;
}): DemoPersona | null => {
  const normalizedEmail = email.trim().toLowerCase();

  if (
    (normalizedEmail === demoCredentials.email || normalizedEmail === clinicDemoAliasEmail) &&
    password === demoCredentials.password
  ) {
    return 'admin';
  }

  if (normalizedEmail === patientDemoCredentials.email && password === patientDemoCredentials.password) {
    return 'patient';
  }

  return null;
};

export const isDemoCredentials = (credentials: { email: string; password: string }) => {
  return getDemoPersonaForCredentials(credentials) !== null;
};

export const startDemoSession = (persona: DemoPersona = 'admin') => {
  if (!isLocalDemoEnabled()) {
    return;
  }

  window.localStorage.setItem(demoSessionKey, persona);
  window.localStorage.setItem(demoSelectedProfileKey, demoProfile.id);
};

export const clearDemoSession = () => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(demoSessionKey);
  window.localStorage.removeItem(demoSelectedProfileKey);
};

export const isDemoSessionActive = () => {
  if (!isLocalDemoEnabled()) {
    return false;
  }

  return getActiveDemoPersona() !== null;
};

export const getActiveDemoPersona = (): DemoPersona | null => {
  if (!isLocalDemoEnabled()) {
    return null;
  }

  const storedPersona = window.localStorage.getItem(demoSessionKey);

  if (storedPersona === 'admin' || storedPersona === 'active') {
    return 'admin';
  }

  if (storedPersona === 'patient') {
    return 'patient';
  }

  return null;
};

export const demoUser = {
  id: 'demo-user-local',
  name: 'Demo Clinic Admin',
  email: demoCredentials.email,
  emailVerified: true,
  image: null,
  createdAt: new Date('2026-01-01T09:00:00Z'),
  updatedAt: new Date('2026-01-01T09:00:00Z'),
  stripeCustomerId: null,
  role: 'ADMIN',
  banned: false,
  banReason: null,
  banExpires: null,
  selectedProfileId: 'demo-profile-local'
} satisfies User;

export const patientDemoUser = {
  id: 'demo-patient-user-local',
  name: 'Nadia Demo',
  email: patientDemoCredentials.email,
  emailVerified: true,
  image: null,
  createdAt: new Date('2026-01-01T09:00:00Z'),
  updatedAt: new Date('2026-01-01T09:00:00Z'),
  stripeCustomerId: null,
  role: 'USER',
  banned: false,
  banReason: null,
  banExpires: null,
  selectedProfileId: 'demo-profile-local'
} satisfies User;

export const demoProfile = {
  id: 'demo-profile-local',
  firstName: 'Nadia',
  lastName: 'Demo',
  email: patientDemoCredentials.email,
  dateOfBirth: '1984-04-12',
  address: '100 Demo Clinic Road',
  phoneNumber: '+1 555 0100',
  notes: 'Local demo profile for product workflow testing.',
  gender: 'FEMALE',
  imagePath: null,
  organizationId: demoOrganizationId,
  clinicId: demoClinicId,
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  deletedAt: null
} satisfies Profile;

export const demoDialysisProfile = {
  id: 'demo-profile-dialysis',
  firstName: 'Karim',
  lastName: 'Dialysis',
  email: 'karim.demo@medic.pub',
  dateOfBirth: '1972-09-03',
  address: '220 Demo Clinic Road',
  phoneNumber: '+1 555 0120',
  notes: 'Demo dialysis patient used to show the clinic roster flow.',
  gender: 'MALE',
  imagePath: null,
  organizationId: demoOrganizationId,
  clinicId: demoClinicId,
  createdAt: '2026-02-10T09:00:00.000Z',
  updatedAt: '2026-06-10T09:00:00.000Z',
  deletedAt: null
} satisfies Profile;

export const demoOphthalmologyProfile = {
  id: 'demo-profile-ophthalmology',
  firstName: 'Leila',
  lastName: 'Vision',
  email: 'leila.demo@medic.pub',
  dateOfBirth: '1991-01-18',
  address: '310 Demo Clinic Road',
  phoneNumber: '+1 555 0130',
  notes: 'Demo ophthalmology patient used to show multi-specialty access.',
  gender: 'FEMALE',
  imagePath: null,
  organizationId: demoOrganizationId,
  clinicId: demoClinicId,
  createdAt: '2026-03-14T09:00:00.000Z',
  updatedAt: '2026-06-11T09:00:00.000Z',
  deletedAt: null
} satisfies Profile;

export const demoProfiles = [demoProfile, demoDialysisProfile, demoOphthalmologyProfile] satisfies Profile[];

export const selectDemoProfile = (profileId: string) => {
  if (!isLocalDemoEnabled()) {
    return;
  }

  const profileExists = demoProfiles.some((profile) => profile.id === profileId);

  if (profileExists) {
    window.localStorage.setItem(demoSelectedProfileKey, profileId);
  }
};

export const getCurrentDemoProfile = () => {
  if (getActiveDemoPersona() === 'patient') {
    return demoProfile;
  }

  const selectedProfileId = typeof window === 'undefined' ? null : window.localStorage.getItem(demoSelectedProfileKey);

  return demoProfiles.find((profile) => profile.id === selectedProfileId) ?? demoProfile;
};

export const getActiveDemoProfiles = () => {
  return getActiveDemoPersona() === 'patient' ? [demoProfile] : demoProfiles;
};

export const demoMember = {
  id: 'demo-member-local',
  profileId: demoProfile.id,
  organizationId: demoOrganizationId,
  clinicId: demoClinicId,
  userId: demoUser.id,
  clinicRole: 'ADMIN',
  documentAccessLevel: 'WRITE',
  doctorAccessLevel: 'WRITE',
  diagnosisAccessLevel: 'WRITE',
  appointmentAccessLevel: 'WRITE',
  profileAccessLevel: 'WRITE',
  historyAccessLevel: 'WRITE',
  memberAccessLevel: 'WRITE',
  invitationId: null,
  relationType: 'OWNER',
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  deletedAt: null
} satisfies Member;

export const patientDemoMember = {
  id: 'demo-patient-member-local',
  profileId: demoProfile.id,
  organizationId: demoOrganizationId,
  clinicId: demoClinicId,
  userId: patientDemoUser.id,
  clinicRole: 'PATIENT',
  documentAccessLevel: 'READ',
  doctorAccessLevel: 'NONE',
  diagnosisAccessLevel: 'READ',
  appointmentAccessLevel: 'READ',
  profileAccessLevel: 'WRITE',
  historyAccessLevel: 'READ',
  memberAccessLevel: 'NONE',
  invitationId: null,
  relationType: 'OWNER',
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  deletedAt: null
} satisfies Member;

export const getActiveDemoUser = () => {
  return getActiveDemoPersona() === 'patient' ? patientDemoUser : demoUser;
};

export const getActiveDemoMember = () => {
  return getActiveDemoPersona() === 'patient' ? patientDemoMember : demoMember;
};

export const getActiveDemoUsers = () => {
  return getActiveDemoPersona() === 'patient' ? [patientDemoUser] : [demoUser, patientDemoUser];
};

export const demoDoctor = {
  id: 'demo-doctor-local',
  profileId: demoProfile.id,
  firstName: 'Amir',
  lastName: 'Cardio',
  specialty: 'CARDIOLOGIST',
  practiceName: 'Demo Cardiology Unit',
  address: '100 Demo Clinic Road',
  city: 'Montreal',
  state: 'QC',
  zipCode: 'H1A 1A1',
  phoneNumber: '+1 555 0101',
  email: 'cardiology.demo@medic.pub',
  licenseNumber: 'DEMO-123',
  acceptsInsurance: true,
  acceptedInsurances: 'Demo plan',
  officeHours: 'Mon-Fri 09:00-17:00',
  notes: 'Seeded doctor for local demo workflows.',
  isPreferred: true,
  rating: 5,
  website: null,
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  deletedAt: null
} satisfies Doctor;

export const demoDocuments = [
  {
    id: 'demo-document-lab',
    profileId: demoProfile.id,
    title: 'Demo lab result',
    path: 'demo-lab-result.pdf',
    description: 'Lab panel imported for review.',
    type: 'LAB_RESULT',
    source: 'CLINIC_UPLOAD',
    timestamp: '2026-06-01T10:00:00.000Z',
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-06-01T10:00:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-document-prescription',
    profileId: demoProfile.id,
    title: 'Demo prescription',
    path: 'demo-prescription.pdf',
    description: 'Prescription available in patient portal.',
    type: 'PRESCRIPTION',
    source: 'CLINIC_UPLOAD',
    timestamp: '2026-05-24T12:00:00.000Z',
    createdAt: '2026-05-24T12:00:00.000Z',
    updatedAt: '2026-05-24T12:00:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-document-patient-upload',
    profileId: demoProfile.id,
    title: 'Home blood pressure log',
    path: 'demo-patient-blood-pressure-log.pdf',
    description: 'Patient-uploaded home monitoring log shared before the next visit.',
    type: 'MEDICAL_HISTORY',
    source: 'PATIENT_UPLOAD',
    timestamp: '2026-06-04T08:45:00.000Z',
    createdAt: '2026-06-04T08:45:00.000Z',
    updatedAt: '2026-06-04T08:45:00.000Z',
    deletedAt: null
  }
] satisfies Document[];

export const demoAppointments = [
  {
    id: 'demo-appointment-local',
    profileId: demoProfile.id,
    doctorId: demoDoctor.id,
    title: 'Demo follow-up consultation',
    description: 'Review imported lab result and update treatment plan.',
    location: 'Room 2',
    startDate: '2026-06-08T14:00:00.000Z',
    endDate: '2026-06-08T14:30:00.000Z',
    type: 'CONSULTATION',
    status: 'CONFIRMED',
    notes: 'Bring home blood pressure log.',
    virtualMeetingLink: null,
    createdAt: '2026-06-01T09:00:00.000Z',
    updatedAt: '2026-06-01T09:00:00.000Z',
    deletedAt: null
  }
] satisfies Appointment[];

export const demoProfileDiagnoses = [
  {
    id: 'demo-profile-diagnosis-local',
    profileId: demoProfile.id,
    diagnosisId: 'demo-diagnosis-local',
    severity: 'MODERATE',
    status: 'MANAGED',
    firstObserved: '2024-01-15',
    lastOccurrence: null,
    diagnosedBy: 'Dr. Amir Cardio',
    personalSymptoms: 'Occasional headaches',
    personalTriggers: 'Stress and missed medication',
    treatment: 'Lifestyle measures and medication review',
    notes: 'Demo diagnosis for workflow testing.',
    isActive: true,
    createdAt: '2026-05-15T11:00:00.000Z',
    updatedAt: '2026-05-15T11:00:00.000Z',
    deletedAt: null,
    diagnosis: {
      id: 'demo-diagnosis-local',
      codingSystem: 'ICD-11',
      code: 'DEMO-HTN',
      name: 'Demo hypertension',
      description: 'Seeded diagnosis for local product workflow testing.',
      isCategory: false,
      parentCode: null,
      createdAt: '2026-05-15T11:00:00.000Z',
      updatedAt: '2026-05-15T11:00:00.000Z',
      deletedAt: null
    }
  }
] as unknown as ProfileDiagnosis[];

export const demoClinicalSessions = [
  {
    id: 'demo-clinical-session-local',
    profileId: demoProfile.id,
    doctorId: demoDoctor.id,
    appointmentId: demoAppointments[0]!.id,
    linkedDocumentId: demoDocuments[0]!.id,
    title: 'Demo cardiology consultation',
    specialty: 'CARDIOLOGY',
    status: 'NEEDS_REVIEW',
    reasonForVisit: 'Follow-up for blood pressure control.',
    vitals: {
      bloodPressure: '132/84',
      pulse: '74',
      temperature: '36.8 C',
      weight: '74 kg'
    },
    structuredInputs: {
      ecgSummary: 'Sinus rhythm',
      chestPainScore: '0'
    },
    assessment: 'Stable patient, review imported lab result before signing.',
    treatmentPlan: 'Continue current plan and schedule follow-up.',
    prescriptionNotes: 'No medication change in demo mode.',
    followUpInstructions: 'Return in 4 weeks with home BP log.',
    followUpDate: '2026-07-06T10:00:00.000Z',
    signedAt: null,
    createdAt: '2026-06-02T15:00:00.000Z',
    updatedAt: '2026-06-02T15:00:00.000Z',
    deletedAt: null
  }
] satisfies ClinicalSession[];

export const demoDevices = [
  {
    id: 'demo-device-local',
    profileId: demoProfile.id,
    name: 'Demo lab analyzer',
    manufacturer: 'DemoMed',
    model: 'DX-100',
    department: 'Laboratory',
    protocol: 'CSV',
    integrationLevel: 'LEVEL_1',
    status: 'READY',
    connectionMode: 'Manual CSV export',
    networkAddress: null,
    serialNumber: 'DEMO-DEVICE-001',
    requiresVendorLicense: false,
    fieldAuditRequired: false,
    notes: 'Seeded device for import review queue.',
    metadata: null,
    createdAt: '2026-06-01T09:00:00.000Z',
    updatedAt: '2026-06-01T09:00:00.000Z',
    deletedAt: null
  }
] satisfies MedicalDevice[];

export const demoDeviceImports = [
  {
    id: 'demo-device-import-local',
    deviceId: demoDevices[0]!.id,
    profileId: demoProfile.id,
    importedDocumentId: demoDocuments[0]!.id,
    status: 'NEEDS_REVIEW',
    sourceProtocol: 'CSV',
    sourceFilename: 'demo-lab-export.csv',
    patientIdentifier: 'DEMO-PATIENT-001',
    matchedProfileId: null,
    receivedAt: '2026-06-02T09:30:00.000Z',
    processedAt: null,
    errorMessage: null,
    payloadSummary: {
      rowCount: 12,
      measurementCount: 6,
      sourceLocation: 'LOCAL_EXPORT'
    },
    createdAt: '2026-06-02T09:30:00.000Z',
    updatedAt: '2026-06-02T09:30:00.000Z',
    deletedAt: null
  }
] satisfies MedicalDeviceImport[];

export const demoWearableConnections = [
  {
    id: 'demo-wearable-apple-health',
    profileId: demoProfile.id,
    connectedBy: patientDemoUser.id,
    provider: 'APPLE_HEALTH',
    displayName: 'Apple Health on Nadia iPhone',
    status: 'CONNECTED',
    sharingStatus: 'SHARED_WITH_CLINIC',
    scopes: ['heart_rate', 'steps', 'sleep', 'spo2', 'workouts'],
    lastSyncedAt: '2026-06-12T07:30:00.000Z',
    syncError: null,
    metadata: {
      device: 'Apple Watch',
      timezone: 'America/Toronto'
    },
    createdAt: '2026-06-01T09:00:00.000Z',
    updatedAt: '2026-06-12T07:30:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-wearable-oura',
    profileId: demoProfile.id,
    connectedBy: patientDemoUser.id,
    provider: 'OURA',
    displayName: 'Oura Ring',
    status: 'NEEDS_RECONNECT',
    sharingStatus: 'NOT_SHARED',
    scopes: ['sleep', 'readiness', 'temperature'],
    lastSyncedAt: '2026-06-07T06:15:00.000Z',
    syncError: 'Token refresh needed',
    metadata: {
      device: 'Oura Ring Gen 3',
      timezone: 'America/Toronto'
    },
    createdAt: '2026-05-20T09:00:00.000Z',
    updatedAt: '2026-06-07T06:15:00.000Z',
    deletedAt: null
  }
] satisfies WearableConnection[];

export const demoWearableMetrics = [
  {
    id: 'demo-wearable-metric-rhr-1',
    profileId: demoProfile.id,
    connectionId: demoWearableConnections[0]!.id,
    provider: 'APPLE_HEALTH',
    kind: 'RESTING_HEART_RATE',
    measuredOn: '2026-06-10',
    value: 63,
    unit: 'bpm',
    minValue: 57,
    maxValue: 92,
    averageValue: 68,
    sourceConfidence: 96,
    metadata: { trend: 'stable' },
    createdAt: '2026-06-10T07:30:00.000Z',
    updatedAt: '2026-06-10T07:30:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-wearable-metric-rhr-2',
    profileId: demoProfile.id,
    connectionId: demoWearableConnections[0]!.id,
    provider: 'APPLE_HEALTH',
    kind: 'RESTING_HEART_RATE',
    measuredOn: '2026-06-11',
    value: 64,
    unit: 'bpm',
    minValue: 58,
    maxValue: 96,
    averageValue: 69,
    sourceConfidence: 96,
    metadata: { trend: 'stable' },
    createdAt: '2026-06-11T07:30:00.000Z',
    updatedAt: '2026-06-11T07:30:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-wearable-metric-rhr-3',
    profileId: demoProfile.id,
    connectionId: demoWearableConnections[0]!.id,
    provider: 'APPLE_HEALTH',
    kind: 'RESTING_HEART_RATE',
    measuredOn: '2026-06-12',
    value: 67,
    unit: 'bpm',
    minValue: 59,
    maxValue: 101,
    averageValue: 71,
    sourceConfidence: 94,
    metadata: { trend: 'slightly elevated' },
    createdAt: '2026-06-12T07:30:00.000Z',
    updatedAt: '2026-06-12T07:30:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-wearable-metric-steps-1',
    profileId: demoProfile.id,
    connectionId: demoWearableConnections[0]!.id,
    provider: 'APPLE_HEALTH',
    kind: 'STEPS',
    measuredOn: '2026-06-12',
    value: 8240,
    unit: 'steps',
    minValue: null,
    maxValue: null,
    averageValue: null,
    sourceConfidence: 98,
    metadata: { goal: 8000 },
    createdAt: '2026-06-12T07:30:00.000Z',
    updatedAt: '2026-06-12T07:30:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-wearable-metric-sleep-1',
    profileId: demoProfile.id,
    connectionId: demoWearableConnections[0]!.id,
    provider: 'APPLE_HEALTH',
    kind: 'SLEEP',
    measuredOn: '2026-06-12',
    value: 6.7,
    unit: 'hours',
    minValue: null,
    maxValue: null,
    averageValue: null,
    sourceConfidence: 90,
    metadata: { deepSleepHours: 1.4, interruptions: 2 },
    createdAt: '2026-06-12T07:30:00.000Z',
    updatedAt: '2026-06-12T07:30:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-wearable-metric-spo2-1',
    profileId: demoProfile.id,
    connectionId: demoWearableConnections[0]!.id,
    provider: 'APPLE_HEALTH',
    kind: 'SPO2',
    measuredOn: '2026-06-12',
    value: 97,
    unit: '%',
    minValue: 95,
    maxValue: 99,
    averageValue: 97,
    sourceConfidence: 88,
    metadata: { samples: 18 },
    createdAt: '2026-06-12T07:30:00.000Z',
    updatedAt: '2026-06-12T07:30:00.000Z',
    deletedAt: null
  }
] satisfies WearableMetricDaily[];

export const demoStockItems = [
  {
    id: 'demo-stock-item-local',
    profileId: demoProfile.id,
    name: 'Demo saline 0.9%',
    sku: 'DEMO-SALINE',
    category: 'PHARMACY',
    location: 'Pharmacy',
    quantityOnHand: 8,
    reorderPoint: 10,
    unit: 'bag',
    expiryDate: '2026-08-05T00:00:00.000Z',
    supplier: 'Demo supplier',
    notes: 'Seeded low-stock item.',
    createdAt: '2026-06-01T09:00:00.000Z',
    updatedAt: '2026-06-01T09:00:00.000Z',
    deletedAt: null
  }
] satisfies StockItem[];

export const demoStockMovements = [
  {
    id: 'demo-stock-movement-local',
    profileId: demoProfile.id,
    itemId: demoStockItems[0]!.id,
    performedBy: demoUser.id,
    type: 'RECEIVE',
    quantity: 8,
    reason: 'Initial local demo stock',
    reference: 'DEMO-SEED',
    occurredAt: '2026-06-01T09:00:00.000Z',
    createdAt: '2026-06-01T09:00:00.000Z',
    updatedAt: '2026-06-01T09:00:00.000Z',
    deletedAt: null
  }
] satisfies StockMovement[];

export const demoHistories = [
  {
    id: 'demo-history-local',
    timestamp: '2026-06-02T09:35:00.000Z',
    userId: demoUser.id,
    sessionId: null,
    action: 'READ',
    resourceType: 'DOCUMENT',
    resourceId: demoDocuments[0]!.id,
    accessSource: 'WEB_APP',
    organizationId: demoOrganizationId,
    clinicId: demoClinicId,
    profileId: demoProfile.id,
    ip: '127.0.0.1',
    userAgent: 'Local demo',
    device: null,
    browser: null,
    os: null,
    location: null,
    description: 'Demo document access',
    changes: null,
    success: true,
    failureReason: null,
    createdAt: '2026-06-02T09:35:00.000Z',
    updatedAt: '2026-06-02T09:35:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-history-wearable-local',
    timestamp: '2026-06-12T07:45:00.000Z',
    userId: patientDemoUser.id,
    sessionId: null,
    action: 'UPDATE',
    resourceType: 'WEARABLE_CONNECTION',
    resourceId: demoWearableConnections[0]!.id,
    accessSource: 'WEB_APP',
    organizationId: demoOrganizationId,
    clinicId: demoClinicId,
    profileId: demoProfile.id,
    ip: '127.0.0.1',
    userAgent: 'Local demo',
    device: null,
    browser: null,
    os: null,
    location: null,
    description: 'Demo wearable sharing update',
    changes: { sharingStatus: 'SHARED_WITH_CLINIC' },
    success: true,
    failureReason: null,
    createdAt: '2026-06-12T07:45:00.000Z',
    updatedAt: '2026-06-12T07:45:00.000Z',
    deletedAt: null
  },
  {
    id: 'demo-history-blocked-local',
    timestamp: '2026-06-12T08:12:00.000Z',
    userId: patientDemoUser.id,
    sessionId: null,
    action: 'READ',
    resourceType: 'DOCUMENT',
    resourceId: demoDocuments[0]!.id,
    accessSource: 'WEB_APP',
    organizationId: demoOrganizationId,
    clinicId: demoClinicId,
    profileId: demoProfile.id,
    ip: '127.0.0.1',
    userAgent: 'Local demo',
    device: null,
    browser: null,
    os: null,
    location: null,
    description: 'Demo blocked access attempt',
    changes: null,
    success: false,
    failureReason: 'Document does not belong to the active profile',
    createdAt: '2026-06-12T08:12:00.000Z',
    updatedAt: '2026-06-12T08:12:00.000Z',
    deletedAt: null
  }
] satisfies History[];

export const demoMembers = [demoMember, patientDemoMember];
export const demoUsers = [demoUser, patientDemoUser];
