'use client';

import { DiagnosisForm } from './diagnosis-form';
import { useDiagnosisById } from './use-diagnosis-by-id';
import { useUpdateDiagnosis } from './use-update-diagnosis';
import { useI18n } from '@/locales/client';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3, P } from '@repo/ui/components/typography';
import { useRouter } from 'next/navigation';

export const UpdateDiagnosisPage = ({ diagnosisId }: { diagnosisId: string }) => {
  const t = useI18n();
  const updateDiagnosisMutation = useUpdateDiagnosis();
  const diagnosisQuery = useDiagnosisById(diagnosisId);
  const router = useRouter();

  if (diagnosisQuery.isFetching) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  const diagnosis = diagnosisQuery.data;

  if (!diagnosis) {
    return (
      <div className='flex h-full items-center justify-center'>
        <P>{t('diagnosis.notFound')}</P>
      </div>
    );
  }

  return (
    <>
      <H3 className='mb-8'>
        {t('diagnosis.updateTitle')} {diagnosis.name}
      </H3>
      <DiagnosisForm
        diagnosis={diagnosis}
        onSubmit={async (values) => {
          await updateDiagnosisMutation.mutateAsync({ ...values, id: diagnosisId });
          router.push('/admin/diagnosis');
        }}
      />
    </>
  );
};
