import { useI18n } from '@/locales/client';

export const useAppointmentStatusOptions = () => {
  const t = useI18n();

  return [
    { value: 'SCHEDULED', label: t('appointment.statuses.SCHEDULED') },
    { value: 'CONFIRMED', label: t('appointment.statuses.CONFIRMED') },
    { value: 'CANCELLED', label: t('appointment.statuses.CANCELLED') },
    { value: 'COMPLETED', label: t('appointment.statuses.COMPLETED') },
    { value: 'NO_SHOW', label: t('appointment.statuses.NO_SHOW') }
  ];
};
