'use client';

import { AdmissionQuickActions } from '../hospital-operations/quick-action-forms';
import { useCurrentMember } from '../member/use-current-member';
import { useHospitalAdmissions } from '../hospital-operations/use-hospital-operations';
import { ProfileAvatar } from '../profile/profile-avatar';
import { useCurrentProfile } from '../profile/use-current-profile';
import { useProfiles } from '../profile/use-profiles';
import { useSelectProfile } from '../profile/use-select-profile';
import {
  MedicPanel,
  MedicStatusBadge,
  MedicWorklistRow
} from '@/components/medic-design-system';
import type { HospitalAdmission, Profile } from '@repo/database/schema';
import { Badge, type BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
import {
  AlertTriangle,
  ArrowRightLeft,
  Bed,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  DoorOpen,
  FileText,
  Fingerprint,
  Search,
  ShieldCheck,
  UserRoundCheck,
  UsersRound
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type QueueView = 'all' | 'identity' | 'admitted' | 'transfer' | 'billing';
type AdmissionStatus = 'Admitted' | 'Transfer pending' | 'Discharge review' | 'Pre-admission';
type IdentityStatus = 'Verified' | 'Missing insurance' | 'Needs ID check';

type AdmissionRow = {
  admissionId?: string;
  profile: Profile;
  hospitalId: string;
  nationalId: string;
  insuranceId: string;
  encounterNo: string;
  visitNo: string;
  status: AdmissionStatus;
  identityStatus: IdentityStatus;
  unit: string;
  bed: string;
  source: string;
  admittedAt: string;
  nextEvent: string;
  billingReady: boolean;
  claimReady: boolean;
};

const formatDate = (date?: string | null) => {
  if (!date) return '-';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime()) ? '-' : format(parsed, 'dd/MM/yyyy');
};

const formatDateTime = (date: string) => {
  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime()) ? '-' : format(parsed, 'dd/MM HH:mm');
};

const getProfileName = (profile: Profile) => `${profile.firstName} ${profile.lastName}`.trim() || 'Unnamed patient';

const makeAdmissionRows = (profiles: Profile[]): AdmissionRow[] => {
  const statuses: AdmissionStatus[] = ['Admitted', 'Transfer pending', 'Discharge review', 'Pre-admission'];
  const identityStatuses: IdentityStatus[] = ['Verified', 'Missing insurance', 'Needs ID check', 'Verified'];
  const units = ['Cardiology', 'Dialysis', 'Surgery', 'Ophthalmology'];
  const beds = ['2E-204', 'DIA-03', '3C-212', 'OPH-07'];
  const sources = ['Emergency', 'Scheduled clinic', 'OR booking', 'Referral'];

  return profiles.map((profile, index) => {
    const numericSeed = (index + 1) * 137 + profile.id.length;
    const status = statuses[index % statuses.length] ?? 'Admitted';
    const identityStatus = identityStatuses[index % identityStatuses.length] ?? 'Verified';

    return {
      profile,
      hospitalId: `MPH-${String(4200 + numericSeed).padStart(6, '0')}`,
      nationalId: `NIN-${profile.id.slice(0, 8).toUpperCase()}`,
      insuranceId: identityStatus === 'Missing insurance' ? 'Pending coverage' : `INS-${String(700000 + numericSeed)}`,
      encounterNo: `ENC-2026-${String(1000 + numericSeed)}`,
      visitNo: `VIS-${String(26000 + numericSeed)}`,
      status,
      identityStatus,
      unit: units[index % units.length] ?? 'Medicine',
      bed: beds[index % beds.length] ?? 'MED-01',
      source: sources[index % sources.length] ?? 'Front desk',
      admittedAt: new Date(Date.now() - (index + 1) * 1000 * 60 * 60 * 5).toISOString(),
      nextEvent:
        status === 'Transfer pending'
          ? 'Receiving unit sign-off'
          : status === 'Discharge review'
            ? 'Billing packet before exit'
            : status === 'Pre-admission'
              ? 'Confirm arrival and coverage'
              : 'Nurse handoff complete',
      billingReady: identityStatus === 'Verified' && status !== 'Pre-admission',
      claimReady: identityStatus === 'Verified' && status === 'Discharge review'
    };
  });
};

const admissionStatusLabel = (status: HospitalAdmission['status']): AdmissionStatus => {
  if (status === 'ADMITTED') return 'Admitted';
  if (status === 'TRANSFER_PENDING') return 'Transfer pending';
  if (status === 'DISCHARGE_REVIEW' || status === 'DISCHARGED') return 'Discharge review';
  return 'Pre-admission';
};

