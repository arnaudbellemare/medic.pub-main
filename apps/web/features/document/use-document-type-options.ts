import { useI18n } from '@/locales/client';

export const useDocumentTypeOptions = () => {
  const t = useI18n();
  return [
    { value: 'INSURANCE', label: t('document.types.INSURANCE') },
    { value: 'PRESCRIPTION', label: t('document.types.PRESCRIPTION') },
    { value: 'LAB_RESULT', label: t('document.types.LAB_RESULT') },
    { value: 'DISCHARGE_SUMMARY', label: t('document.types.DISCHARGE_SUMMARY') },
    { value: 'CONSENT_FORMS', label: t('document.types.CONSENT_FORMS') },
    { value: 'MEDICAL_HISTORY', label: t('document.types.MEDICAL_HISTORY') },
    { value: 'PROGRESS_NOTES', label: t('document.types.PROGRESS_NOTES') },
    { value: 'DIAGNOSES', label: t('document.types.DIAGNOSES') },
    { value: 'OPERATIVE_REPORTS', label: t('document.types.OPERATIVE_REPORTS') },
    { value: 'ADMISSION_NOTES', label: t('document.types.ADMISSION_NOTES') },
    { value: 'ADVANCE_DIRECTIVES', label: t('document.types.ADVANCE_DIRECTIVES') },
    { value: 'CLINICAL_NOTES', label: t('document.types.CLINICAL_NOTES') },
    { value: 'FINANCIAL_INFORMATION', label: t('document.types.FINANCIAL_INFORMATION') },
    { value: 'IDENTIFICATION_INFORMATION', label: t('document.types.IDENTIFICATION_INFORMATION') },
    { value: 'PATIENT_EOBS', label: t('document.types.PATIENT_EOBS') },
    { value: 'REFERRALS', label: t('document.types.REFERRALS') },
    { value: 'ADMINISTRATIVE_RECORDS', label: t('document.types.ADMINISTRATIVE_RECORDS') },
    { value: 'ALLERGIES', label: t('document.types.ALLERGIES') },
    { value: 'FAMILY_HISTORY', label: t('document.types.FAMILY_HISTORY') },
    { value: 'MEDICATION_RECORDS', label: t('document.types.MEDICATION_RECORDS') },
    { value: 'PATIENT_INFORMATION_FORM', label: t('document.types.PATIENT_INFORMATION_FORM') },
    { value: 'TREATMENT_HISTORY', label: t('document.types.TREATMENT_HISTORY') },
    { value: 'OTHER', label: t('document.types.OTHER') }
  ];
};
