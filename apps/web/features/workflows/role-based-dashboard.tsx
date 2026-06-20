'use client';

import { useClinicalSessions } from '../clinical-session/use-clinical-sessions';
import { useDeviceImports } from '../device/use-device-imports';
import { useDeviceReviewQueue } from '../device/use-device-review-queue';
import { useDocuments } from '../document/use-documents';
import { useCurrentMember } from '../member/use-current-member';
import { useStockItems } from '../stock/use-stock-items';
import { MedicStatusBadge } from '@/components/medic-design-system';
import { useAppointments } from '@/features/appointment/use-appointments';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  AlertTriangle,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FileClock,
  MoreVertical,
  PackageSearch,
  Stethoscope
} from 'lucide-react';
import Link from 'next/link';

const roleFocus: Record<string, string> = {
  ADMIN: 'Clear the review queue, confirm audit trail, and make sure the next consultations are ready.',
  DOCTOR: 'Start with unsigned notes, new imports, and the patient timeline before consultation.',
  NURSE: 'Prepare the patient file, confirm imports, and surface missing documents before the doctor opens the chart.',
  RECEPTIONIST: 'Keep appointments, patient profiles, and family access ready before the visit.',
  PATIENT: 'Review approved documents, upcoming appointments, and family profile access.',
  FINANCE: 'Check billing handoff readiness without touching clinical-only work.',
  STOCK_MANAGER: 'Resolve low-stock alerts before clinical work is blocked.',
  TECHNICIAN: 'Match device exports to the right patient and flag duplicates or failed imports.'
};