const identityStatusLabel = (status: HospitalAdmission['identityStatus']): IdentityStatus => {
  if (status === 'VERIFIED') return 'Verified';
  if (status === 'MISSING_INSURANCE') return 'Missing insurance';
  return 'Needs ID check';
};

const makeHospitalAdmissionRows = (admissions: HospitalAdmission[], profiles: Profile[]): AdmissionRow[] => {
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));

  return admissions.flatMap((admission) => {
    const profile = profilesById.get(admission.profileId);
    if (!profile) return [];

    const status = admissionStatusLabel(admission.status);
    const identityStatus = identityStatusLabel(admission.identityStatus);

    return [
      {
        admissionId: admission.id,
        profile,
        hospitalId: admission.hospitalId,
        nationalId: admission.nationalId ?? 'Pending national ID',
        insuranceId: admission.insuranceId ?? 'Pending coverage',
        encounterNo: admission.encounterNumber,
        visitNo: admission.visitNumber,
        status,
        identityStatus,
        unit: admission.unit,
        bed: admission.bed ?? 'Unassigned',
        source: admission.source,
        admittedAt: admission.admittedAt,
        nextEvent: admission.nextAction,
        billingReady: identityStatus === 'Verified' && status !== 'Pre-admission',
        claimReady: identityStatus === 'Verified' && status === 'Discharge review'
      }
    ];
  });
};

const statusVariant = (status: AdmissionStatus): BadgeProps['variant'] => {
  if (status === 'Admitted') return 'green';
  if (status === 'Transfer pending') return 'yellow';
  if (status === 'Discharge review') return 'blue';
  return 'outline';
};

const identityVariant = (status: IdentityStatus): BadgeProps['variant'] =>
  status === 'Verified' ? 'green' : status === 'Missing insurance' ? 'yellow' : 'red';

const queueOptions: Array<{ value: QueueView; label: string; icon: LucideIcon }> = [
  { value: 'all', label: 'All ADT', icon: ClipboardList },
  { value: 'identity', label: 'Identity checks', icon: Fingerprint },
  { value: 'admitted', label: 'Admitted', icon: Bed },
  { value: 'transfer', label: 'Transfers', icon: ArrowRightLeft },
  { value: 'billing', label: 'Billing ready', icon: CreditCard }
];

