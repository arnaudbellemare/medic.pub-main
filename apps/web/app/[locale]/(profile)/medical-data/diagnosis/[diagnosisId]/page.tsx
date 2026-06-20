import { UpdateProfileDiagnosisPage } from '@/features/profile-diagnosis/update-profile-diagnosis-page';

export default async function Page({ params }: { params: Promise<{ diagnosisId: string }> }) {
  const { diagnosisId } = await params;

  return <UpdateProfileDiagnosisPage profileDiagnosisId={diagnosisId} />;
}
