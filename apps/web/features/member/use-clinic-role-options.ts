import { useI18n } from '@/locales/client';

export const useClinicRoleOptions = () => {
  const t = useI18n();

  return [
    { label: t('member.clinicRoles.ADMIN'), value: 'ADMIN' },
    { label: t('member.clinicRoles.DOCTOR'), value: 'DOCTOR' },
    { label: t('member.clinicRoles.NURSE'), value: 'NURSE' },
    { label: t('member.clinicRoles.RECEPTIONIST'), value: 'RECEPTIONIST' },
    { label: t('member.clinicRoles.PATIENT'), value: 'PATIENT' },
    { label: t('member.clinicRoles.FINANCE'), value: 'FINANCE' },
    { label: t('member.clinicRoles.STOCK_MANAGER'), value: 'STOCK_MANAGER' },
    { label: t('member.clinicRoles.TECHNICIAN'), value: 'TECHNICIAN' }
  ];
};
