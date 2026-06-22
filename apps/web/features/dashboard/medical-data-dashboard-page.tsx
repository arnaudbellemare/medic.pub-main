'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useDoctorSpecialityOptions } from '../doctor/use-doctor-speciality-options';
import { useDoctors } from '../doctor/use-doctors';
import { useDocuments } from '../document/use-documents';
import { useProfileDiagnoses } from '../profile-diagnosis/use-profile-diagnoses';
import { ProfileAvatar } from '../profile/profile-avatar';
import { useCurrentProfile } from '../profile/use-current-profile';
import {
  MedicClinicalDetail,
  MedicDisclosure,
  MedicExpandableToolbar,
  MedicMetric,
  MedicPanel,
  MedicStatusBadge,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { useI18n } from '@/locales/client';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { format } from 'date-fns';
import {
  Calendar,
  ClipboardList,
  FileText,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  UserCheck
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type MedicalWorkspaceView = 'summary' | 'diagnoses' | 'appointments' | 'care-team';

const formatDate = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
};

export const MedicalDataDashboardPage = () => {
  const t = useI18n();
  const profileQuery = useCurrentProfile();
  const appointmentsQuery = useAppointments();
  const diagnosesQuery = useProfileDiagnoses();
  const doctorsQuery = useDoctors();
  const documentsQuery = useDocuments();
  const specialtyOptions = useDoctorSpecialityOptions();
  const [selectedView, setSelectedView] = useState<MedicalWorkspaceView>('summary');

  const isLoading =
    profileQuery.isFetching ||
    appointmentsQuery.isFetching ||
    diagnosesQuery.isFetching ||
    doctorsQuery.isFetching ||
    documentsQuery.isFetching;

  const profile = profileQuery.data;
  const appointments = appointmentsQuery.data ?? [];
  const diagnoses = diagnosesQuery.data ?? [];
  const doctors = doctorsQuery.data ?? [];
  const documents = documentsQuery.data ?? [];
  const activeDiagnoses = diagnoses.filter((diagnosis) => diagnosis.isActive);
  const upcomingAppointments = appointments.filter((appointment) => {
    const date = new Date(appointment.startDate ?? appointment.createdAt ?? '');
    return !Number.isNaN(date.getTime()) && date.getTime() >= Date.now();
  });

  const views = [
    { key: 'summary' as const, label: 'Summary', count: 0, icon: ClipboardList },
    { key: 'diagnoses' as const, label: 'Problem list', count: diagnoses.length, icon: HeartPulse },
    { key: 'appointments' as const, label: 'Appointments', count: upcomingAppointments.length, icon: Calendar },
    { key: 'care-team' as const, label: 'Care team', count: doctors.length, icon: Stethoscope }
  ];

  const workItems = useMemo(
    () => [
      ...activeDiagnoses.slice(0, 5).map((diagnosis) => ({
        id: `diagnosis-${diagnosis.id}`,
        title: diagnosis.diagnosis?.name ?? 'Clinical problem',
        detail: `${diagnosis.status} · ${diagnosis.severity}`,
        href: `/medical-data/diagnosis/${diagnosis.id}`,
        icon: HeartPulse,
        status: 'Problem list'
      })),
      ...upcomingAppointments.slice(0, 5).map((appointment) => ({
        id: `appointment-${appointment.id}`,
        title: appointment.title,
        detail: `${formatDate(appointment.startDate)} · ${appointment.status}`,
        href: `/medical-data/appointments/${appointment.id}`,
        icon: Calendar,
        status: 'Upcoming'
      })),
      ...documents.slice(0, 4).map((document) => ({
        id: `document-${document.id}`,
        title: document.title,
        detail: document.description || document.type,
        href: `/documents/${document.id}`,
        icon: FileText,
        status: 'Document'
      }))
    ],
    [activeDiagnoses, documents, upcomingAppointments]
  );

  if (isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!profile) {
    return (
      <MedicPanel className='p-6'>
        <div className='text-base font-semibold'>No active patient profile</div>
        <p className='mt-2 text-sm text-muted-foreground'>Select a profile before opening the medical-data workspace.</p>
        <Button asChild className='mt-4'>
          <Link href='/profiles'>Open profiles</Link>
        </Button>
      </MedicPanel>
    );
  }

  const patientName = `${profile.firstName} ${profile.lastName}`.trim() || 'Current patient';

  return (
    <div className='medic-dashboard space-y-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <H2>Medical data workspace</H2>
            <Badge variant='outline'>Clinical overview</Badge>
          </div>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>
            A patient-centered workspace for the care team: profile identity, active problems, upcoming visits, documents,
            and the next clinical actions.
          </p>
        </div>
      </div>

      <MedicExpandableToolbar
        title='Medical-data controls'
        summary={<span>{views.find((view) => view.key === selectedView)?.label ?? 'Summary'} view</span>}
        actions={
          <>
            <Button asChild size='sm'>
              <Link href='/medical-data/timeline'>
                <ClipboardList className='size-4' />
                Timeline
              </Link>
            </Button>
            <Button asChild variant='outline' size='sm'>
              <Link href='/clinical-inbox'>
                <ShieldCheck className='size-4' />
                Clinical inbox
              </Link>
            </Button>
          </>
        }
      >
        <MedicDisclosure title='Patient-centered workspace flow'>
          Select the patient in Profiles first, then use this workspace to move between diagnoses, appointments, care team,
          documents, timeline evidence, and clinical inbox work.
        </MedicDisclosure>
      </MedicExpandableToolbar>

      <div className='medic-dashboard-record-grid'>
        <MedicMetric className='medic-dashboard-record-card' icon={FileText} label='Documents' value={documents.length} />
        <MedicMetric
          className='medic-dashboard-record-card'
          icon={HeartPulse}
          label='Active problems'
          value={activeDiagnoses.length}
        />
        <MedicMetric
          className='medic-dashboard-record-card'
          icon={Calendar}
          label='Upcoming visits'
          value={upcomingAppointments.length}
        />
        <MedicMetric className='medic-dashboard-record-card' icon={Stethoscope} label='Care team' value={doctors.length} />
      </div>

      <MedicPanel className='medic-dashboard-workspace overflow-hidden'>
        <div className='medic-dashboard-lane-layout min-h-[620px]'>
          <aside className='border-b border-border bg-muted/10 p-4 2xl:border-b-0 2xl:border-r'>
            <div className='flex items-center gap-3'>
              <ProfileAvatar size='lg' profile={profile} />
              <div className='min-w-0'>
                <div className='truncate text-lg font-semibold'>{patientName}</div>
                <div className='mt-1 text-sm text-muted-foreground'>{profile.gender ?? 'Gender not set'} · {formatDate(profile.dateOfBirth)}</div>
              </div>
            </div>

            <div className='mt-5 space-y-2'>
              {views.map((view) => {
                const Icon = view.icon;
                const active = selectedView === view.key;

                return (
                  <button
                    key={view.key}
                    type='button'
                    aria-pressed={active}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                      active ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                    }`}
                    onClick={() => setSelectedView(view.key)}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Icon className='size-4 shrink-0' />
                      <span className='truncate font-medium'>{view.label}</span>
                    </span>
                    {view.key !== 'summary' && <span className='text-xs tabular-nums'>{view.count}</span>}
                  </button>
                );
              })}
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-3 text-sm'>
              <div className='font-medium'>Contact</div>
              <div className='mt-3 space-y-2 text-muted-foreground'>
                <ContactLine icon={Mail} value={profile.email} />
                <ContactLine icon={Phone} value={profile.phoneNumber} />
                <ContactLine icon={MapPin} value={profile.address} />
              </div>
            </div>
          </aside>

          <section className='min-w-0 border-b border-border 2xl:border-b-0 2xl:border-r'>
            <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between'>
              <div className='min-w-0'>
                <div className='text-base font-semibold'>Clinical worklist</div>
                <div className='mt-1 max-w-md text-sm text-pretty text-muted-foreground'>
                  Open the source record or continue through the timeline.
                </div>
              </div>
              <MedicStatusBadge className='shrink-0 self-start'>
                <span className='tabular-nums'>{workItems.length}</span> items
              </MedicStatusBadge>
            </div>

            {workItems.length === 0 ? (
              <div className='p-6 text-sm text-muted-foreground'>
                No clinical work items yet. Add a document, appointment, diagnosis, or consultation to build the patient record.
                <div className='mt-4'>
                  <Button asChild size='sm'>
                    <Link href='/documents/create'>Upload first document</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                {workItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <MedicWorklistRow key={item.id} className='grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center'>
                      <div className='min-w-0'>
                        <div className='flex min-w-0 items-center gap-2'>
                          <Icon className='size-4 shrink-0 text-primary' />
                          <span className='truncate font-medium'>{item.title}</span>
                        </div>
                        <p className='mt-1 truncate text-sm text-muted-foreground'>{item.detail}</p>
                      </div>
                      <Button asChild variant='outline' size='sm' className='h-8 w-fit min-w-16 justify-self-start px-3 sm:justify-self-end'>
                        <Link href={item.href}>Open</Link>
                      </Button>
                    </MedicWorklistRow>
                  );
                })}
              </div>
            )}
          </section>

          <aside className='bg-muted/10 p-4'>
            <div className='space-y-4'>
              <div>
                <div className='flex items-center gap-2 text-base font-semibold'>
                  <UserCheck className='size-4' />
                  Readiness
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>What the care team needs before the next consultation.</p>
              </div>

              <MedicClinicalDetail label='Identity' value={`${patientName} · DOB ${formatDate(profile.dateOfBirth)}`} />
              <MedicClinicalDetail label='Clinical picture' value={`${activeDiagnoses.length} active problem(s), ${documents.length} document(s)`} />
              <MedicClinicalDetail label='Next visit' value={upcomingAppointments[0] ? `${upcomingAppointments[0].title} · ${formatDate(upcomingAppointments[0].startDate)}` : 'No upcoming visit'} />

              <div className='rounded-lg border border-border bg-card p-3 text-sm'>
                <div className='font-medium'>Recommended demo path</div>
                <div className='mt-3 grid gap-2 text-muted-foreground'>
                  <span>1. Upload or inspect a document</span>
                  <span>2. Review it in Clinical Inbox</span>
                  <span>3. Open the timeline evidence</span>
                  <span>4. Show patient portal transparency</span>
                </div>
              </div>

              <div className='grid gap-2'>
                <Button asChild className='w-full justify-start'>
                  <Link href='/documents'>
                    <FileText className='size-4' />
                    Open documents
                  </Link>
                </Button>
                <Button asChild variant='outline' className='w-full justify-start'>
                  <Link href='/medical-data/device-imports'>
                    <ClipboardList className='size-4' />
                    Review imports
                  </Link>
                </Button>
                <Button asChild variant='outline' className='w-full justify-start'>
                  <Link href='/portal'>
                    <ShieldCheck className='size-4' />
                    Patient portal
                  </Link>
                </Button>
              </div>
            </div>
          </aside>
        </div>
      </MedicPanel>
    </div>
  );
};

const ContactLine = ({ icon: Icon, value }: { icon: typeof Mail; value?: string | null }) => (
  <div className='flex min-w-0 items-start gap-2'>
    <Icon className='mt-0.5 size-4 shrink-0' />
    <span className='min-w-0 truncate'>{value || '-'}</span>
  </div>
);
