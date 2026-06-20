'use client';

import { AppointmentForm } from './appointment-form';
import { useCreateAppointment } from './use-create-appointment';
import { useI18n } from '@/locales/client';
import { H3 } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const CreateAppointmentPage = () => {
  const t = useI18n();
  const createAppointment = useCreateAppointment();
  const router = useRouter();

  return (
    <>
      <H3 className='mb-8'>{t('appointment.createTitle')}</H3>
      <AppointmentForm
        onSubmit={async (values) => {
          await createAppointment.mutateAsync(values);
          router.push('/medical-data/appointments');
        }}
      />
    </>
  );
};
