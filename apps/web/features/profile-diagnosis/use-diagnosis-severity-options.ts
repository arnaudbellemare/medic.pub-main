import { useI18n } from '@/locales/client';

export const useDiagnosisSeverityOptions = () => {
  const t = useI18n();
  return [
    { value: 'MILD', label: t('profileDiagnosis.severities.MILD') },
    { value: 'MODERATE', label: t('profileDiagnosis.severities.MODERATE') },
    { value: 'SEVERE', label: t('profileDiagnosis.severities.SEVERE') },
    { value: 'LIFE_THREATENING', label: t('profileDiagnosis.severities.LIFE_THREATENING') }
  ];
};
