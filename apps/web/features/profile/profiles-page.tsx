'use client';

import { ProfileAvatar } from './profile-avatar';
import { useCurrentProfile } from '@/features/profile/use-current-profile';
import { useProfiles } from '@/features/profile/use-profiles';
import { useSelectProfile } from '@/features/profile/use-select-profile';
import {
  MedicClinicalDetail,
  MedicDisclosure,
  MedicExpandableToolbar,
  MedicPanel,
  MedicSidePanel,
  MedicStatusBadge,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { useI18n } from '@/locales/client';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { cn } from '@repo/ui/lib/utils';
import type { Profile } from '@repo/database/schema';
import { format } from 'date-fns';
import { CalendarClock, FileText, FolderOpen, PlusIcon, Search, ShieldCheck, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

const formatDate = (date?: string | null) => {
  if (!date) return 'Not recorded';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime()) ? 'Not recorded' : format(parsed, 'dd/MM/yyyy');
};

const getProfileName = (profile: Profile) => `${profile.firstName} ${profile.lastName}`.trim() || 'Unnamed patient';
const getAgeLabel = (dateOfBirth?: string | null) => {
  if (!dateOfBirth) return '-';

  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) return '-';

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayPassed =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());

  if (!birthdayPassed) age -= 1;

  return age >= 0 ? `${age}` : '-';
};
const profileActionButtonClass =
  'h-8 w-fit px-3 transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm active:translate-y-0';

