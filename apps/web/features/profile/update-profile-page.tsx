'use client';

import { ProfileForm } from '@/features/profile/profile-form';
import { useProfileById } from '@/features/profile/use-profile-by-id';
import { useUpdateProfile } from '@/features/profile/use-update-profile';
import { useI18n } from '@/locales/client';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2, P } from '@repo/ui/components/typography';

export const UpdateProfilePage = ({ profileId }: { profileId: string }) => {
  const t = useI18n();
  const updateProfileMutation = useUpdateProfile();
  const profileQuery = useProfileById(profileId);

  if (profileQuery.isFetching) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return <div>{t('profile.notFound')}</div>;
  }

  return (
    <>
      <H2 className='mb-0 text-3xl font-bold text-gray-800'>
        {t('profile.updateTitle')} {profileQuery.data.firstName}'s profile
      </H2>
      <P className='mb-12 text-gray-600'>{t('profile.subtitle')}</P>
      <ProfileForm
        profile={profileQuery.data}
        onSubmit={async (values) => {
          await updateProfileMutation.mutateAsync({ ...values, id: profileId });
        }}
      />
    </>
  );
};
