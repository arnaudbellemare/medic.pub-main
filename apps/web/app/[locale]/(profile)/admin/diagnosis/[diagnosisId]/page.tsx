import { UpdateDiagnosisPage } from '@/features/diagnosis/update-diagnosis-page';

export default async function Page({ params }: { params: Promise<{ diagnosisId: string }> }) {
  const { diagnosisId } = await params;

  return <UpdateDiagnosisPage diagnosisId={diagnosisId} />;
}
