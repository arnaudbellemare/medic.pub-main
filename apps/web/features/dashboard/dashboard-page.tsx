'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useDoctors } from '../doctor/use-doctors';
import { useDocuments } from '../document/use-documents';
import { useCurrentMember } from '../member/use-current-member';
import { useProfileDiagnoses } from '../profile-diagnosis/use-profile-diagnoses';
import { MedicStatusBadge } from '@/components/medic-design-system';
import { useCurrentProfile } from '@/features/profile/use-current-profile';
import { useI18n } from '@/locales/client';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ClipboardList,
  FileText,
  FileUpIcon,
  HeartPulse,
  Inbox,
  PackageSearch,
  RadioTower,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
  Watch
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

type RouteCard = {
  key: string;
  title: string;
  detail: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  hidden?: boolean;
};

const formatDate = (value?: string | Date | null) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : format(date, 'dd/MM/yyyy');
};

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
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!profileQuery.data) {
    return null;
  }

  const profile = profileQuery.data;
  const currentMember = currentMemberQuery.data;
  const role = currentMember?.clinicRole ?? 'DOCTOR';
  const userName = `${profile.firstName} ${profile.lastName}`.trim() || 'Current patient';
  const documents = documentsQuery.data ?? [];
  const diagnoses = diagnosesQuery.data ?? [];
  const doctors = doctorsQuery.data ?? [];
  const appointments = appointmentsQuery.data ?? [];
  const upcomingAppointments = appointments
    .filter((appointment) => appointment.startDate)
    .sort((a, b) => new Date(a.startDate ?? 0).getTime() - new Date(b.startDate ?? 0).getTime())
    .slice(0, 4);
  const recentDocuments = documents
    .slice()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 5);
  const recentDiagnoses = diagnoses
    .slice()
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 4);
  const activeDiagnoses = diagnoses.filter((diagnosis) => diagnosis.isActive);

  const recordCards: RouteCard[] = [
    {
      key: 'documents',
      title: t('dashboard.documents'),
      detail: `${recentDocuments.length} recent, ${documents.length} total`,
      href: '/documents',
      icon: FileText,
      badge: 'Real document library',
      hidden: currentMember?.documentAccessLevel === 'NONE'
    },
    {
      key: 'clinical-inbox',
      title: 'Clinical inbox',
      detail: 'Review imports, unsigned notes, document evidence, and stock tasks.',
      href: '/clinical-inbox',
      icon: Inbox,
      badge: 'Work queue',
      hidden:
        currentMember?.clinicRole === 'PATIENT' ||
        (currentMember?.documentAccessLevel === 'NONE' &&
          currentMember?.diagnosisAccessLevel === 'NONE' &&
          currentMember?.appointmentAccessLevel === 'NONE' &&
          currentMember?.profileAccessLevel === 'NONE')
    },
    {
      key: 'appointments',
      title: t('dashboard.sections.yourAppointments'),
      detail: upcomingAppointments[0]
        ? `${upcomingAppointments[0].title} · ${formatDate(upcomingAppointments[0].startDate ?? upcomingAppointments[0].createdAt)}`
        : t('dashboard.workspace.noUpcomingAppointments'),
      href: '/medical-data/appointments',
      icon: Calendar,
      badge: 'Scheduling',
      hidden: currentMember?.clinicRole === 'PATIENT' || currentMember?.appointmentAccessLevel === 'NONE'
    },
    {
      key: 'diagnoses',
      title: t('dashboard.sections.yourDiagnoses'),
      detail: recentDiagnoses[0]?.diagnosis?.name ?? t('dashboard.workspace.noDiagnoses'),
      href: '/medical-data/diagnosis',
      icon: Stethoscope,
      badge: 'Problem list',
      hidden: currentMember?.clinicRole === 'PATIENT' || currentMember?.diagnosisAccessLevel === 'NONE'
    },
    {
      key: 'portal',
      title: 'Patient portal',
      detail: 'Patient-facing health record, timeline, wearables, and transparency tools.',
      href: '/portal',
      icon: HeartPulse,
      badge: 'Patient view',
      hidden: currentMember?.profileAccessLevel === 'NONE'
    },
    {
      key: 'wearables',
      title: 'Wearables',
      detail: 'Connected source review for patient device data and health signals.',
      href: role === 'PATIENT' ? '/portal/wearables' : '/medical-data/wearables',
      icon: Watch,
      badge: 'Device data',
      hidden: currentMember?.profileAccessLevel === 'NONE'
    },
    {
      key: 'stock',
      title: 'Stock / pharmacy',
      detail: 'Inventory, pharmacy readiness, reorder signals, and audit-safe stock tasks.',
      href: '/stock-pharmacy',
      icon: PackageSearch,
      badge: 'Operations',
      hidden:
        !currentMember?.clinicRole ||
        !['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(currentMember.clinicRole)
    },
    {
      key: 'billing',
      title: 'Billing / Odoo',
      detail: 'Billing workflow, reimbursement planning, and Odoo integration surface.',
      href: '/billing-odoo',
      icon: ShieldCheck,
      badge: 'Finance',
      hidden: !currentMember?.clinicRole || !['ADMIN', 'FINANCE'].includes(currentMember.clinicRole)
    }
  ].filter((item) => !item.hidden);

  const inboxItems: RouteCard[] = [
    {
      key: 'lab-pdf',
      title: 'Lab PDF uploaded',
      detail: 'Match patient and review the extracted summary.',
      href: '/clinical-inbox',
      icon: FileText,
      badge: 'Needs review',
      hidden: currentMember?.documentAccessLevel === 'NONE'
    },
    {
      key: 'ecg-import',
      title: 'ECG device import',
      detail: 'Confirm source file and parsed values before filing to timeline.',
      href: '/medical-data/device-imports',
      icon: RadioTower,
      badge: 'Parsed',
      hidden: currentMember?.clinicRole === 'PATIENT'
    },
    {
      key: 'visit-prep',
      title: 'Consultation prep',
      detail: 'Prepare brief from documents, diagnoses, device imports, and portal context.',
      href: '/medical-data/timeline',
      icon: ClipboardList,
      badge: 'Upcoming',
      hidden: currentMember?.clinicRole === 'PATIENT'
    },
    {
      key: 'patient-security',
      title: 'Portal security review',
      detail: 'Inspect access transparency and patient sharing controls.',
      href: '/portal/security',
      icon: ShieldCheck,
      badge: 'Privacy',
      hidden: currentMember?.profileAccessLevel === 'NONE'
    }
  ].filter((item) => !item.hidden);

  const demoPathItems: RouteCard[] = [
    { key: 'profiles', title: 'Patient profile', detail: 'Pick or edit the active patient context.', href: '/profiles', icon: Users },
    { key: 'documents', title: 'Documents', detail: 'Upload, inspect, and classify patient files.', href: '/documents', icon: FileText },
    { key: 'inbox', title: 'Clinical Inbox review', detail: 'Review queues using the same worklist UI.', href: '/clinical-inbox', icon: Inbox },
    { key: 'timeline', title: 'Timeline and portal transparency', detail: 'Show evidence trail and patient-facing views.', href: '/medical-data/timeline', icon: Search }
  ];

  return (
    <main className='medic-dashboard flex w-full flex-col gap-6'>
      <section className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
        <div className='min-w-0'>
          <div className='mb-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
            <span>Dashboard</span>
            <span aria-hidden='true'>/</span>
            <span className='font-medium text-foreground'>{userName}</span>
            <span aria-hidden='true'>/</span>
            <span>{role.replaceAll('_', ' ').toLowerCase()}</span>
          </div>
          <h1 className='text-4xl font-semibold tracking-tight text-balance'>Patient operations</h1>
          <p className='mt-2 max-w-2xl text-base text-pretty text-muted-foreground'>
            Manage queues, records, imports, documents, and patient-facing transparency from one Medic workspace.
          </p>
        </div>
        {currentMember?.documentAccessLevel !== 'NONE' && (
          <Button asChild className='h-11 rounded-lg px-5'>
            <Link href='/documents/create'>
              <FileUpIcon aria-hidden='true' className='size-4' />
              {t('dashboard.workspace.upload')}
            </Link>
          </Button>
        )}
      </section>

      <section className='medic-dashboard-record-grid'>
        <MetricCard icon={FileText} label='Documents' value={documents.length} />
        <MetricCard icon={AlertTriangle} label='Active problems' value={activeDiagnoses.length} tone='amber' />
        <MetricCard icon={Calendar} label='Upcoming visits' value={upcomingAppointments.length} />
        <MetricCard icon={Stethoscope} label='Care team' value={doctors.length} />
      </section>

      <section className='medic-dashboard-lane-layout'>
        <div className='medic-dashboard-worklist'>
          <div className='medic-dashboard-list-head'>
            <div>
              <div className='font-medium'>Work queue</div>
              <div className='text-sm text-muted-foreground'>Same pattern as Clinical Inbox, scoped to this dashboard.</div>
            </div>
            <Badge variant='secondary' className='tabular-nums'>
              {inboxItems.length} visible
            </Badge>
          </div>
          <div className='divide-y divide-border'>
            {inboxItems.map((item) => (
              <DashboardRow key={item.key} item={item} />
            ))}
          </div>
        </div>

        <div className='medic-dashboard-demo-card rounded-lg border border-border bg-card p-4 shadow-sm'>
          <div className='flex items-center gap-2'>
            <ShieldCheck aria-hidden='true' className='size-5 text-primary' />
            <h2 className='text-lg font-semibold tracking-tight'>Demo path</h2>
          </div>
          <p className='mt-1 text-sm text-pretty text-muted-foreground'>
            Real routes for testing the app flow: profile, documents, inbox, timeline, and portal transparency.
          </p>
          <div className='mt-5 space-y-3 text-sm'>
            {demoPathItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className='group flex items-center gap-3 rounded-lg border border-border bg-muted/25 px-3 py-2 transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                <item.icon aria-hidden='true' className='size-4 text-muted-foreground transition-colors group-hover:text-primary' />
                <span className='min-w-0 flex-1 truncate'>{item.title}</span>
                <ArrowRight aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className='medic-dashboard-lanes space-y-5'>
        <div className='flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <h2 className='text-2xl font-semibold tracking-tight'>Patient record lanes</h2>
            <p className='mt-1 max-w-2xl text-sm text-muted-foreground'>
              Real dashboard entry points using the same UI language as Documents and Clinical Inbox.
            </p>
          </div>
          <MedicStatusBadge variant='outline'>{recordCards.length} visible</MedicStatusBadge>
        </div>

        <div className='medic-dashboard-record-grid'>
          {recordCards.map((item) => (
            <RouteCard key={item.key} item={item} />
          ))}
        </div>
      </section>
    </main>
  );
};

const MetricCard = ({
  icon: Icon,
  label,
  value,
  tone = 'default'
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: 'default' | 'amber';
}) => (
  <div className='medic-dashboard-metric'>
    <div>
      <div className='text-sm font-medium leading-5 text-muted-foreground'>{label}</div>
      <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
    </div>
    <span className={cn('medic-dashboard-metric-icon', tone === 'amber' && 'is-amber')}>
      <Icon aria-hidden='true' className='size-4' />
    </span>
  </div>
);

const DashboardRow = ({ item }: { item: RouteCard }) => (
  <Link href={item.href} className='medic-dashboard-row group'>
    <div className='min-w-0'>
      <div className='flex min-w-0 items-center gap-2'>
        <item.icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
        <span className='truncate font-medium'>{item.title}</span>
      </div>
      <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
      {item.badge ? (
        <div className='mt-3'>
          <Badge variant='outline'>{item.badge}</Badge>
        </div>
      ) : null}
    </div>
    <ArrowRight aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5' />
  </Link>
);

const RouteCard = ({ item }: { item: RouteCard }) => (
  <Link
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
      {item.badge ? (
        <div className='mt-3'>
          <Badge variant='outline'>{item.badge}</Badge>
        </div>
      ) : null}
    </div>
  </Link>
);
