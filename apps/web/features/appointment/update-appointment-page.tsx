'use client';

import { AppointmentForm } from './appointment-form';
import { useAppointmentById } from './use-appointment-by-id';
import { useUpdateAppointment } from './use-update-appointment';
import { useI18n } from '@/locales/client';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3, P } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const UpdateAppointmentPage = ({ appointmentId }: { appointmentId: string }) => {
  const t = useI18n();
  const updateAppointmentMutation = useUpdateAppointment();
  const appointmentQuery = useAppointmentById(appointmentId);
  const router = useRouter();

  if (appointmentQuery.isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  const appointment = appointmentQuery.data;

  if (!appointment) {
    return (
      <div className='flex h-full items-center justify-center'>
        <P>{t('appointment.notFound')}</P>
      </div>
    );
  }

  return (
    <>
      <H3 className='mb-8'>
        {t('appointment.updateTitle')} {appointment.title}
      </H3>
      <AppointmentForm
        appointment={appointment}
        onSubmit={async (values) => {
          await updateAppointmentMutation.mutateAsync({ ...values, id: appointmentId });
          router.push('/medical-data/appointments');
        }}
      />
    </>
  );
};
