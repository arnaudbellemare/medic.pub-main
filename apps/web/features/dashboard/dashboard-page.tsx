'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useDoctors } from '../doctor/use-doctors';
import { useDocuments } from '../document/use-documents';
import { useCurrentMember } from '../member/use-current-member';
import { useProfileDiagnoses } from '../profile-diagnosis/use-profile-diagnoses';
import { MedicStatusBadge } from '@/components/medic-design-system';
import { useCurrentProfile } from '@/features/profile/use-current-profile';
import { RoleBasedDashboard } from '@/features/workflows/role-based-dashboard';
import { useI18n } from '@/locales/client';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { format } from 'date-fns';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  ClipboardList,
  FileUpIcon,
  Search,
  Stethoscope,
  ShieldCheck
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const DashboardPage = () => {
  const t = useI18n();
  const profileQuery = useCurrentProfile();
  const documentsQuery = useDocuments();
  const appointmentsQuery = useAppointments();
  const diagnosesQuery = useProfileDiagnoses();
  const doctorsQuery = useDoctors();
  const currentMemberQuery = useCurrentMember();

  if (
    profileQuery.isFetching ||
    documentsQuery.isFetching ||
    appointmentsQuery.isFetching ||
    diagnosesQuery.isFetching ||
    doctorsQuery.isFetching ||
    currentMemberQuery.isFetching
  ) {
    return (
      <div className='flex items-center justify-center h-full'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!profileQuery.data) {
    return null;
  }

  const profile = profileQuery.data;
  const userName = `${profile.firstName} ${profile.lastName}`;

  const upcomingAppointments = (appointmentsQuery.data ?? [])
    .filter((appointment) => appointment.startDate)
    .sort((a, b) => new Date(a.startDate ?? 0).getTime() - new Date(b.startDate ?? 0).getTime())
    .slice(0, 4);
  const recentDocuments = (documentsQuery.data ?? [])
    .slice()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 5);
  const recentDiagnoses = (diagnosesQuery.data ?? [])
    .slice()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 4);
  const patientRecordRows = [
    {
      key: 'documents',
      title: t('dashboard.documents'),
      detail: `${recentDocuments.length} recent, ${documentsQuery.data?.length ?? 0} total`,
      href: '/documents',
      icon: FileUpIcon,
      hidden: currentMemberQuery.data?.documentAccessLevel === 'NONE'
    },
    {
      key: 'appointments',
      title: t('dashboard.sections.yourAppointments'),
      detail: upcomingAppointments[0]
        ? `${upcomingAppointments[0].title} · ${format(new Date(upcomingAppointments[0].startDate ?? upcomingAppointments[0].createdAt), 'dd/MM/yyyy')}`
        : t('dashboard.workspace.noUpcomingAppointments'),
      href: '/medical-data/appointments',
      icon: Calendar,
      hidden: currentMemberQuery.data?.appointmentAccessLevel === 'NONE'
    },
    {
      key: 'diagnoses',
      title: t('dashboard.sections.yourDiagnoses'),
      detail: recentDiagnoses[0]?.diagnosis?.name ?? t('dashboard.workspace.noDiagnoses'),
      href: '/medical-data/diagnosis',
      icon: Stethoscope,
      hidden: currentMemberQuery.data?.diagnosisAccessLevel === 'NONE'
    }
  ].filter((item) => !item.hidden);
  const demoPathItems: { label: string; icon: LucideIcon }[] = [
    { label: 'Patient profile', icon: ClipboardList },
    { label: 'Clinical Inbox review', icon: ClipboardList },
    { label: 'Timeline and portal transparency', icon: Search }
  ];

  return (
    <div className='medic-dashboard flex w-full flex-col gap-6'>
      <section className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
        <div className='min-w-0'>
          <div className='mb-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
            <span>Dashboard</span>
            <span aria-hidden='true'>/</span>
            <span className='font-medium text-foreground'>{userName}</span>
            <span aria-hidden='true'>/</span>
            <span>{currentMemberQuery.data?.clinicRole?.replaceAll('_', ' ').toLowerCase() ?? t('dashboard.workspace.fallbackRole')}</span>
          </div>
          <h1 className='text-4xl font-semibold tracking-tight text-balance'>Patient operations</h1>
          <p className='mt-2 max-w-2xl text-base text-pretty text-muted-foreground'>
            Manage queues, records, imports, documents, and patient-facing transparency from one workspace.
          </p>
        </div>
        {currentMemberQuery.data?.documentAccessLevel !== 'NONE' && (
          <Button asChild className='h-11 rounded-lg px-5'>
            <Link href='/documents/create'>
              <FileUpIcon aria-hidden='true' className='size-4' />
              {t('dashboard.workspace.upload')}
            </Link>
          </Button>
        )}
      </section>

      <RoleBasedDashboard />

      <section className='medic-dashboard-lanes space-y-5'>
        <div className='flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <h2 className='text-2xl font-semibold tracking-tight'>Patient record lanes</h2>
            <p className='mt-1 max-w-2xl text-sm text-muted-foreground'>
              Open the same patient context from documents, appointments, diagnoses, or timeline evidence.
            </p>
          </div>
          <MedicStatusBadge variant='outline'>{patientRecordRows.length} visible</MedicStatusBadge>
        </div>

        <div className='medic-dashboard-lane-layout grid gap-5'>
          <div className='medic-dashboard-record-grid grid gap-4'>
            {patientRecordRows.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className='medic-dashboard-record-card group rounded-lg border border-border bg-card p-4 shadow-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                <div className='flex items-start justify-between gap-3'>
                  <span className='flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-foreground'>
                    <item.icon aria-hidden='true' className='size-4' />
                  </span>
                  <ArrowRight aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
                </div>
                <div className='mt-5'>
                  <h3 className='line-clamp-1 text-lg font-semibold tracking-tight'>{item.title}</h3>
                  <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className='medic-dashboard-demo-card rounded-lg border border-border bg-card p-4 shadow-sm'>
            <div className='flex items-center gap-2'>
              <ShieldCheck aria-hidden='true' className='size-5 text-primary' />
              <h3 className='text-lg font-semibold tracking-tight'>Demo path</h3>
            </div>
            <p className='mt-1 text-sm text-pretty text-muted-foreground'>
              Use this path for development testing and clinic presentations.
            </p>
            <div className='mt-5 space-y-3 text-sm'>
              {demoPathItems.map(({ label, icon: Icon }) => (
                <div key={label} className='flex items-center gap-3 rounded-lg border border-border bg-muted/25 px-3 py-2'>
                  <Icon aria-hidden='true' className='size-4 text-muted-foreground' />
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className='mt-5 grid gap-2'>
              <Button asChild className='w-full justify-start'>
                <Link href='/clinical-inbox'>Open Clinical Inbox</Link>
              </Button>
              <Button asChild variant='outline' className='w-full justify-start'>
                <Link href='/portal/ai-activity'>Open AI activity</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