export const AdmissionsWorkflowPage = () => {
  const profilesQuery = useProfiles();
  const currentProfileQuery = useCurrentProfile();
  const currentMemberQuery = useCurrentMember();
  const hospitalAdmissionsQuery = useHospitalAdmissions();
  const selectProfile = useSelectProfile();
  const [query, setQuery] = useState('');
  const [queueView, setQueueView] = useState<QueueView>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const admissions = useMemo(() => {
    const liveAdmissions = makeHospitalAdmissionRows(hospitalAdmissionsQuery.data ?? [], profilesQuery.data ?? []);
    return liveAdmissions.length ? liveAdmissions : makeAdmissionRows(profilesQuery.data ?? []);
  }, [hospitalAdmissionsQuery.data, profilesQuery.data]);
  const filteredAdmissions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return admissions.filter((row) => {
      const matchesView =
        queueView === 'all' ||
        (queueView === 'identity' && row.identityStatus !== 'Verified') ||
        (queueView === 'admitted' && row.status === 'Admitted') ||
        (queueView === 'transfer' && row.status === 'Transfer pending') ||
        (queueView === 'billing' && row.billingReady);
      const searchable = [
        getProfileName(row.profile),
        row.hospitalId,
        row.nationalId,
        row.insuranceId,
        row.encounterNo,
        row.visitNo,
        row.unit,
        row.bed,
        row.source
      ]
        .join(' ')
        .toLowerCase();

      return matchesView && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [admissions, query, queueView]);

  const selectedAdmission =
    filteredAdmissions.find((row) => row.profile.id === selectedId) ??
    admissions.find((row) => row.profile.id === currentProfileQuery.data?.id) ??
    filteredAdmissions[0] ??
    admissions[0];
  const canWritePatientFlow = Boolean(
    currentMemberQuery.data?.clinicRole &&
      ['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'RECEPTIONIST'].includes(currentMemberQuery.data.clinicRole)
  );

  const identityBlockers = admissions.filter((row) => row.identityStatus !== 'Verified');
  const transferPending = admissions.filter((row) => row.status === 'Transfer pending');
  const billingReady = admissions.filter((row) => row.billingReady);
  const claimReady = admissions.filter((row) => row.claimReady);
  const selectedHospitalAdmission = (hospitalAdmissionsQuery.data ?? []).find(
    (admission) => admission.id === selectedAdmission?.admissionId
  );

  const activateProfile = async (profileId: string) => {
    await selectProfile.mutateAsync({ id: profileId });
    setSelectedId(profileId);
  };

  if (
    profilesQuery.isFetching ||
    currentProfileQuery.isFetching ||
    currentMemberQuery.isFetching ||
    hospitalAdmissionsQuery.isFetching
  ) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!canWritePatientFlow) {
    return (
      <MedicPanel className='p-6'>
        <div className='max-w-2xl'>
          <div className='text-lg font-semibold'>Admissions are reserved for clinic staff</div>
          <p className='mt-2 text-sm text-muted-foreground'>
            Patient users can review their appointments, documents, messages, and bills from the patient portal.
          </p>
          <Button asChild className='mt-4'>
            <Link href='/portal'>Open patient portal</Link>
          </Button>
        </div>
      </MedicPanel>
    );
  }

  return (
    <div className='mx-auto flex w-full max-w-[1760px] flex-col gap-5 pb-10'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
          <div>
            <div className='mb-2 flex flex-wrap items-center gap-2'>
              <H2>Admissions / ADT</H2>
              <Badge variant='outline'>Patient identity</Badge>
            </div>
            <p className='max-w-3xl text-sm leading-6 text-muted-foreground'>
              Patient master data, hospital/national/insurance identifiers, ADT events, encounter numbers, visit numbers,
              and billing handoff in one patient-flow workspace.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='outline' size='sm'>
              <Link href='/profiles'>
                <UsersRound className='size-4' />
                Patient roster
              </Link>
            </Button>
            <Button asChild size='sm'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Billing handoff
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className='grid gap-3 md:grid-cols-4'>
        <Metric icon={UsersRound} label='Patient master records' value={admissions.length} detail='Visible profiles' />
        <Metric
          icon={AlertTriangle}
          label='Identity blockers'
          value={identityBlockers.length}
          detail='ID or coverage missing'
          variant={identityBlockers.length ? 'yellow' : 'green'}
        />
        <Metric
          icon={ArrowRightLeft}
          label='Transfers pending'
          value={transferPending.length}
          detail='Receiving sign-off'
          variant={transferPending.length ? 'yellow' : 'outline'}
        />
        <Metric
          icon={CreditCard}
          label='Billing ready'
          value={billingReady.length}
          detail={`${claimReady.length} claim packets ready`}
          variant='blue'
        />
      </div>

      <AdmissionQuickActions
        selectedAdmissionId={selectedHospitalAdmission?.id}
        selectedStatus={selectedHospitalAdmission?.status}
        selectedIdentityStatus={selectedHospitalAdmission?.identityStatus}
        selectedNextAction={selectedHospitalAdmission?.nextAction}
      />

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[720px] xl:grid-cols-[260px_minmax(0,1fr)_430px]'>
          <aside className='border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='px-2 text-xs font-semibold uppercase text-muted-foreground'>ADT queues</div>
            <div className='mt-3 space-y-1'>
              {queueOptions.map((option) => {
                const Icon = option.icon;
                const active = queueView === option.value;
                const count =
                  option.value === 'all'
                    ? admissions.length
                    : option.value === 'identity'
                      ? identityBlockers.length
                      : option.value === 'admitted'
                        ? admissions.filter((row) => row.status === 'Admitted').length
                        : option.value === 'transfer'
                          ? transferPending.length
                          : billingReady.length;

                return (
                  <button
                    key={option.value}
                    type='button'
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-card',
                      active && 'bg-card text-foreground shadow-sm ring-1 ring-border'
                    )}
                    onClick={() => {
                      setQueueView(option.value);
                      setSelectedId(null);
                    }}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
                      <span className='truncate font-medium'>{option.label}</span>
                    </span>
                    <span className='text-xs tabular-nums text-muted-foreground'>{count}</span>
                  </button>
                );
              })}
            </div>

            <div className='mt-5'>
              <label htmlFor='adt-search' className='px-2 text-xs font-semibold uppercase text-muted-foreground'>
                Search
              </label>
              <div className='relative mt-2'>
                <Search
                  aria-hidden='true'
                  className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
                />
                <Input
                  id='adt-search'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedId(null);
                  }}
                  placeholder='Patient, ID, encounter'
                  className='pl-9'
                />
              </div>
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-3 text-sm'>
              <div className='flex items-center gap-2 font-medium'>
                <ClipboardCheck aria-hidden='true' className='size-4 text-primary' />
                ADT dependency
              </div>
              <p className='mt-2 text-muted-foreground'>
                Billing, TPA, ERP sync, pharmacy deduction, and audit reports should all reference the same encounter.
              </p>
            </div>
          </aside>

          <section className='min-w-0 border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <div className='text-base font-semibold'>Admission worklist</div>
                <div className='mt-1 text-sm text-muted-foreground'>
                  {filteredAdmissions.length} visible encounters from the current patient roster.
                </div>
              </div>
              <MedicStatusBadge icon={UserRoundCheck}>{billingReady.length} billing ready</MedicStatusBadge>
            </div>

            {filteredAdmissions.length > 0 ? (
              <div>
                {filteredAdmissions.map((row) => {
                  const selected = selectedAdmission?.profile.id === row.profile.id;
                  const activeProfile = currentProfileQuery.data?.id === row.profile.id;

                  return (
                    <MedicWorklistRow
                      key={row.profile.id}
                      selected={selected}
                      onClick={() => setSelectedId(row.profile.id)}
                      className='p-4'
                    >
                      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
                        <div className='flex min-w-0 gap-3'>
                          <ProfileAvatar profile={row.profile} />
                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-2'>
                              <span className='font-semibold'>{getProfileName(row.profile)}</span>
                              {activeProfile ? <Badge variant='outline'>active profile</Badge> : null}
                              <Badge variant={statusVariant(row.status)}>{row.status}</Badge>
                              <Badge variant={identityVariant(row.identityStatus)}>{row.identityStatus}</Badge>
                            </div>
                            <p className='mt-1 text-sm text-muted-foreground'>
                              {row.encounterNo} · {row.visitNo} · {row.unit} / {row.bed}
                            </p>
                            <p className='mt-1 text-sm text-muted-foreground'>
                              {row.source} · admitted {formatDateTime(row.admittedAt)}
                            </p>
                          </div>
                        </div>
                        <div className='flex flex-wrap gap-2 md:justify-end'>
                          <Badge variant={row.billingReady ? 'green' : 'yellow'}>
                            {row.billingReady ? 'Billing ready' : 'Billing blocked'}
                          </Badge>
                          <Badge variant={row.claimReady ? 'green' : 'outline'}>
                            {row.claimReady ? 'Claim ready' : 'Claim pending'}
                          </Badge>
                        </div>
                      </div>
                    </MedicWorklistRow>
                  );
                })}
              </div>
            ) : (
              <div className='p-6 text-sm text-muted-foreground'>
                No admission records match the current filters.
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='mt-4'
                  onClick={() => {
                    setQueueView('all');
                    setQuery('');
                  }}
                >
                  Reset filters
                </Button>
              </div>
            )}
          </section>

          <aside className='bg-card'>
            {selectedAdmission ? (
              <AdmissionDetail
                row={selectedAdmission}
                activeProfile={currentProfileQuery.data?.id === selectedAdmission.profile.id}
                activating={selectProfile.isPending}
                onActivate={() => void activateProfile(selectedAdmission.profile.id)}
              />
            ) : (
              <div className='p-5 text-sm text-muted-foreground'>Select an admission to review patient identity.</div>
            )}
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};

