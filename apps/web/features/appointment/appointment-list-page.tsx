'use client';

import { useAppointmentStatusOptions } from './use-appointment-status-options';
import { useAppointmentTypeOptions } from './use-appointment-type-options';
import { useAppointments } from './use-appointments';
import { useDeleteAppointment } from './use-delete-appointment';
import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import {
  MedicClinicalDetail,
  MedicPanel,
  MedicStatusBadge,
  MedicToolbar,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { useDoctors } from '@/features/doctor/use-doctors';
import { useI18n } from '@/locales/client';
import type { Appointment } from '@repo/database/schema';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3 } from '@repo/ui/components/typography';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CalendarClock, Clock, MapPin, Pencil, Plus, Search, Trash2, UserRound, Video } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type BadgeVariant = BadgeProps['variant'];
type StatusFilter = 'all' | Appointment['status'];

const appointmentDate = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy HH:mm', { locale: fr });
};

export const AppointmentListPage = () => {
  const t = useI18n();
  const appointmentsQuery = useAppointments();
  const deleteAppointmentMutation = useDeleteAppointment();
  const doctorsQuery = useDoctors();
  const appointmentTypeOptions = useAppointmentTypeOptions();
  const appointmentStatusOptions = useAppointmentStatusOptions();
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const getDoctorName = (doctorId: string | null) => {
    if (!doctorId) return t('appointment.list.noDoctor');
    const doctor = doctorsQuery.data?.find((item) => item.id === doctorId);
    return doctor ? `${doctor.firstName} ${doctor.lastName}` : t('appointment.list.unknownDoctor');
  };

  const getTypeLabel = (type: Appointment['type']) =>
    appointmentTypeOptions.find((option) => option.value === type)?.label ?? type;

  const getStatusLabel = (status: Appointment['status']) =>
    appointmentStatusOptions.find((option) => option.value === status)?.label ?? status;

  const getStatusBadgeVariant = (status: Appointment['status']): BadgeVariant => {
    switch (status) {
      case 'CONFIRMED':
        return 'default';
      case 'COMPLETED':
        return 'green';
      case 'CANCELLED':
        return 'destructive';
      case 'NO_SHOW':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const appointments = useMemo(
    () =>
      (appointmentsQuery.data ?? [])
        .slice()
        .sort((a, b) => new Date(a.startDate || '').getTime() - new Date(b.startDate || '').getTime()),
    [appointmentsQuery.data]
  );

  const filteredAppointments = appointments.filter((appointment) => {
    const normalizedQuery = query.trim().toLowerCase();
    const searchable = [
      appointment.title,
      appointment.description,
      appointment.location,
      appointment.notes,
      appointment.type,
      appointment.status,
      getDoctorName(appointment.doctorId)
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const matchesSearch = !normalizedQuery || searchable.includes(normalizedQuery);
    const matchesStatus = statusFilter === 'all' || appointment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const selectedAppointment =
    filteredAppointments.find((appointment) => appointment.id === selectedId) ?? filteredAppointments[0] ?? null;

  const statusFilters: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: appointments.length },
    ...appointmentStatusOptions.map((option) => ({
      key: option.value as StatusFilter,
      label: option.label,
      count: appointments.filter((appointment) => appointment.status === option.value).length
    }))
  ];

  return (
    <>
      <div className='mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <div>
          <H3>{t('appointment.title')}</H3>
          <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
            Schedule worklist for patient prep, clinical handoff, and visit follow-up.
          </p>
        </div>
        <Button asChild>
          <Link href='/medical-data/appointments/create'>
            <Plus className='size-4' />
            {t('appointment.addButton')}
          </Link>
        </Button>
      </div>

      <ClinicScheduleSnapshot />

      <MedicToolbar>
        <div className='flex flex-col gap-3'>
          <div className='relative'>
            <Search className='pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground' />
            <Input
              aria-label='Search appointments'
              className='h-9 pl-9'
              placeholder='Search appointment, doctor, location, notes'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className='overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
            <div className='flex min-w-max gap-2'>
              {statusFilters.map((filter) => (
                <Button
                  key={filter.key}
                  type='button'
                  size='sm'
                  variant={statusFilter === filter.key ? 'default' : 'outline'}
                  className='h-9 shrink-0'
                  aria-pressed={statusFilter === filter.key}
                  onClick={() => setStatusFilter(filter.key)}
                >
                  {filter.label}
                  <span className='tabular-nums opacity-70'>{filter.count}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      </MedicToolbar>

      <div className='mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]'>
        <MedicPanel className='overflow-hidden'>
          <div className='border-b border-border p-4'>
            <div className='flex items-center justify-between gap-3'>
              <div className='font-medium'>Visit schedule</div>
              <Badge variant='outline'>{filteredAppointments.length} shown</Badge>
            </div>
          </div>

          {appointmentsQuery.isFetching ? (
            <div className='flex min-h-64 items-center justify-center'>
              <LoadingSpinner />
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className='p-8 text-sm text-muted-foreground'>No appointments match these filters.</div>
          ) : (
            <div>
              {filteredAppointments.map((appointment) => (
                <MedicWorklistRow
                  key={appointment.id}
                  selected={selectedAppointment?.id === appointment.id}
                  onClick={() => setSelectedId(appointment.id)}
                  className='grid gap-3 lg:grid-cols-[150px_minmax(0,1fr)_160px]'
                >
                  <div className='text-sm text-muted-foreground'>{appointmentDate(appointment.startDate)}</div>
                  <div className='min-w-0'>
                    <div className='flex min-w-0 flex-wrap items-center gap-2'>
                      <CalendarClock className='size-4 shrink-0 text-primary' />
                      <span className='truncate font-medium'>{appointment.title}</span>
                      <MedicStatusBadge variant={getStatusBadgeVariant(appointment.status)}>
                        {getStatusLabel(appointment.status)}
                      </MedicStatusBadge>
                    </div>
                    <p className='mt-1 truncate text-sm text-muted-foreground'>
                      {getDoctorName(appointment.doctorId)} · {getTypeLabel(appointment.type)}
                    </p>
                  </div>
                  <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                    <MapPin className='size-4' />
                    <span className='truncate'>{appointment.location || 'No location'}</span>
                  </div>
                </MedicWorklistRow>
              ))}
            </div>
          )}
        </MedicPanel>

        <aside className='space-y-4'>
          <MedicPanel className='p-4'>
            <div className='flex items-center gap-2 text-base font-semibold'>
              <CalendarClock className='size-4' />
              Appointment detail
            </div>
            {selectedAppointment ? (
              <div className='mt-4 space-y-4'>
                <div>
                  <div className='text-lg font-semibold leading-tight text-balance'>{selectedAppointment.title}</div>
                  <div className='mt-1 flex flex-wrap gap-2'>
                    <Badge variant={getStatusBadgeVariant(selectedAppointment.status)}>
                      {getStatusLabel(selectedAppointment.status)}
                    </Badge>
                    <Badge variant='secondary'>{getTypeLabel(selectedAppointment.type)}</Badge>
                  </div>
                </div>

                <MedicClinicalDetail label='Doctor' value={getDoctorName(selectedAppointment.doctorId)} />
                <MedicClinicalDetail label='Start' value={appointmentDate(selectedAppointment.startDate)} />
                <MedicClinicalDetail label='End' value={appointmentDate(selectedAppointment.endDate)} />
                <MedicClinicalDetail label='Location' value={selectedAppointment.location} />
                <MedicClinicalDetail label='Preparation notes' value={selectedAppointment.notes || selectedAppointment.description} />

                {selectedAppointment.virtualMeetingLink && (
                  <Button asChild variant='outline' className='w-full justify-start'>
                    <Link href={selectedAppointment.virtualMeetingLink}>
                      <Video className='size-4' />
                      Open virtual visit
                    </Link>
                  </Button>
                )}

                <div className='grid grid-cols-2 gap-2'>
                  <Button asChild variant='secondary' size='sm'>
                    <Link href={`/medical-data/appointments/${selectedAppointment.id}`}>
                      <Pencil className='size-4' />
                      Edit
                    </Link>
                  </Button>
                  <Button variant='outline' size='sm' onClick={() => setDeleteTarget(selectedAppointment)}>
                    <Trash2 className='size-4 text-red-500' />
                    Delete
                  </Button>
                </div>

                <div className='rounded-lg border border-border bg-muted/25 p-3 text-sm'>
                  <div className='flex items-center gap-2 font-medium'>
                    <Clock className='size-4 text-primary' />
                    Clinical prep
                  </div>
                  <p className='mt-1 text-muted-foreground'>
                    Use this visit as the handoff point for documents, imports, and consultation notes.
                  </p>
                </div>
              </div>
            ) : (
              <p className='mt-4 text-sm text-muted-foreground'>Select an appointment to inspect visit details.</p>
            )}
          </MedicPanel>
        </aside>
      </div>

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        title={t('appointment.confirmDelete')}
        description='This removes the appointment from the current patient schedule. Confirm only if this appointment should no longer appear in the care timeline.'
        confirmLabel={t('appointment.list.actions.delete')}
        isPending={deleteAppointmentMutation.isPending}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          deleteAppointmentMutation.mutate({ id: deleteTarget.id });
          setDeleteTarget(null);
        }}
      />
    </>
  );
};

const ClinicScheduleSnapshot = () => (
  <section className='mb-4 overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
    <div className='grid gap-3 border-b border-border p-4 sm:grid-cols-2 xl:grid-cols-4'>
      <SnapshotMetric label='Appointments today' value='148' />
      <SnapshotMetric label='Confirmed' value='121' tone='green' />
      <SnapshotMetric label='Pending' value='12' tone='amber' />
      <SnapshotMetric label='No-shows' value='4' detail='-38% thanks to SMS reminders' tone='green' />
    </div>
    <div className='p-4'>
      <div className='flex items-center gap-2'>
        <CalendarClock className='size-4 text-primary' />
        <h2 className='font-semibold tracking-tight'>Cardiology - Dr. Benali</h2>
      </div>
      <div className='mt-4 divide-y divide-border'>
        {[
          { time: '08:30', patient: 'Fatima Hadj', detail: 'HTA follow-up', status: 'Seen', variant: 'green' as const },
          {
            time: '10:30',
            patient: 'Yasmine Haddad',
            detail: 'New patient consultation',
            status: 'Confirmed',
            variant: 'green' as const
          },
          { time: '11:15', patient: 'Youcef Brahimi', detail: 'Urgent opinion - ACS', status: 'P1', variant: 'red' as const }
        ].map((item) => (
          <div key={`${item.time}-${item.patient}`} className='grid gap-3 py-3 sm:grid-cols-[82px_minmax(0,1fr)_120px]'>
            <div className='font-semibold text-blue-800 tabular-nums'>{item.time}</div>
            <div className='min-w-0'>
              <div className='truncate font-medium'>{item.patient}</div>
              <div className='mt-1 truncate text-sm text-muted-foreground'>{item.detail}</div>
            </div>
            <Badge variant={item.variant} className='h-fit justify-self-start sm:justify-self-end'>
              {item.status}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const SnapshotMetric = ({
  label,
  value,
  detail,
  tone = 'blue'
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: 'green' | 'amber' | 'blue';
}) => (
  <div className='min-w-0'>
    <div className='truncate text-sm font-medium text-muted-foreground'>{label}</div>
    <div className='mt-2 text-3xl font-semibold tracking-tight tabular-nums'>{value}</div>
    {detail ? (
      <div className={tone === 'green' ? 'mt-1 truncate text-sm font-semibold text-primary' : 'mt-1 truncate text-sm text-muted-foreground'}>
        {detail}
      </div>
    ) : null}
  </div>
);
