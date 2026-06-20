'use client';

import { InvitationForm } from './invitation-form';
import { useCreateInvitation } from './use-create-invitation';
import { useI18n } from '@/locales/client';
import { Card } from '@repo/ui/components/card';
import { H3 } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const CreateInvitationPage = () => {
  const t = useI18n();
  const createInvitation = useCreateInvitation();
  const router = useRouter();

  return (
    <>
      <H3 className='mb-5'>{t('member.createTitle')}</H3>
      <Card className='p-6 shadow-none'>
        <InvitationForm
          onSubmit={async (values) => {
            await createInvitation.mutateAsync({
              ...values
            });
            router.push('/members');
          }}
        />
      </Card>
    </>
  );
};
