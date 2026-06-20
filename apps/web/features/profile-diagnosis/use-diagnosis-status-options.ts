import { useI18n } from '@/locales/client';

export const useDiagnosisStatusOptions = () => {
  const t = useI18n();
  return [
    { value: 'ACTIVE', label: t('profileDiagnosis.statuses.ACTIVE') },
    { value: 'CHRONIC', label: t('profileDiagnosis.statuses.CHRONIC') },
    { value: 'REMISSION', label: t('profileDiagnosis.statuses.REMISSION') },
    { value: 'CURED', label: t('profileDiagnosis.statuses.CURED') },
    { value: 'MANAGED', label: t('profileDiagnosis.statuses.MANAGED') },
    { value: 'UNKNOWN', label: t('profileDiagnosis.statuses.UNKNOWN') }
  ];
};