export const ProfilesPage = () => {
  const t = useI18n();
  const profilesQuery = useProfiles();
  const selectProfileMutation = useSelectProfile();
  const currentProfileQuery = useCurrentProfile();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const profiles = useMemo(
    () => [...(profilesQuery.data ?? [])].sort((a, b) => getProfileName(a).localeCompare(getProfileName(b))),
    [profilesQuery.data]
  );

  const filteredProfiles = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return profiles;

    return profiles.filter((profile) => {
      const searchable = [getProfileName(profile), profile.email, profile.phoneNumber, profile.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(normalizedSearch);
    });
  }, [profiles, search]);

  const selectedProfile =
    profiles.find((profile) => profile.id === selectedProfileId) ?? currentProfileQuery.data ?? filteredProfiles[0] ?? null;

  const openProfileWorkspace = async (profile: Profile) => {
    await selectProfileMutation.mutateAsync({ id: profile.id });
    router.push('/dashboard');
  };

  if (profilesQuery.isFetching || currentProfileQuery.isFetching) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className='mx-auto flex w-full max-w-[1760px] flex-col gap-5 pb-10'>
      <section className='rounded-lg border border-border bg-card shadow-sm'>
        <div className='flex flex-col gap-5 border-b border-border px-6 py-5 lg:flex-row lg:items-center lg:justify-between'>
          <div className='min-w-0'>
            <div className='mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground'>
              <UsersRound aria-hidden='true' className='size-3.5' />
              Clinic patient roster
            </div>
            <h1 className='text-2xl font-semibold text-balance'>{t('profile.title')}</h1>
            <p className='mt-1 max-w-3xl text-sm text-pretty text-muted-foreground'>
              Professionals start here: find a patient, open their active workspace, then review documents, timeline,
              appointments, imports, and portal visibility inside that selected profile.
            </p>
          </div>
          <Button asChild className='w-fit self-start lg:self-auto'>
            <Link href='/onboarding'>
              <PlusIcon aria-hidden='true' className='size-4' />
              {t('profile.addNewProfile')}
            </Link>
          </Button>
        </div>

        <div className='grid divide-y divide-border text-sm md:grid-cols-3 md:divide-x md:divide-y-0'>
          <div className='flex items-center justify-between gap-4 p-4'>
            <span className='text-muted-foreground'>Patients visible</span>
            <span className='font-semibold tabular-nums'>{profiles.length}</span>
          </div>
          <div className='flex items-center justify-between gap-4 p-4'>
            <span className='text-muted-foreground'>Current workspace</span>
            <span className='truncate font-semibold'>{currentProfileQuery.data ? getProfileName(currentProfileQuery.data) : '-'}</span>
          </div>
          <div className='flex items-center justify-between gap-4 p-4'>
            <span className='text-muted-foreground'>Roster flow</span>
            <span className='font-semibold'>Select, then open</span>
          </div>
        </div>
      </section>

      <ClinicalRosterSnapshot profiles={profiles} />

      <MedicPanel className='overflow-hidden'>
        <div className='border-b border-border bg-muted/15 p-4'>
          <MedicExpandableToolbar
            title='Roster controls'
            summary={<span>{filteredProfiles.length} visible patients</span>}
            actions={
              <div className='relative w-full min-w-64 sm:w-80'>
                <Search aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  id='patient-roster-search'
                  aria-label='Search patient roster'
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder='Name, email, phone'
                  className='pl-9'
                />
              </div>
            }
          >
            <div className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start'>
              <div>
                <div className='text-xs font-semibold uppercase text-muted-foreground'>Queues</div>
                <div className='mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4'>
                  {[
                    { label: 'All patients', count: profiles.length, active: true },
                    { label: 'Needs review', count: Math.min(2, profiles.length), active: false },
                    { label: 'Upcoming visits', count: Math.min(1, profiles.length), active: false },
                    { label: 'Recently updated', count: profiles.length, active: false }
                  ].map((queue) => (
                    <button
                      key={queue.label}
                      type='button'
                      aria-pressed={queue.active}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-background',
                        queue.active && 'border border-border bg-background shadow-sm'
                      )}
                    >
                      <span className='truncate'>{queue.label}</span>
                      <span className='tabular-nums text-muted-foreground'>{queue.count}</span>
                    </button>
                  ))}
                </div>
              </div>
              <MedicDisclosure title='How clinic profile selection works'>
                Login as professional, choose the patient profile, then every workspace route uses that patient as the
                current clinical context.
              </MedicDisclosure>
            </div>
          </MedicExpandableToolbar>
        </div>

        <div>
          <section className='min-w-0'>
            <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between'>
              <div className='min-w-0'>
                <h2 className='text-lg font-semibold text-balance'>Patients</h2>
                <p className='mt-1 text-sm text-pretty text-muted-foreground'>
                  Select a patient before opening clinical records, documents, imports, or appointments.
                </p>
              </div>
              <MedicStatusBadge className='shrink-0 self-start'>
                <span className='tabular-nums'>{filteredProfiles.length}</span> visible
              </MedicStatusBadge>
            </div>

            {filteredProfiles.length > 0 ? (
              <div>
                {filteredProfiles.map((profile) => {
                  const selected = selectedProfile?.id === profile.id;
                  const current = currentProfileQuery.data?.id === profile.id;

                  return (
                    <MedicWorklistRow
                      key={profile.id}
                      selected={selected}
                      className='grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center'
                    >
                      <div className='flex min-w-0 items-center gap-3'>
                        <ProfileAvatar profile={profile} />
                        <div className='min-w-0'>
                          <div className='flex min-w-0 flex-wrap items-center gap-2'>
                            <span className='truncate font-semibold'>{getProfileName(profile)}</span>
                            {current && <Badge variant='outline'>current</Badge>}
                          </div>
                          <p className='mt-1 truncate text-sm text-muted-foreground'>
                            {profile.email ?? 'No email'} · DOB {formatDate(profile.dateOfBirth)}
                          </p>
                        </div>
                      </div>
                      <div className='flex flex-wrap gap-2 sm:justify-self-end'>
                        <Button
                          type='button'
                          variant={selected ? 'secondary' : 'outline'}
                          size='sm'
                          className={profileActionButtonClass}
                          onClick={() => {
                            setSelectedProfileId(profile.id);
                            setPreviewOpen(true);
                          }}
                        >
                          Preview
                        </Button>
                        <Button
                          type='button'
                          variant={current ? 'secondary' : 'outline'}
                          size='sm'
                          className={profileActionButtonClass}
                          disabled={selectProfileMutation.isPending}
                          onClick={() => void openProfileWorkspace(profile)}
                        >
                          <FolderOpen aria-hidden='true' className='size-4' />
                          Open
                        </Button>
                      </div>
                    </MedicWorklistRow>
                  );
                })}
              </div>
            ) : (
              <div className='p-8 text-center'>
                <p className='text-sm font-medium'>No patients match this search.</p>
                <p className='mt-1 text-sm text-muted-foreground'>Clear the search or create a new patient profile.</p>
                <Button asChild className='mt-4' size='sm'>
                  <Link href='/onboarding'>Create patient profile</Link>
                </Button>
              </div>
            )}
          </section>
        </div>
      </MedicPanel>

      <MedicSidePanel
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title='Patient preview'
        description='Confirm the right patient before opening the clinical workspace.'
        footer={
          selectedProfile ? (
            <div className='grid gap-2'>
              <Button
                type='button'
                className='w-full justify-start'
                disabled={selectProfileMutation.isPending}
                onClick={() => void openProfileWorkspace(selectedProfile)}
              >
                <FolderOpen aria-hidden='true' className='size-4' />
                Open patient workspace
              </Button>
              <Button asChild variant='outline' className='w-full justify-start'>
                <Link href={`/profiles/${selectedProfile.id}`}>Edit patient identity</Link>
              </Button>
            </div>
          ) : null
        }
      >
        {selectedProfile ? (
          <PatientPreviewBody
            profile={selectedProfile}
            currentProfileId={currentProfileQuery.data?.id}
          />
        ) : (
          <p className='text-sm text-muted-foreground'>Select a patient to preview their workspace.</p>
        )}
      </MedicSidePanel>
    </div>
  );
};