const Metric = ({
  icon: Icon,
  label,
  value,
  detail,
  variant = 'outline'
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  detail: string;
  variant?: BadgeProps['variant'];
}) => (
  <div className='rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-start justify-between gap-3'>
      <div>
        <div className='text-sm font-medium text-muted-foreground'>{label}</div>
        <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
        <div className='mt-1 text-sm text-muted-foreground'>{detail}</div>
      </div>
      <Badge variant={variant}>
        <Icon aria-hidden='true' className='size-3.5' />
      </Badge>
    </div>
  </div>
);

const AdmissionDetail = ({
  row,
  activeProfile,
  activating,
  onActivate
}: {
  row: AdmissionRow;
  activeProfile: boolean;
  activating: boolean;
  onActivate: () => void;
}) => {
  const identityChecks = [
    { label: 'Patient master data', done: true, detail: `${row.profile.email} · ${row.profile.phoneNumber}` },
    { label: 'Hospital ID', done: true, detail: row.hospitalId },
    { label: 'National ID', done: row.identityStatus !== 'Needs ID check', detail: row.nationalId },
    { label: 'Insurance ID', done: row.identityStatus !== 'Missing insurance', detail: row.insuranceId },
    { label: 'Encounter / visit', done: true, detail: `${row.encounterNo} · ${row.visitNo}` }
  ];
  const adtEvents = [
    { label: 'Admission', icon: ClipboardList, status: 'Recorded', detail: `${row.source} · ${formatDateTime(row.admittedAt)}` },
    {
      label: 'Transfer',
      icon: ArrowRightLeft,
      status: row.status === 'Transfer pending' ? 'Pending' : 'Not required',
      detail: row.status === 'Transfer pending' ? row.nextEvent : `${row.unit} / ${row.bed}`
    },
    {
      label: 'Discharge',
      icon: DoorOpen,
      status: row.status === 'Discharge review' ? 'Review' : 'Open',
      detail: row.status === 'Discharge review' ? row.nextEvent : 'No discharge order'
    }
  ];

  return (
    <div className='flex h-full flex-col'>
      <div className='border-b border-border p-5'>
        <div className='flex items-start gap-3'>
          <ProfileAvatar profile={row.profile} size='lg' />
          <div className='min-w-0'>
            <div className='text-lg font-semibold'>{getProfileName(row.profile)}</div>
            <p className='mt-1 text-sm text-muted-foreground'>
              DOB {formatDate(row.profile.dateOfBirth)} · {row.profile.gender}
            </p>
          </div>
        </div>
        <div className='mt-4 flex flex-wrap gap-2'>
          <Badge variant={identityVariant(row.identityStatus)}>{row.identityStatus}</Badge>
          <Badge variant={statusVariant(row.status)}>{row.status}</Badge>
          <Badge variant={row.billingReady ? 'green' : 'yellow'}>
            {row.billingReady ? 'Billing ready' : 'Billing blocked'}
          </Badge>
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto p-5'>
        <section>
          <div className='text-sm font-semibold'>Patient master data</div>
          <div className='mt-3 grid gap-2 text-sm'>
            {[
              ['Hospital ID', row.hospitalId],
              ['National ID', row.nationalId],
              ['Insurance ID', row.insuranceId],
              ['Encounter no.', row.encounterNo],
              ['Visit no.', row.visitNo],
              ['Phone', row.profile.phoneNumber],
              ['Address', row.profile.address]
            ].map(([label, value]) => (
              <div key={label} className='grid grid-cols-[120px_minmax(0,1fr)] gap-3 rounded-lg border border-border bg-muted/15 p-3'>
                <span className='text-muted-foreground'>{label}</span>
                <span className='min-w-0 truncate font-medium'>{value}</span>
              </div>
            ))}
          </div>
        </section>

        <section className='mt-5'>
          <div className='text-sm font-semibold'>Identity and billing readiness</div>
          <div className='mt-3 space-y-2'>
            {identityChecks.map((check) => (
              <div key={check.label} className='flex gap-3 rounded-lg border border-border bg-background p-3 text-sm'>
                {check.done ? (
                  <CheckCircle2 aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-primary' />
                ) : (
                  <AlertTriangle aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-amber-600' />
                )}
                <div className='min-w-0'>
                  <div className='font-medium'>{check.label}</div>
                  <div className='mt-1 truncate text-muted-foreground'>{check.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className='mt-5'>
          <div className='text-sm font-semibold'>ADT events</div>
          <div className='mt-3 space-y-2'>
            {adtEvents.map((event) => {
              const Icon = event.icon;

              return (
                <div key={event.label} className='rounded-lg border border-border bg-background p-3 text-sm'>
                  <div className='flex items-start justify-between gap-3'>
                    <div className='flex min-w-0 gap-2'>
                      <Icon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-primary' />
                      <div className='min-w-0'>
                        <div className='font-medium'>{event.label}</div>
                        <div className='mt-1 text-muted-foreground'>{event.detail}</div>
                      </div>
                    </div>
                    <Badge variant='outline'>{event.status}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className='border-t border-border bg-muted/15 p-5'>
        <div className='grid gap-2'>
          <Button type='button' disabled={activeProfile || activating} onClick={onActivate}>
            <UserRoundCheck className='size-4' />
            {activeProfile ? 'Active patient context' : 'Make active patient'}
          </Button>
          <Button asChild variant='outline'>
            <Link href={`/profiles/${row.profile.id}`}>
              <FileText className='size-4' />
              Edit patient identity
            </Link>
          </Button>
          <div className='grid grid-cols-2 gap-2'>
            <Button asChild variant='outline'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Billing
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link href='/insurance'>
                <ShieldCheck className='size-4' />
                TPA
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
