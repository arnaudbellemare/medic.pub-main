import { useI18n } from '@/locales/client';

export const useDoctorSpecialityOptions = () => {
  const t = useI18n();

  return [
    { value: 'GENERAL_PRACTITIONER', label: t('doctor.specialties.GENERAL_PRACTITIONER') },
    { value: 'CARDIOLOGIST', label: t('doctor.specialties.CARDIOLOGIST') },
    { value: 'DERMATOLOGIST', label: t('doctor.specialties.DERMATOLOGIST') },
    { value: 'ENT_SPECIALIST', label: t('doctor.specialties.ENT_SPECIALIST') },
    { value: 'GYNECOLOGIST', label: t('doctor.specialties.GYNECOLOGIST') },
    { value: 'NEUROSURGEON', label: t('doctor.specialties.NEUROSURGEON') },
    { value: 'ORTHOPEDIC_SURGEON', label: t('doctor.specialties.ORTHOPEDIC_SURGEON') },
    { value: 'PEDIATRICIAN', label: t('doctor.specialties.PEDIATRICIAN') },
    { value: 'PSYCHIATRIST', label: t('doctor.specialties.PSYCHIATRIST') }
  ];
};
