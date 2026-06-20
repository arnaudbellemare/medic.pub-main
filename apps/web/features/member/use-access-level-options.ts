import { useI18n } from '@/locales/client';

export const useAccessLevelOptions = () => {
  const t = useI18n();
  const accessLevelOptions = [
    { value: 'NONE', label: t('member.accessLevels.NONE') },
    { value: 'READ', label: t('member.accessLevels.READ') },
    { value: 'WRITE', label: t('member.accessLevels.WRITE') }
  ];

  return accessLevelOptions;
};
