import { useI18n } from '@/locales/client';

export const useAppointmentTypeOptions = () => {
  const t = useI18n();

  return [
    { value: 'ROUTINE_CHECKUP', label: t('appointment.types.ROUTINE_CHECKUP') },
    { value: 'FOLLOW_UP', label: t('appointment.types.FOLLOW_UP') },
    { value: 'EMERGENCY', label: t('appointment.types.EMERGENCY') },
    { value: 'CONSULTATION', label: t('appointment.types.CONSULTATION') },
    { value: 'PROCEDURE', label: t('appointment.types.PROCEDURE') },
    { value: 'VACCINATION', label: t('appointment.types.VACCINATION') },
    { value: 'THERAPY', label: t('appointment.types.THERAPY') },
    { value: 'OTHER', label: t('appointment.types.OTHER') }
  ];
};
