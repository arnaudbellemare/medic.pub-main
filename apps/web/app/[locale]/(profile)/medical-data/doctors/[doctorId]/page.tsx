import { UpdateDoctorPage } from '@/features/doctor/update-doctor-page';

export default async function Page({ params }: { params: Promise<{ doctorId: string }> }) {
  const { doctorId } = await params;

  return <UpdateDoctorPage doctorId={doctorId} />;
}
