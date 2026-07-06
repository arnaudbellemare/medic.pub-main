'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useDocuments } from '../document/use-documents';
import { useCurrentMember } from '../member/use-current-member';
import { useProfileDiagnoses } from '../profile-diagnosis/use-profile-diagnoses';
import { useCurrentProfile } from '../profile/use-current-profile';
import { useWearableConnections } from '../wearable/use-wearable-connections';
import { useWearableMetrics } from '../wearable/use-wearable-metrics';
import { MedicPanel, MedicStatusBadge } from '@/components/medic-design-system';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  FileText,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Watch
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type PortalView = 'overview' | 'documents' | 'appointments' | 'history' | 'wearables' | 'security' | 'ai' | 'helpers';
type PriorityItem = {
  id: string;
  title: string;
  detail: string;
  icon: LucideIcon;
  view?: PortalView;
  href?: string;
  actionLabel?: string;
};

const formatPortalDate = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy HH:mm');
};

const formatPortalTime = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'HH:mm');
};

const sectionTitles: Record<PortalView, string> = {
  overview: 'Personal record',
  documents: 'Documents shared with you',
  appointments: 'Upcoming appointments',
  history: 'Health history',
  wearables: 'Wearable sharing',
  security: 'Security and privacy',
  ai: 'AI activity',
  helpers: 'Family and helpers'
};

