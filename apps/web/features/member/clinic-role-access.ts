import type { AccessLevel, ClinicRole } from '@repo/database/schema';

export type MemberAccessPreset = {
  documentAccessLevel: AccessLevel;
  doctorAccessLevel: AccessLevel;
  diagnosisAccessLevel: AccessLevel;
  appointmentAccessLevel: AccessLevel;
  profileAccessLevel: AccessLevel;
  historyAccessLevel: AccessLevel;
  memberAccessLevel: AccessLevel;
};

export const clinicRoleAccessPresets = {
  ADMIN: {
    documentAccessLevel: 'WRITE',
    doctorAccessLevel: 'WRITE',
    diagnosisAccessLevel: 'WRITE',
    appointmentAccessLevel: 'WRITE',
    profileAccessLevel: 'WRITE',
    historyAccessLevel: 'WRITE',
    memberAccessLevel: 'WRITE'
  },
  DOCTOR: {
    documentAccessLevel: 'WRITE',
    doctorAccessLevel: 'WRITE',
    diagnosisAccessLevel: 'WRITE',
    appointmentAccessLevel: 'WRITE',
    profileAccessLevel: 'READ',
    historyAccessLevel: 'WRITE',
    memberAccessLevel: 'READ'
  },
  NURSE: {
    documentAccessLevel: 'WRITE',
    doctorAccessLevel: 'READ',
    diagnosisAccessLevel: 'WRITE',
    appointmentAccessLevel: 'WRITE',
    profileAccessLevel: 'READ',
    historyAccessLevel: 'WRITE',
    memberAccessLevel: 'READ'
  },
  RECEPTIONIST: {
    documentAccessLevel: 'READ',
    doctorAccessLevel: 'READ',
    diagnosisAccessLevel: 'NONE',
    appointmentAccessLevel: 'WRITE',
    profileAccessLevel: 'READ',
    historyAccessLevel: 'READ',
    memberAccessLevel: 'NONE'
  },
  PATIENT: {
    documentAccessLevel: 'READ',
    doctorAccessLevel: 'READ',
    diagnosisAccessLevel: 'READ',
    appointmentAccessLevel: 'READ',
    profileAccessLevel: 'READ',
    historyAccessLevel: 'READ',
    memberAccessLevel: 'NONE'
  },
  FINANCE: {
    documentAccessLevel: 'READ',
    doctorAccessLevel: 'NONE',
    diagnosisAccessLevel: 'NONE',
    appointmentAccessLevel: 'READ',
    profileAccessLevel: 'READ',
    historyAccessLevel: 'NONE',
    memberAccessLevel: 'NONE'
  },
  STOCK_MANAGER: {
    documentAccessLevel: 'NONE',
    doctorAccessLevel: 'NONE',
    diagnosisAccessLevel: 'NONE',
    appointmentAccessLevel: 'NONE',
    profileAccessLevel: 'NONE',
    historyAccessLevel: 'NONE',
    memberAccessLevel: 'NONE'
  },
  TECHNICIAN: {
    documentAccessLevel: 'READ',
    doctorAccessLevel: 'READ',
    diagnosisAccessLevel: 'READ',
    appointmentAccessLevel: 'READ',
    profileAccessLevel: 'READ',
    historyAccessLevel: 'READ',
    memberAccessLevel: 'NONE'
  }
} as const satisfies Record<ClinicRole, MemberAccessPreset>;