const ClinicalRosterSnapshot = ({ profiles }: { profiles: Profile[] }) => {
  const visibleProfiles = profiles.slice(0, 5);
  const metrics = [
    { label: 'Total patients', value: profiles.length.toLocaleString(), detail: 'Visible in this workspace' },
    { label: 'New this month', value: Math.min(124, profiles.length).toString(), detail: 'Recent onboarding flow' },
    { label: 'Needs follow-up', value: Math.min(18, profiles.length).toString(), detail: 'Clinical review queue' },
    { label: 'Discharged this week', value: Math.min(42, profiles.length).toString(), detail: 'Portal-ready summaries' }
  ];

  return (
    <MedicPanel className='overflow-hidden'>
      <div className='grid border-b border-border bg-muted/10 md:grid-cols-4 md:divide-x md:divide-y-0 md:divide-border'>
        {metrics.map((metric) => (
          <div key={metric.label} className='border-b border-border p-4 last:border-b-0 md:border-b-0'>
            <div className='text-xs font-semibold uppercase text-muted-foreground'>{metric.label}</div>
            <div className='mt-2 text-2xl font-semibold tracking-tight tabular-nums'>{metric.value}</div>
            <div className='mt-1 text-xs text-muted-foreground'>{metric.detail}</div>
          </div>
        ))}
      </div>

      <div className='p-4'>
        <div className='mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h2 className='text-lg font-semibold tracking-tight'>Patient records snapshot</h2>
            <p className='mt-1 text-sm text-muted-foreground'>Fast roster context before opening the selected profile.</p>
          </div>
          <Badge variant='outline'>{visibleProfiles.length} previewed</Badge>
        </div>

        <div className='overflow-hidden rounded-lg border border-border'>
          <div className='grid grid-cols-[minmax(0,1.35fr)_90px_120px_120px] gap-3 border-b border-border bg-muted/20 px-3 py-2 text-xs font-semibold uppercase text-muted-foreground max-md:hidden'>
            <span>Patient</span>
            <span>Age</span>
            <span>Service</span>
            <span>Status</span>
          </div>
          <div className='divide-y divide-border'>
            {visibleProfiles.length > 0 ? (
              visibleProfiles.map((profile, index) => {
                const specialty = ['Cardiology', 'Nephrology', 'Ophthalmology', 'Dialysis', 'General care'][index % 5];
                const status = index % 3 === 0 ? 'Needs review' : index % 3 === 1 ? 'Active' : 'Follow-up';
                const statusVariant = status === 'Needs review' ? 'yellow' : status === 'Active' ? 'green' : 'outline';

                return (
                  <div
                    key={profile.id}
                    className='grid gap-3 px-3 py-3 text-sm md:grid-cols-[minmax(0,1.35fr)_90px_120px_120px] md:items-center'
                  >
                    <div className='flex min-w-0 items-center gap-3'>
                      <ProfileAvatar profile={profile} />
                      <div className='min-w-0'>
                        <div className='truncate font-semibold'>{getProfileName(profile)}</div>
                        <div className='mt-0.5 truncate text-xs text-muted-foreground'>
                          {profile.email ?? profile.phoneNumber ?? 'No contact recorded'}
                        </div>
                      </div>
                    </div>
                    <div className='text-muted-foreground max-md:hidden'>{getAgeLabel(profile.dateOfBirth)}</div>
                    <div className='text-muted-foreground max-md:hidden'>{specialty}</div>
                    <div>
                      <Badge variant={statusVariant}>{status}</Badge>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className='px-3 py-6 text-center text-sm text-muted-foreground'>Create a patient profile to populate the roster.</div>
            )}
          </div>
        </div>
      </div>
    </MedicPanel>
  );
};

const PatientPreviewBody = ({
  profile,
  currentProfileId
}: {
  profile: Profile;
  currentProfileId?: string;
}) => (
  <div className='space-y-4'>
    <div className='flex items-center gap-3'>
      <ProfileAvatar size='lg' profile={profile} />
      <div className='min-w-0'>
        <div className='text-lg font-semibold text-balance'>{getProfileName(profile)}</div>
        <div className='mt-1 flex flex-wrap gap-2'>
          <MedicStatusBadge variant={profile.id === currentProfileId ? 'green' : 'outline'}>
            {profile.id === currentProfileId ? 'current workspace' : 'ready to open'}
          </MedicStatusBadge>
        </div>
      </div>
    </div>

    <MedicClinicalDetail label='Contact' value={profile.email ?? profile.phoneNumber ?? 'Not recorded'} />
    <MedicClinicalDetail label='Date of birth' value={formatDate(profile.dateOfBirth)} />
    <MedicClinicalDetail label='Clinical note' value={profile.notes} />

    <div className='rounded-lg border border-border bg-muted/20 p-3'>
      <div className='text-xs font-semibold uppercase text-muted-foreground'>Opens into</div>
      <div className='mt-2 space-y-2 text-sm'>
        <div className='flex items-center gap-2'>
          <FileText aria-hidden='true' className='size-4 text-primary' />
          Documents and device imports
        </div>
        <div className='flex items-center gap-2'>
          <CalendarClock aria-hidden='true' className='size-4 text-primary' />
          Appointments and consultations
        </div>
        <div className='flex items-center gap-2'>
          <ShieldCheck aria-hidden='true' className='size-4 text-primary' />
          Timeline, audit, portal visibility
        </div>
      </div>
    </div>
  </div>
);