export const RoleBasedDashboard = () => {
  const currentMemberQuery = useCurrentMember();
  const sessionsQuery = useClinicalSessions();
  const documentsQuery = useDocuments();
  const appointmentsQuery = useAppointments();
  const importsQuery = useDeviceImports();
  const deviceQueueQuery = useDeviceReviewQueue();
  const stockItemsQuery = useStockItems();

  const role = currentMemberQuery.data?.clinicRole ?? 'PATIENT';
  const openSessions = sessionsQuery.data?.filter((session) => session.status !== 'SIGNED').length ?? 0;
  const unsignedNotes = sessionsQuery.data?.filter((session) => session.status === 'NEEDS_REVIEW').length ?? 0;
  const reviewImports = deviceQueueQuery.data?.length ?? 0;
  const recentlyImported = importsQuery.data?.filter((deviceImport) => deviceImport.status === 'IMPORTED').length ?? 0;
  const matchedImports = importsQuery.data?.filter((deviceImport) => deviceImport.status === 'MATCHED').length ?? 0;
  const documentsPendingApproval =
    documentsQuery.data?.filter((document) => ['LAB_RESULT', 'PRESCRIPTION', 'OTHER'].includes(document.type)).length ??
    0;
  const upcomingAppointments =
    appointmentsQuery.data?.filter(
      (appointment) => new Date(appointment.startDate ?? appointment.createdAt) >= new Date()
    ).length ?? 0;
  const lowStock = stockItemsQuery.data?.filter((item) => item.quantityOnHand <= item.reorderPoint).length ?? 0;

  const workItems = [
    {
      href: '/medical-data/consultations',
      label: 'Open sessions',
      detail: `${unsignedNotes} unsigned notes need clinical review`,
      source: 'Clinical notes and consultation workflow',
      count: openSessions,
      icon: <Stethoscope className='h-4 w-4' />,
      status: openSessions > 0 ? 'Draft' : 'Ready',
      owner: 'Care team',
      date: 'Today',
      hidden: currentMemberQuery.data?.diagnosisAccessLevel === 'NONE' || role === 'PATIENT'
    },
    {
      href: '/medical-data/device-imports',
      label: 'Needs review',
      detail: 'Match patient, duplicate, approve, or reject',
      source: 'Device imports and uploaded exports',
      count: reviewImports,
      icon: <ClipboardList className='h-4 w-4' />,
      status: reviewImports > 0 ? 'Active' : 'Clear',
      owner: 'Technician',
      date: 'Today',
      hidden: currentMemberQuery.data?.profileAccessLevel === 'NONE' || role === 'PATIENT'
    },
    {
      href: '/medical-data/device-imports',
      label: 'Recently imported',
      detail: 'Confirmed device results',
      source: 'Device interoperability registry',
      count: recentlyImported + matchedImports,
      icon: <ClipboardCheck className='h-4 w-4' />,
      status: 'Filed',
      owner: 'Device desk',
      date: 'This week',
      hidden: currentMemberQuery.data?.profileAccessLevel === 'NONE'
    },
    {
      href: '/medical-data/appointments',
      label: 'Upcoming consultations',
      detail: 'Visits that need prep',
      source: 'Appointment schedule',
      count: upcomingAppointments,
      icon: <CalendarClock className='h-4 w-4' />,
      status: upcomingAppointments > 0 ? 'Scheduled' : 'Clear',
      owner: 'Reception',
      date: 'Next visit',
      hidden: currentMemberQuery.data?.appointmentAccessLevel === 'NONE'
    },
    {
      href: '/documents',
      label: 'Documents pending approval',
      detail: 'Files to review before sharing',
      source: 'Patient documents and clinic uploads',
      count: documentsPendingApproval,
      icon: <FileClock className='h-4 w-4' />,
      status: documentsPendingApproval > 0 ? 'Review' : 'Filed',
      owner: 'Records',
      date: 'Latest files',
      hidden: currentMemberQuery.data?.documentAccessLevel === 'NONE'
    },
    {
      href: '/stock-pharmacy',
      label: 'Stock alerts',
      detail: 'Low-stock clinical supplies',
      source: 'Stock and pharmacy inventory',
      count: lowStock,
      icon: <PackageSearch className='h-4 w-4' />,
      status: lowStock > 0 ? 'Active' : 'Ready',
      owner: 'Operations',
      date: 'Live',
      hidden: !['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(role)
    }
  ];

  const visibleWorkItems = workItems.filter((item) => !item.hidden);
  const attentionCount = visibleWorkItems.reduce((total, item) => total + (item.count > 0 ? item.count : 0), 0);

  return (
    <section className='space-y-5'>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <h2 className='text-3xl font-semibold tracking-tight text-balance'>Clinical workspace</h2>
            {attentionCount > 0 ? (
              <Badge variant='yellow' className='gap-1 rounded-md'>
                <AlertTriangle aria-hidden='true' className='size-3.5' />
                <span className='tabular-nums'>{attentionCount}</span> open
              </Badge>
            ) : null}
          </div>
          <p className='mt-2 max-w-2xl text-base text-pretty text-muted-foreground'>
            {roleFocus[role] ?? roleFocus.PATIENT}
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button asChild variant='outline'>
            <Link href='/medical-data/timeline'>Evidence timeline</Link>
          </Button>
          <Button asChild>
            <Link href={role === 'PATIENT' ? '/portal' : '/clinical-inbox'}>Open main queue</Link>
          </Button>
        </div>
      </div>

      {visibleWorkItems.length > 0 ? (
        <div className='grid gap-5 md:grid-cols-2 2xl:grid-cols-3'>
          {visibleWorkItems.map((item) => (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              className='group flex min-h-[232px] flex-col rounded-xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_10px_26px_rgba(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            >
              <div className='flex items-start justify-between gap-4'>
                <div className='min-w-0'>
                  <h3 className='truncate text-xl font-semibold tracking-tight'>{item.label}</h3>
                  <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.source}</p>
                </div>
                <MoreVertical aria-hidden='true' className='size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground' />
              </div>

              <div className='mt-4 flex flex-wrap gap-2'>
                <MedicStatusBadge variant={item.status === 'Active' || item.status === 'Review' ? 'green' : 'outline'}>
                  {item.status}
                </MedicStatusBadge>
                <MedicStatusBadge variant={item.count > 0 ? 'yellow' : 'outline'}>
                  <span className='tabular-nums'>{item.count}</span> item{item.count === 1 ? '' : 's'}
                </MedicStatusBadge>
              </div>

              <div className='mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground'>
                <span className='inline-flex items-center gap-2'>
                  <span className='text-foreground'>{item.icon}</span>
                  {item.detail}
                </span>
                <span aria-hidden='true'>·</span>
                <span>{item.date}</span>
              </div>

              <div className='mt-auto pt-5'>
                <div className='border-t border-border pt-4'>
                  <div className='flex items-center justify-between gap-3 text-sm'>
                    <span className='inline-flex min-w-0 items-center gap-2 text-muted-foreground'>
                      <span className='flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-[10px] font-semibold text-background'>
                        {item.owner.slice(0, 1)}
                      </span>
                      <span className='truncate'>{item.owner}</span>
                    </span>
                    <span className='font-medium text-muted-foreground'>
                      Workspace: <span className='text-foreground'>Medic.pub</span>
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className='rounded-xl border border-border bg-card p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.06)]'>
          <p className='text-sm font-medium'>No visible queues for this role.</p>
          <p className='mt-1 text-sm text-muted-foreground'>Ask an administrator to review profile permissions if this looks wrong.</p>
        </div>
      )}
    </section>
  );
};
