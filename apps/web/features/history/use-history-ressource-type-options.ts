import { useI18n } from '@/locales/client';

export const useHistoryRessourceTypeOptions = () => {
  const t = useI18n();
  return [
    { value: 'PROFILE', label: t('history.resourceTypes.PROFILE') },
    { value: 'DOCUMENT', label: t('history.resourceTypes.DOCUMENT') },
    { value: 'DIAGNOSIS', label: t('history.resourceTypes.DIAGNOSIS') },
    { value: 'APPOINTMENT', label: t('history.resourceTypes.APPOINTMENT') },
    { value: 'DOCTOR', label: t('history.resourceTypes.DOCTOR') },
    { value: 'MEMBER', label: t('history.resourceTypes.MEMBER') },
    { value: 'INVITATION', label: t('history.resourceTypes.INVITATION') },
    { value: 'WEARABLE_CONNECTION', label: t('history.resourceTypes.WEARABLE_CONNECTION') },
    { value: 'WEARABLE_METRIC', label: t('history.resourceTypes.WEARABLE_METRIC') },
    { value: 'OTHER', label: t('history.resourceTypes.OTHER') }
  ];
};
