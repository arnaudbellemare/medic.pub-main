import { useI18n } from '@/locales/client';

export const useRelationTypeOptions = () => {
  const t = useI18n();
  return [
    { label: t('member.relationTypes.OWNER'), value: 'OWNER' },
    { label: t('member.relationTypes.FAMILY'), value: 'FAMILY' },
    { label: t('member.relationTypes.FRIEND'), value: 'FRIEND' },
    { label: t('member.relationTypes.DOCTOR'), value: 'DOCTOR' },
    { label: t('member.relationTypes.OTHER'), value: 'OTHER' }
  ];
};
