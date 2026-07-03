'use client';

import { Sidebar } from '../../components/sidebar';
import { useCurrentProfile } from './use-current-profile';
import { ChangeLocale } from '@/components/change-locale';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { BellAlertIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { Small } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import { redirect } from 'next/navigation';
import React, { PropsWithChildren } from 'react';

export const ProfileLayout = ({ children }: PropsWithChildren) => {
  const currentUserQuery = useCurrentUser();
  const currentProfileQuery = useCurrentProfile();

  if (!currentUserQuery.data && !currentUserQuery.isFetching) {
    return redirect('/login');
  }

  if (!currentUserQuery.data?.selectedProfileId && !currentUserQuery.isFetching) {
    return redirect('/profiles');
  }

  if (!currentProfileQuery?.data && !currentProfileQuery.isFetching) {
    return redirect('/onboarding');
  }

  return (
    <div className='flex h-full min-h-dvh w-full flex-col bg-background md:h-dvh md:flex-row'>
      <Sidebar />
      <div className='flex-1 overflow-y-auto'>
        <div className='sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur md:px-6'>
          <Small className='hidden text-muted-foreground md:block'>Dashboard / Clinical workspace</Small>

          <div className='flex w-full flex-row-reverse items-center justify-between gap-4 md:w-fit md:flex-row md:justify-start'>
            <div className='items-center gap-2 hidden'>
              <BellAlertIcon className='text-muted-foreground h-6 w-6' />
              <Small className='text-muted-foreground hidden md:block'>Notifications</Small>
            </div>
            {currentUserQuery?.data && (
              <>
                <div className='flex items-center gap-2'>
                  <div className='flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.04)]'>
                    <Small className='flex items-center gap-2 font-medium text-muted-foreground'>
                      <UserCircleIcon className='h-4 w-4 text-primary' />
                      {currentUserQuery.data.email}
                    </Small>
                  </div>

                  {/* <ChevronDownIcon className='h-4 w-4' /> */}
                </div>
              </>
            )}

            <ChangeLocale />
          </div>
        </div>
        {currentUserQuery.isFetching ||
        currentProfileQuery.isFetching ||
        currentProfileQuery.isRefetching ||
        currentUserQuery.isRefetching ? (
          <div className='flex h-full w-full items-center justify-center'>
            <LoadingSpinner />
          </div>
        ) : (
          <div className={cn('mx-auto w-full max-w-[1720px] px-4 pb-28 pt-7 md:px-6 md:pb-7')}>
            {children}
          </div>
        )}
      </div>
    </div>
  );
};
