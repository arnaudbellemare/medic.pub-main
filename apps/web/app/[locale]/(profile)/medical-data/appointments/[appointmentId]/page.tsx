import { UpdateAppointmentPage } from '@/features/appointment/update-appointment-page';

export default async function Page({ params }: { params: Promise<{ appointmentId: string }> }) {
  const { appointmentId } = await params;

  return <UpdateAppointmentPage appointmentId={appointmentId} />;
}
