'use client';

import { DoctorForm } from './doctor-form';
import { useDoctorById } from './use-doctor-by-id';
import { useUpdateDoctor } from './use-update-doctor';
import { useI18n } from '@/locales/client';
import { Card } from '@repo/ui/components/card';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3, P } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const UpdateDoctorPage = ({ doctorId }: { doctorId: string }) => {
  const t = useI18n();
  const updateDoctorMutation = useUpdateDoctor();
  const doctorQuery = useDoctorById(doctorId);
  const router = useRouter();

  if (doctorQuery.isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  const doctor = doctorQuery.data;

  if (!doctor) {
    return (
      <div className='flex h-full items-center justify-center'>
        <P>{t('doctor.notFound')}</P>
      </div>
    );
  }

  return (
    <>
      <H3 className='mb-8'>
        {t('doctor.updateTitle')} {doctor.firstName} {doctor.lastName}
      </H3>
      <Card className='p-6 shadow-none'>
        <DoctorForm
          doctor={doctor}
          onSubmit={async (values) => {
            await updateDoctorMutation.mutateAsync({ ...values, id: doctorId });
            router.push('/medical-data/doctors');
          }}
        />
      </Card>
    </>
  );
};
