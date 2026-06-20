'use client';

import { useDocuments } from '../document/use-documents';
import { useHistories } from '../history/use-histories';
import { useCurrentMember } from '../member/use-current-member';
import { useMembers } from '../member/use-members';
import { useWearableConnections } from '../wearable/use-wearable-connections';
import { MedicClinicalDetail, MedicMetric, MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import type { History, Member } from '@repo/database/schema';
import {
  Clock,
  Database,
  Eye,
  FileKey,
  FileText,
  LockKeyhole,
  ShieldCheck,
  UserCheck,
  Users,
  Watch
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

const formatAccessTime = (value?: string | null) => {
  if (!value) return 'Time unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return date.toLocaleString('en-CA', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getPermissionSummary = (member?: Member | null) => {
  if (!member) return 'No active permission record loaded';

  const writableAreas = [
    member.documentAccessLevel === 'WRITE' ? 'documents' : null,
    member.appointmentAccessLevel === 'WRITE' ? 'appointments' : null,
    member.profileAccessLevel === 'WRITE' ? 'profile' : null,
    member.memberAccessLevel === 'WRITE' ? 'helpers' : null
  ].filter(Boolean);

  if (writableAreas.length === 0) {
    return 'Read-only access for this profile';
  }

  return `Can manage ${writableAreas.join(', ')}`;
};

export const SecurityPrivacyPage = () => {
  const currentMemberQuery = useCurrentMember();
  const membersQuery = useMembers();
  const documentsQuery = useDocuments();
  const historiesQuery = useHistories();
  const wearableConnectionsQuery = useWearableConnections();

  const isLoading =
    currentMemberQuery.isFetching ||
    membersQuery.isFetching ||
    documentsQuery.isFetching ||
    historiesQuery.isFetching ||
    wearableConnectionsQuery.isFetching;

  const currentMember = currentMemberQuery.data;
  const members = membersQuery.data ?? [];
  const documents = documentsQuery.data ?? [];
  const histories = useMemo(
    () =>
      (historiesQuery.data ?? [])
        .slice()
        .sort((a, b) => new Date(b.timestamp || '').getTime() - new Date(a.timestamp || '').getTime()),
    [historiesQuery.data]
  );
  const wearableConnections = wearableConnectionsQuery.data ?? [];
  const sharedWearables = wearableConnections.filter((connection) => connection.sharingStatus === 'SHARED_WITH_CLINIC');
  const successfulReads = histories.filter((history) => history.success && history.action === 'READ');
  const failedAttempts = histories.filter((history) => !history.success);

  const activeProtections = [
    {
      title: 'Profile-scoped access',
      detail: 'Documents, appointments, diagnoses, history, wearable data, and device imports are queried through the current profile boundary.',
      status: 'Active'
    },
    {
      title: 'Role and permission checks',
      detail: 'Patient, family, assistant, clinician, and admin access levels decide which records and actions are visible.',
      status: 'Active'
    },
    {
      title: 'Private file access',
      detail: 'File opening goes through access checks and signed file URLs instead of exposing raw storage paths directly.',
      status: 'Active'
    },
    {
      title: 'Audit trail',
      detail: 'Reads, writes, deletes, sharing changes, and failed access attempts can be recorded against the patient profile.',
      status: 'Active'
    },
    {
      title: 'Wearable consent boundary',
      detail: 'Professionals only see wearable sources the patient has shared with the clinic.',
      status: 'Active'
    }
  ];

  const productionChecklist = [
    'Private object storage bucket policy verified',
    'Expiring signed URLs only for files',
    'Database backups encrypted and restore-tested',
    'Malware scanning hook enabled for uploads',
    'Rate limiting and request logging enabled without PHI leaks',
    'Incident response, retention, backup, and vendor policies approved',
    'Security regression tests run in CI'
  ];

  if (isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <H2>Security & privacy</H2>
            <Badge variant='green'>Patient trust center</Badge>
          </div>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>
            Medic.pub is designed to keep personal and medical information private through profile boundaries,
            permissions, private file access, and audit history. No software can promise zero risk, so this page shows
            what is protected and what must be verified before production.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button asChild variant='secondary' size='sm'>
            <Link href='/history'>
              <Clock className='size-4' />
              Access history
            </Link>
          </Button>
          <Button asChild variant='outline' size='sm'>
            <Link href='/members'>
              <Users className='size-4' />
              Trusted access
            </Link>
          </Button>
        </div>
      </div>

      <div className='grid gap-3 md:grid-cols-4'>
        <MedicMetric icon={FileText} label='Protected documents' value={documents.length} />
        <MedicMetric icon={Users} label='Profile members' value={members.length} />
        <MedicMetric icon={Watch} label='Wearables shared' value={sharedWearables.length} />
        <MedicMetric icon={Eye} label='Recent reads' value={successfulReads.length} />
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[660px] xl:grid-cols-[280px_minmax(0,1fr)_390px]'>
          <aside className='border-b border-border bg-muted/10 p-4 xl:border-b-0 xl:border-r'>
            <div className='flex items-center gap-2 text-base font-semibold'>
              <LockKeyhole className='size-4' />
              Your current access
            </div>
            <p className='mt-1 text-sm text-muted-foreground'>{getPermissionSummary(currentMember)}</p>

            <div className='mt-4 space-y-2'>
              <PermissionLine label='Documents' value={currentMember?.documentAccessLevel} />
              <PermissionLine label='Appointments' value={currentMember?.appointmentAccessLevel} />
              <PermissionLine label='Medical history' value={currentMember?.historyAccessLevel} />
              <PermissionLine label='Profile' value={currentMember?.profileAccessLevel} />
              <PermissionLine label='Helpers' value={currentMember?.memberAccessLevel} />
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-3 text-sm'>
              <div className='font-medium'>Important truth</div>
              <p className='mt-1 text-muted-foreground'>
                Security is a system of controls, monitoring, and response. The product should explain what is protected,
                log access, and avoid making absolute promises.
              </p>
            </div>
          </aside>

          <section className='border-b border-border xl:border-b-0 xl:border-r'>
            <div className='border-b border-border p-4'>
              <div className='font-medium'>Active protections</div>
              <div className='mt-1 text-sm text-muted-foreground'>
                Controls already represented in the product and data model.
              </div>
            </div>
            <div>
              {activeProtections.map((item) => (
                <MedicWorklistRow key={item.title} className='grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_72px] md:items-center'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-2 font-medium'>
                      <ShieldCheck className='size-4 shrink-0 text-primary' />
                      {item.title}
                    </div>
                    <p className='mt-1 text-sm text-muted-foreground'>{item.detail}</p>
                  </div>
                  <MedicStatusBadge variant='green' className='h-7 w-fit justify-self-start rounded-md px-2.5 text-xs md:justify-self-end'>
                    {item.status}
                  </MedicStatusBadge>
                </MedicWorklistRow>
              ))}
            </div>

            <div className='border-t border-border p-4'>
              <div className='font-medium'>Recent access</div>
              <div className='mt-1 text-sm text-muted-foreground'>
                Last profile events visible to this account. Full details remain in access history.
              </div>
              <div className='mt-3 space-y-2'>
                {histories.slice(0, 5).map((history) => (
                  <AccessRow key={history.id} history={history} />
                ))}
                {histories.length === 0 && (
                  <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
                    No access history is available for this view yet.
                  </div>
                )}
              </div>
            </div>
          </section>

          <aside className='bg-muted/10 p-4'>
            <div className='space-y-4'>
              <div>
                <div className='flex items-center gap-2 text-base font-semibold'>
                  <Database className='size-4' />
                  Production evidence
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>
                  These items should be documented and verified before clinics trust real patient data at scale.
                </p>
              </div>

              <div className='rounded-lg border border-border bg-card p-3'>
                <div className='text-sm font-medium'>Required checks</div>
                <div className='mt-3 space-y-2'>
                  {productionChecklist.map((item) => (
                    <div key={item} className='flex items-start gap-2 text-sm'>
                      <FileKey className='mt-0.5 size-4 shrink-0 text-primary' />
                      <span className='text-muted-foreground'>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className='grid gap-3'>
                <MedicClinicalDetail label='Failed access attempts' value={`${failedAttempts.length} recorded`} />
                <MedicClinicalDetail label='Wearable sharing' value={`${sharedWearables.length} source(s) shared with clinic`} />
                <MedicClinicalDetail label='Patient documents' value={`${documents.length} file record(s) protected by profile access`} />
              </div>

              <div className='rounded-lg border border-border bg-card p-3 text-sm'>
                <div className='flex items-center gap-2 font-medium'>
                  <UserCheck className='size-4 text-primary' />
                  Patient control
                </div>
                <p className='mt-2 text-muted-foreground'>
                  Patients should be able to review helpers, wearable sharing, document sources, and access history from
                  one place. This page is the starting point for that trust workflow.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};

const PermissionLine = ({ label, value }: { label: string; value?: string | null }) => (
  <div className='flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm'>
    <span className='text-muted-foreground'>{label}</span>
    <MedicStatusBadge variant={value === 'WRITE' ? 'green' : value === 'READ' ? 'outline' : 'secondary'}>
      {value ?? 'NONE'}
    </MedicStatusBadge>
  </div>
);

const AccessRow = ({ history }: { history: History }) => (
  <div className='rounded-lg border border-border bg-card p-3 text-sm'>
    <div className='flex flex-wrap items-center gap-2'>
      <MedicStatusBadge variant={history.success ? 'outline' : 'destructive'}>
        {history.success ? 'Allowed' : 'Blocked'}
      </MedicStatusBadge>
      <span className='font-medium'>{history.action}</span>
      <span className='text-muted-foreground'>{history.resourceType.replaceAll('_', ' ').toLowerCase()}</span>
    </div>
    <div className='mt-1 text-muted-foreground'>{formatAccessTime(history.timestamp)}</div>
  </div>
);
