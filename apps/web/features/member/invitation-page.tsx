'use client';

import { useCurrentUser } from '../auth/use-current-user';
import { useProfileById } from '../profile/use-profile-by-id';
import { useAcceptInvitation } from './use-accept-invitation';
import { useInvitationByToken } from './use-invitation-by-token';
import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2, P } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const InvitationPage = ({ token }: { token: string }) => {
  const t = useI18n();
  const invitationQuery = useInvitationByToken(token);
  const profileQuery = useProfileById(invitationQuery.data?.profileId ?? undefined);
  const acceptInvitation = useAcceptInvitation();
  const currentUserQuery = useCurrentUser();
  const router = useRouter();

  if (!token) {
    return (
      <div className='flex h-full w-full items-center justify-center'>
        <P>{t('member.invalidInvitationToken')}</P>
      </div>
    );
  }

  if (invitationQuery.isFetching || profileQuery.isFetching || currentUserQuery.isFetching) {
    return (
      <div className='flex h-full w-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <>
      <H2>
        {t('member.invitationTitle', {
          firstName: profileQuery.data?.firstName || '',
          lastName: profileQuery.data?.lastName || ''
        })}
      </H2>

      {currentUserQuery.data && (
        <>
          {t('member.alreadyLoggedIn', { name: currentUserQuery.data.name })}
          <div className='flex gap-2 mt-8'>
            <Button
              disabled={acceptInvitation.isPending}
              onClick={async () => {
                await acceptInvitation.mutateAsync({ token });
                router.push('/profiles');
              }}
            >
              {acceptInvitation.isPending
                ? t('member.invitation.buttons.accepting')
                : t('member.invitation.buttons.accept')}
            </Button>
            <Button variant='outline' onClick={() => router.push('/')}>
              {t('member.invitation.buttons.ignore')}
            </Button>
          </div>
        </>
      )}

      {!currentUserQuery.data && (
        <>
          <P>{t('member.createAccountMessage')}</P>
          <Button className='mt-8' onClick={() => router.push('/register')}>
            {t('member.invitation.buttons.createAccount')}
          </Button>
        </>
      )}
    </>
  );
};
