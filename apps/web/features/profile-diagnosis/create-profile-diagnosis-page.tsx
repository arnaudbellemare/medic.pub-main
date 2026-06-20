'use client';

import { ProfileDiagnosisForm } from './profile-diagnosis-form';
import { useCreateProfileDiagnosis } from './use-create-profile-diagnosis';
import { useI18n } from '@/locales/client';
import { H3 } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const CreateProfileDiagnosisPage = () => {
  const t = useI18n();
  const createProfileDiagnosis = useCreateProfileDiagnosis();
  const router = useRouter();

  return (
    <>
      <H3 className='mb-8'>{t('profileDiagnosis.createTitle')}</H3>
      <ProfileDiagnosisForm
        onSubmit={async (values) => {
          await createProfileDiagnosis.mutateAsync(values);
          router.push('/medical-data/diagnosis');
        }}
      />
    </>
  );
};