export const PatientPortalPage = () => {
  const [selectedView, setSelectedView] = useState<PortalView>('overview');
  const profileQuery = useCurrentProfile();
  const memberQuery = useCurrentMember();
  const documentsQuery = useDocuments();
  const appointmentsQuery = useAppointments();
  const diagnosesQuery = useProfileDiagnoses();
  const wearableConnectionsQuery = useWearableConnections();
  const wearableMetricsQuery = useWearableMetrics();

  const isLoading =
    profileQuery.isFetching ||
    memberQuery.isFetching ||
    documentsQuery.isFetching ||
    appointmentsQuery.isFetching ||
    diagnosesQuery.isFetching ||
    wearableConnectionsQuery.isFetching ||
    wearableMetricsQuery.isFetching;

  const documents = documentsQuery.data ?? [];
  const appointments = useMemo(
    () =>
      (appointmentsQuery.data ?? [])
        .slice()
        .sort((a, b) => new Date(a.startDate || '').getTime() - new Date(b.startDate || '').getTime()),
    [appointmentsQuery.data]
  );
  const upcomingAppointments = appointments.filter((appointment) => {
    const date = new Date(appointment.startDate ?? appointment.createdAt ?? '');
    return !Number.isNaN(date.getTime()) && date.getTime() >= Date.now();
  });
  const diagnoses = diagnosesQuery.data ?? [];
  const activeDiagnoses = diagnoses.filter((diagnosis) => diagnosis.isActive);
  const wearableConnections = wearableConnectionsQuery.data ?? [];
  const wearableMetrics = wearableMetricsQuery.data ?? [];
  const sharedWearables = wearableConnections.filter((connection) => connection.sharingStatus === 'SHARED_WITH_CLINIC');
  const profile = profileQuery.data;
  const member = memberQuery.data;
  const patientName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : 'Current profile';
  const canManageHelpers = member?.memberAccessLevel === 'WRITE';
  const isPatientSurface = member?.clinicRole === 'PATIENT';

  const views = [
    { key: 'overview' as const, label: 'Overview', count: 0, icon: UserRound },
    { key: 'documents' as const, label: 'Documents', count: documents.length, icon: FileText },
    { key: 'appointments' as const, label: 'Appointments', count: upcomingAppointments.length, icon: Calendar },
    { key: 'history' as const, label: 'History', count: activeDiagnoses.length, icon: HeartPulse },
    { key: 'wearables' as const, label: 'Wearables', count: wearableConnections.length, icon: Watch },
    { key: 'security' as const, label: 'Security', count: 0, icon: ShieldCheck },
    { key: 'ai' as const, label: 'AI activity', count: 0, icon: Sparkles },
    { key: 'helpers' as const, label: 'Helpers', count: canManageHelpers ? 1 : 0, icon: Users }
  ];

  const priorityItems = (
    [
      documents.length > 0
        ? {
            id: 'documents',
            title: 'Review shared documents',
            detail: `${Math.min(documents.length, 4)} recent document${documents.length === 1 ? '' : 's'} available`,
            icon: FileText,
            view: 'documents',
            actionLabel: 'Review'
          }
        : null,
      upcomingAppointments.length > 0
        ? {
            id: 'appointments',
            title: 'Prepare for next appointment',
            detail: `${upcomingAppointments[0]?.title ?? 'Upcoming appointment'} - ${formatPortalDate(
              upcomingAppointments[0]?.startDate
            )}`,
            icon: Calendar,
            view: 'appointments',
            actionLabel: 'Prepare'
          }
        : null,
      wearableConnections.length > 0
        ? {
            id: 'wearables',
            title: 'Review wearable sharing',
            detail: `${sharedWearables.length} of ${wearableConnections.length} source${
              wearableConnections.length === 1 ? '' : 's'
            } shared with clinic`,
            icon: Watch,
            view: 'wearables',
            actionLabel: 'Review'
          }
        : null,
      {
        id: 'security',
        title: 'Review privacy settings',
        detail: 'See who can access this profile and what is shared.',
        icon: ShieldCheck,
        view: 'security',
        actionLabel: 'Open'
      }
    ] as Array<PriorityItem | null>
  ).filter((item): item is PriorityItem => Boolean(item));

  if (isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-[1560px] space-y-4'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <H2>Patient dashboard</H2>
            <Badge variant={isPatientSurface ? 'green' : 'outline'}>
              {isPatientSurface ? 'Patient-only access' : 'Patient view preview'}
            </Badge>
          </div>
          <p className='mt-2 max-w-2xl text-sm text-pretty text-muted-foreground'>
            {patientName} can manage documents, appointments, wearables, AI transparency, and trusted helper access
            without clinic operations tools.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button asChild variant='secondary' size='sm'>
            <Link href='/documents'>
              <FileText className='size-4' />
              Documents
            </Link>
          </Button>
          <Button asChild variant='outline' size='sm'>
            <Link href='/portal/security'>
              <ShieldCheck className='size-4' />
              Security
            </Link>
          </Button>
        </div>
      </div>

      <PatientHomeSnapshot
        patientName={patientName}
        activeDiagnosisCount={activeDiagnoses.length}
        documentCount={documents.length}
        onSelectView={setSelectedView}
        sharedWearableCount={sharedWearables.length}
        upcomingAppointment={upcomingAppointments[0]}
        wearableConnectionCount={wearableConnections.length}
        wearableMetrics={wearableMetrics}
      />

      <MedicPanel className='overflow-hidden'>
        <div className='grid lg:grid-cols-[220px_minmax(0,1fr)_320px]'>
          <aside className='border-b border-border bg-muted/10 p-3 lg:border-b-0 lg:border-r'>
            <div className='mb-2 px-2 text-xs font-semibold uppercase text-muted-foreground'>My medic.pub</div>
            <div className='grid gap-1 sm:grid-cols-2 lg:block lg:space-y-1'>
              {views.map((view) => {
                const Icon = view.icon;
                const active = selectedView === view.key;

                return (
                  <button
                    key={view.key}
                    type='button'
                    aria-pressed={active}
                    className={cn(
                      'flex min-h-10 w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                      active ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                    )}
                    onClick={() => setSelectedView(view.key)}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Icon className='size-4 shrink-0' />
                      <span className='truncate font-medium'>{view.label}</span>
                    </span>
                    {view.key !== 'overview' ? <span className='text-xs tabular-nums'>{view.count}</span> : null}
                  </button>
                );
              })}
            </div>
            <div className='mt-4 rounded-lg border border-border bg-card/70 p-3 text-xs leading-5 text-muted-foreground'>
              Clinic-only tools stay hidden from patient, family, and assistant access.
            </div>
          </aside>

          <section className='min-w-0'>
            <div className='border-b border-border p-5'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='text-lg font-semibold'>Today</div>
                  <p className='mt-1 text-sm text-muted-foreground'>Personal tasks and shared medical updates.</p>
                </div>
                <Badge variant='outline'>{priorityItems.length} items</Badge>
              </div>
            </div>

            <div className='divide-y divide-border'>
              {priorityItems.map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-2'>
                        <Icon className='size-4 shrink-0 text-primary' />
                        <span className='truncate font-medium'>{item.title}</span>
                      </div>
                      <p className='mt-1 truncate text-sm text-muted-foreground'>{item.detail}</p>
                    </div>
                    <span className='text-sm font-medium text-muted-foreground group-hover:text-foreground'>
                      {item.actionLabel ?? 'Open'}
                    </span>
                  </>
                );
                const className =
                  'group grid w-full gap-3 p-4 text-left transition-colors hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center';

                if (item.view) {
                  return (
                    <button
                      key={item.id}
                      type='button'
                      className={className}
                      onClick={() => setSelectedView(item.view!)}
                    >
                      {content}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href ?? '/portal'}
                    className={className}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>

            <div className='border-t border-border p-5'>
              <div className='mb-3 text-sm font-medium'>{sectionTitles[selectedView]}</div>
              <PortalSection
                selectedView={selectedView}
                profile={profile}
                member={member}
                documents={documents}
                upcomingAppointments={upcomingAppointments}
                activeDiagnoses={activeDiagnoses}
                wearableConnections={wearableConnections}
                canManageHelpers={canManageHelpers}
                onSelectView={setSelectedView}
              />
            </div>
          </section>

          <aside className='border-t border-border bg-muted/10 p-4 lg:border-l lg:border-t-0'>
            <div className='flex items-start gap-3'>
              <ShieldCheck className='mt-0.5 size-4 shrink-0' />
              <div>
                <div className='font-semibold'>User-only access</div>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  Patient, family, and medical assistant users can help manage this profile without professional clinic
                  operations access.
                </p>
              </div>
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-4'>
              <div className='text-lg font-semibold'>{patientName}</div>
              <div className='mt-1 text-xs font-medium uppercase text-muted-foreground'>{member?.relationType ?? 'Profile access'}</div>
              <div className='mt-4 space-y-2'>
                <PermissionLine label='Documents' value={member?.documentAccessLevel} />
                <PermissionLine label='Appointments' value={member?.appointmentAccessLevel} />
                <PermissionLine label='Profile' value={member?.profileAccessLevel} />
                <PermissionLine label='Helpers' value={member?.memberAccessLevel} />
              </div>
            </div>

            <div className='mt-4 space-y-2'>
              <PatientAction href='/documents' icon={FileText} label='Shared documents' primary />
              <PatientAction href='/portal/wearables' icon={Watch} label='Manage wearables' />
              <PatientAction href='/portal/security' icon={ShieldCheck} label='Security center' />
              <PatientAction href='/portal/ai-activity' icon={Sparkles} label='AI activity' />
              {canManageHelpers ? <PatientAction href='/members' icon={Users} label='Manage helpers' /> : null}
            </div>
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};

const PortalSection = ({
  selectedView,
  profile,
  member,
  documents,
  upcomingAppointments,
  activeDiagnoses,
  wearableConnections,
  canManageHelpers,
  onSelectView
}: {
  selectedView: PortalView;
  profile: ReturnType<typeof useCurrentProfile>['data'];
  member: ReturnType<typeof useCurrentMember>['data'];
  documents: NonNullable<ReturnType<typeof useDocuments>['data']>;
  upcomingAppointments: NonNullable<ReturnType<typeof useAppointments>['data']>;
  activeDiagnoses: NonNullable<ReturnType<typeof useProfileDiagnoses>['data']>;
  wearableConnections: NonNullable<ReturnType<typeof useWearableConnections>['data']>;
  canManageHelpers: boolean;
  onSelectView: (view: PortalView) => void;
}) => {
  if (selectedView === 'documents') {
    return (
      <SectionRows emptyActionHref='/documents' emptyActionLabel='Open documents' emptyLabel='No documents shared yet.'>
        {documents.slice(0, 5).map((document) => (
          <PortalRow key={document.id} icon={FileText} title={document.title} detail={document.description || document.type} />
        ))}
      </SectionRows>
    );
  }

  if (selectedView === 'appointments') {
    return (
      <SectionRows
        emptyActionLabel='Review record'
        emptyLabel='No upcoming appointments.'
        onEmptyAction={() => onSelectView('overview')}
      >
        {upcomingAppointments.slice(0, 5).map((appointment) => (
          <PortalRow
            key={appointment.id}
            icon={Calendar}
            title={appointment.title}
            detail={`${formatPortalDate(appointment.startDate)} - ${appointment.status}`}
          />
        ))}
      </SectionRows>
    );
  }

  if (selectedView === 'history') {
    return (
      <SectionRows
        emptyActionHref='/documents'
        emptyActionLabel='Open documents'
        emptyLabel='No active health items recorded.'
      >
        {activeDiagnoses.slice(0, 5).map((diagnosis) => (
          <PortalRow
            key={diagnosis.id}
            icon={HeartPulse}
            title={diagnosis.diagnosis?.name ?? 'Health item'}
            detail={`${diagnosis.status} - ${diagnosis.severity}`}
          />
        ))}
      </SectionRows>
    );
  }

  if (selectedView === 'wearables') {
    return (
      <SectionRows
        emptyActionHref='/portal/wearables'
        emptyActionLabel='Manage wearables'
        emptyLabel='No wearable connected yet.'
      >
        {wearableConnections.slice(0, 5).map((connection) => (
          <PortalRow
            key={connection.id}
            icon={Watch}
            title={connection.displayName}
            detail={`${connection.provider.replaceAll('_', ' ').toLowerCase()} - ${connection.sharingStatus
              .replaceAll('_', ' ')
              .toLowerCase()} - ${connection.status.replaceAll('_', ' ').toLowerCase()}`}
          />
        ))}
      </SectionRows>
    );
  }

  if (selectedView === 'helpers') {
    return (
      <SectionRows>
        <PortalRow
          icon={Users}
          title='Family and medical assistant support'
          detail={
            canManageHelpers
              ? 'Manage who can help with documents, appointments, and profile updates.'
              : 'Helper access is controlled by the profile owner or clinic administrator.'
          }
        />
        <PortalRow
          icon={ShieldCheck}
          title='Patient-only permission boundary'
          detail='Clinical inbox, stock, device import, and doctor administration are not exposed here.'
        />
      </SectionRows>
    );
  }

  if (selectedView === 'security') {
    return (
      <SectionRows>
        <PortalRow
          icon={ShieldCheck}
          title='Access history and privacy controls'
          detail='Review profile permissions, wearable sharing, recent access, and production security checks.'
        />
        <PortalRow
          icon={FileText}
          title='Documents stay profile-scoped'
          detail='Patient uploads and clinic-shared files are separated and protected by profile membership.'
        />
      </SectionRows>
    );
  }

  if (selectedView === 'ai') {
    return (
      <SectionRows>
        <PortalRow
          icon={Sparkles}
          title='AI transparency'
          detail='Review AI suggestions, whether they were approved, and which evidence was involved.'
        />
        <PortalRow
          icon={ShieldCheck}
          title='Human approval boundary'
          detail='AI suggestions do not become evidence until a professional accepts them.'
        />
      </SectionRows>
    );
  }

  return (
    <SectionRows>
      <PortalRow
        icon={UserRound}
        title='Personal information'
        detail={`${profile?.email || 'No email'} - ${profile?.phoneNumber || 'No phone'} - ${
          profile?.dateOfBirth || 'No birth date'
        }`}
      />
      <PortalRow
        icon={CheckCircle2}
        title='Care continuity'
        detail='Documents, visits, wearable sharing, AI transparency, and helper access are organized for the patient.'
      />
      <PortalRow
        icon={ShieldCheck}
        title='Current access'
        detail={`${member?.relationType ?? 'Profile access'} - documents ${member?.documentAccessLevel ?? 'NONE'} - appointments ${
          member?.appointmentAccessLevel ?? 'NONE'
        }`}
      />
    </SectionRows>
  );
};

const PatientHomeSnapshot = ({
  patientName,
  activeDiagnosisCount,
  documentCount,
  onSelectView,
  sharedWearableCount,
  upcomingAppointment,
  wearableConnectionCount,
  wearableMetrics
}: {
  patientName: string;
  activeDiagnosisCount: number;
  documentCount: number;
  onSelectView: (view: PortalView) => void;
  sharedWearableCount: number;
  upcomingAppointment?: NonNullable<ReturnType<typeof useAppointments>['data']>[number];
  wearableConnectionCount: number;
  wearableMetrics: NonNullable<ReturnType<typeof useWearableMetrics>['data']>;
}) => {
  const readyItemCount = [
    documentCount > 0,
    Boolean(upcomingAppointment),
    activeDiagnosisCount > 0,
    wearableConnectionCount > 0
  ].filter(Boolean).length;
  const latestMetrics = wearableMetrics
    .slice()
    .sort((a, b) => new Date(b.measuredOn || '').getTime() - new Date(a.measuredOn || '').getTime())
    .slice(0, 2);
  const notificationItems = [
    documentCount > 0
      ? `${documentCount} shared document${documentCount === 1 ? '' : 's'} available.`
      : 'No new shared documents.',
    upcomingAppointment
      ? `Next visit: ${upcomingAppointment.title} at ${formatPortalDate(upcomingAppointment.startDate)}.`
      : 'No upcoming appointment on this profile.',
    wearableConnectionCount > 0
      ? `${sharedWearableCount} of ${wearableConnectionCount} wearable source${
          wearableConnectionCount === 1 ? '' : 's'
        } shared with clinic.`
      : 'Wearables can be connected from the portal.'
  ];
  const quickTiles = [
    { label: 'My record', detail: 'Profile and permissions', view: 'overview' as const, icon: UserRound },
    {
      label: 'Appointments',
      detail: upcomingAppointment ? formatPortalDate(upcomingAppointment.startDate) : 'No visit scheduled',
      view: 'appointments' as const,
      icon: Calendar
    },
    {
      label: 'Results',
      detail: `${documentCount} shared file${documentCount === 1 ? '' : 's'}`,
      view: 'documents' as const,
      icon: FileText
    },
    {
      label: 'Health history',
      detail: `${activeDiagnosisCount} active item${activeDiagnosisCount === 1 ? '' : 's'}`,
      view: 'history' as const,
      icon: HeartPulse
    },
    {
      label: 'Wearables',
      detail:
        wearableConnectionCount > 0
          ? `${sharedWearableCount}/${wearableConnectionCount} shared`
          : 'Connect a source',
      view: 'wearables' as const,
      icon: Watch
    },
    { label: 'Access', detail: 'Sharing and helpers', view: 'security' as const, icon: ShieldCheck }
  ];

  return (
    <MedicPanel className='overflow-hidden'>
      <div className='grid gap-0 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]'>
        <div className='border-b border-border p-4 md:p-5 lg:border-b-0 lg:border-r'>
          <div className='flex flex-col gap-4 md:flex-row md:items-start md:justify-between'>
            <div>
              <div className='text-sm font-medium text-muted-foreground'>Bonjour, {patientName}</div>
              <h2 className='mt-1 text-2xl font-semibold tracking-tight text-balance'>Your patient hub is ready</h2>
              <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground'>
                Results, appointments, wearable sharing, access controls, and patient-visible updates stay together in
                the portal without exposing clinic operations.
              </p>
            </div>
            <div className='rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm'>
              <div className='flex items-center justify-between gap-4'>
                <span className='text-muted-foreground'>Care packet</span>
                <Badge variant={readyItemCount >= 3 ? 'green' : 'outline'}>{readyItemCount} ready</Badge>
              </div>
              <div className='mt-2 flex items-end gap-2'>
                <span className='text-3xl font-semibold tabular-nums'>{readyItemCount}</span>
                <span className='pb-1 text-sm text-muted-foreground'>/4</span>
              </div>
              <div className='mt-1 text-xs text-muted-foreground'>Documents, visits, history, and wearable sharing.</div>
            </div>
          </div>

          <div className='mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {quickTiles.map((tile) => {
              const Icon = tile.icon;
              const content = (
                <>
                  <div className='flex items-start justify-between gap-3'>
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-primary'>
                      <Icon aria-hidden='true' className='size-4' />
                    </span>
                    <span className='text-xs font-medium text-muted-foreground group-hover:text-foreground'>Open</span>
                  </div>
                  <div className='mt-3 text-sm font-semibold'>{tile.label}</div>
                  <div className='mt-1 text-xs leading-5 text-muted-foreground'>{tile.detail}</div>
                </>
              );
              const className =
                'group rounded-lg border border-border bg-card p-3 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

              return (
                <button
                  key={tile.label}
                  type='button'
                  className={className}
                  onClick={() => onSelectView(tile.view)}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </div>

        <div className='grid gap-3 p-4 md:p-5'>
          <div className='rounded-lg border border-border bg-muted/15 p-4'>
            <div className='flex items-center justify-between gap-3'>
              <div className='flex min-w-0 items-center gap-2'>
                <Calendar className='size-4 shrink-0 text-primary' />
                <div className='truncate text-sm font-semibold'>Next appointment</div>
              </div>
              <Badge variant={upcomingAppointment ? 'green' : 'outline'}>
                {upcomingAppointment?.status?.replaceAll('_', ' ').toLowerCase() ?? 'None'}
              </Badge>
            </div>
            <div className='mt-3 text-xl font-semibold'>{formatPortalTime(upcomingAppointment?.startDate)}</div>
            <div className='mt-1 text-sm text-muted-foreground'>
              {upcomingAppointment
                ? `${upcomingAppointment.title} - ${formatPortalDate(upcomingAppointment.startDate)}`
                : 'No upcoming appointment on this profile.'}
            </div>
            <Button type='button' size='sm' className='mt-4' onClick={() => onSelectView('appointments')}>
              {upcomingAppointment ? 'Prepare visit' : 'View appointments'}
            </Button>
          </div>

          <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-1'>
            <div className='rounded-lg border border-border bg-card p-4'>
              <div className='flex items-center gap-2 text-sm font-semibold'>
                <Bell className='size-4 text-primary' />
                Notifications
              </div>
              <div className='mt-3 grid gap-2 text-sm text-muted-foreground'>
                {notificationItems.slice(0, 2).map((item) => (
                  <div key={item} className='rounded-md border border-border bg-muted/20 p-2'>
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className='rounded-lg border border-border bg-card p-4'>
              <div className='flex items-center gap-2 text-sm font-semibold'>
                <HeartPulse className='size-4 text-primary' />
                Recent vitals
              </div>
              {latestMetrics.length > 0 ? (
                <div className='mt-3 space-y-3 text-sm'>
                  {latestMetrics.map((metric, index) => (
                    <VitalProgress
                      key={`${metric.kind}-${metric.measuredOn}`}
                      label={formatMetricKind(metric.kind)}
                      value={`${metric.value}${metric.unit ? ` ${metric.unit}` : ''}`}
                      width={index === 0 ? '72%' : '55%'}
                      tone={index === 0 ? 'primary' : 'amber'}
                    />
                  ))}
                </div>
              ) : (
                <div className='mt-3 rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground'>
                  No wearable vitals shared yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MedicPanel>
  );
};

const VitalProgress = ({
  label,
  value,
  width,
  tone
}: {
  label: string;
  value: string;
  width: string;
  tone: 'amber' | 'primary';
}) => (
  <div>
    <div className='flex items-center justify-between gap-3'>
      <span className='text-muted-foreground'>{label}</span>
      <span className={cn('font-medium', tone === 'amber' ? 'text-amber-600' : 'text-primary')}>{value}</span>
    </div>
    <div className='mt-2 h-2 overflow-hidden rounded-full bg-muted'>
      <div className={cn('h-full rounded-full', tone === 'amber' ? 'bg-amber-500' : 'bg-primary')} style={{ width }} />
    </div>
  </div>
);

const formatMetricKind = (kind: string) =>
  kind
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const SectionRows = ({
  children,
  emptyActionHref,
  emptyActionLabel,
  emptyLabel,
  onEmptyAction
}: {
  children: React.ReactNode;
  emptyActionHref?: string;
  emptyActionLabel?: string;
  emptyLabel?: string;
  onEmptyAction?: () => void;
}) => {
  const rows = Array.isArray(children) ? children.filter(Boolean) : children;
  const isEmpty = Array.isArray(rows) ? rows.length === 0 : !rows;

  if (isEmpty && emptyLabel) {
    return (
      <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
        <div>{emptyLabel}</div>
        {emptyActionHref ? (
          <Button asChild variant='outline' size='sm' className='mt-3'>
            <Link href={emptyActionHref}>
              {emptyActionLabel ?? 'Open'}
              <ArrowRight className='size-4' />
            </Link>
          </Button>
        ) : onEmptyAction ? (
          <Button type='button' variant='outline' size='sm' className='mt-3' onClick={onEmptyAction}>
            {emptyActionLabel ?? 'Open'}
            <ArrowRight className='size-4' />
          </Button>
        ) : null}
      </div>
    );
  }

  return <div className='grid gap-2'>{rows}</div>;
};

const PortalRow = ({
  icon: Icon,
  title,
  detail
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
}) => (
  <div className='rounded-lg border border-border bg-card/75 p-3 text-sm'>
    <div className='flex min-w-0 items-start gap-3'>
      <Icon className='mt-0.5 size-4 shrink-0 text-primary' />
      <div className='min-w-0'>
        <div className='truncate font-medium'>{title}</div>
        <div className='mt-1 truncate text-muted-foreground'>{detail}</div>
      </div>
    </div>
  </div>
);

const PatientAction = ({
  href,
  icon: Icon,
  label,
  primary
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  primary?: boolean;
}) => (
  <Button asChild variant={primary ? 'default' : 'outline'} className='h-10 w-full justify-start px-3'>
    <Link href={href}>
      <Icon className='size-4' />
      {label}
    </Link>
  </Button>
);

const PermissionLine = ({ label, value }: { label: string; value?: string | null }) => (
  <div className='flex items-center justify-between gap-3 text-sm'>
    <span className='text-muted-foreground'>{label}</span>
    <MedicStatusBadge variant={value === 'WRITE' ? 'green' : value === 'READ' ? 'outline' : 'secondary'}>
      {value ?? 'NONE'}
    </MedicStatusBadge>
  </div>
);
