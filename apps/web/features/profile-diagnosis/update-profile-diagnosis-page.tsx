'use client';

import { ProfileDiagnosisForm } from './profile-diagnosis-form';
import { useProfileDiagnosisById } from './use-profile-diagnosis-by-id';
import { useUpdateProfileDiagnosis } from './use-update-profile-diagnosis';
import { useI18n } from '@/locales/client';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3, P } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const UpdateProfileDiagnosisPage = ({ profileDiagnosisId }: { profileDiagnosisId: string }) => {
  const t = useI18n();
  const updateProfileDiagnosisMutation = useUpdateProfileDiagnosis();
  const profileDiagnosisQuery = useProfileDiagnosisById(profileDiagnosisId);
  const router = useRouter();

  if (profileDiagnosisQuery.isFetching) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  const profileDiagnosis = profileDiagnosisQuery.data;

  if (!profileDiagnosis) {
    return (
      <div className='flex h-full items-center justify-center'>
        <P>{t('profileDiagnosis.notFound')}</P>
      </div>
    );
  }

  return (
    <>
      <H3 className='mb-8'>{t('profileDiagnosis.updateTitle')}</H3>
      <ProfileDiagnosisForm
        profileDiagnosis={profileDiagnosis}
        onSubmit={async (values) => {
          await updateProfileDiagnosisMutation.mutateAsync({ ...values, id: profileDiagnosisId });
          router.push('/medical-data/diagnosis');
        }}
      />
    </>
  );
};
