'use client';

import { DiagnosisForm } from './diagnosis-form';
import { useCreateDiagnosis } from './use-create-diagnosis';
import { useI18n } from '@/locales/client';
import { H3 } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const CreateDiagnosisPage = () => {
  const t = useI18n();
  const createDiagnosis = useCreateDiagnosis();
  const router = useRouter();

  return (
    <>
      <H3 className='mb-8'>{t('diagnosis.createTitle')}</H3>
      <DiagnosisForm
        onSubmit={async (values) => {
          await createDiagnosis.mutateAsync(values);
          router.push('/admin/diagnosis');
        }}
      />
    </>
  );
};
