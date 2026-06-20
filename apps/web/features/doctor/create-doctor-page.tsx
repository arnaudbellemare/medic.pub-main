'use client';

import { DoctorForm } from './doctor-form';
import { useCreateDoctor } from './use-create-doctor';
import { useI18n } from '@/locales/client';
import { Card } from '@repo/ui/components/card';
import { H3 } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const CreateDoctorPage = () => {
  const t = useI18n();
  const createDoctor = useCreateDoctor();
  const router = useRouter();

  return (
    <>
      <H3 className='mb-5'>{t('doctor.createTitle')}</H3>
      <Card className='p-6 shadow-none'>
        <DoctorForm
          onSubmit={async (values) => {
            await createDoctor.mutateAsync(values);
            router.push('/medical-data/doctors');
          }}
        />
      </Card>
    </>
  );
};
