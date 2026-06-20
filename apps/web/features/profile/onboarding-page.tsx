'use client';

import { useSelectProfile } from './use-select-profile';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { ProfileForm } from '@/features/profile/profile-form';
import { useCreateProfile } from '@/features/profile/use-create-profile';
import { orpc } from '@/lib/orpc';
import { useI18n } from '@/locales/client';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2, P } from '@repo/ui/components/typography';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export const OnboardingPage = () => {
  const t = useI18n();
  const userQuery = useCurrentUser();
  const createProfileMutation = useCreateProfile();
  const router = useRouter();
  const queryClient = useQueryClient();
  const selectProfileMutation = useSelectProfile();

  useEffect(() => {
    if (!userQuery.data && !userQuery.isFetching) {
      router.push('/login');
    }
  }, [userQuery, router]);

  return (
    <div className='flex flex-col items-center justify-center gap-5'>
      {userQuery.isFetching ? (
        <LoadingSpinner />
      ) : (
        <>
          <H2 className='mb-0 text-3xl font-bold text-gray-800'>{t('profile.onboardingTitle')}</H2>
          <P className='mb-12 text-gray-600'>{t('profile.subtitle')}</P>
          <div className='w-full'>
            <ProfileForm
              onSubmit={async (values) => {
                const result = await createProfileMutation.mutateAsync(values);

                await selectProfileMutation.mutateAsync({ id: result.id! });

                await queryClient.invalidateQueries(orpc.profile.getAll.queryOptions());
                await queryClient.invalidateQueries(orpc.profile.getCurrentProfile.queryOptions());

                router.push('/dashboard');
              }}
            />
          </div>
        </>
      )}
    </div>
  );
};
