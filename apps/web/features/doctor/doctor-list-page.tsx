'use client';

import { useDeleteDoctor } from './use-delete-doctor';
import { useDoctorSpecialityOptions } from './use-doctor-speciality-options';
import { useDoctors } from './use-doctors';
import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import {
  MedicClinicalDetail,
  MedicPanel,
  MedicStatusBadge,
  MedicToolbar,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { useI18n } from '@/locales/client';
import type { Doctor } from '@repo/database/schema';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3 } from '@repo/ui/components/typography';
import { format } from 'date-fns';
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, ShieldCheck, Star, Trash2, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type SpecialtyFilter = 'all' | 'preferred' | NonNullable<Doctor['specialty']>;

const doctorDate = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
};

export const DoctorListPage = () => {
  const t = useI18n();
  const doctorsQuery = useDoctors();
  const deleteDoctorMutation = useDeleteDoctor();
  const specialtyOptions = useDoctorSpecialityOptions();
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [query, setQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const doctors = useMemo(
    () =>
      (doctorsQuery.data ?? [])
        .slice()
        .sort((a, b) => Number(b.isPreferred) - Number(a.isPreferred) || `${a.lastName}`.localeCompare(`${b.lastName}`)),
    [doctorsQuery.data]
  );

  const getSpecialtyLabel = (specialty?: Doctor['specialty'] | null) =>
    specialtyOptions.find((option) => option.value === specialty)?.label ?? specialty ?? 'Other';

  const filteredDoctors = doctors.filter((doctor) => {
    const normalizedQuery = query.trim().toLowerCase();
    const fullName = `${doctor.firstName} ${doctor.lastName}`;
    const searchable = [
      fullName,
      doctor.specialty,
      doctor.practiceName,
      doctor.email,
      doctor.phoneNumber,
      doctor.city,
      doctor.notes,
      doctor.licenseNumber
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const matchesSearch = !normalizedQuery || searchable.includes(normalizedQuery);
    const matchesFilter =
      specialtyFilter === 'all' ||
      (specialtyFilter === 'preferred' && doctor.isPreferred) ||
      doctor.specialty === specialtyFilter;

    return matchesSearch && matchesFilter;
  });

  const selectedDoctor = filteredDoctors.find((doctor) => doctor.id === selectedId) ?? filteredDoctors[0] ?? null;
  const baseFilterOptions: { key: SpecialtyFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: doctors.length },
    { key: 'preferred', label: 'Preferred', count: doctors.filter((doctor) => doctor.isPreferred).length },
    ...specialtyOptions.map((option) => ({
      key: option.value as SpecialtyFilter,
      label: option.label,
      count: doctors.filter((doctor) => doctor.specialty === option.value).length
    }))
  ];
  const filterOptions = baseFilterOptions.filter((option, index, options) => option.count > 0 || index < 2 || options.length <= 4);

  const fullName = selectedDoctor ? `${selectedDoctor.firstName} ${selectedDoctor.lastName}` : '';
  const address = selectedDoctor
    ? [selectedDoctor.address, selectedDoctor.city, selectedDoctor.state, selectedDoctor.zipCode].filter(Boolean).join(', ')
    : '';

  return (
    <>
      <div className='mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <div>
          <H3>{t('doctor.title')}</H3>
          <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
            Care-team directory for routing appointments, specialty handoffs, and patient follow-up.
          </p>
        </div>
        <Button asChild>
          <Link href='/medical-data/doctors/create'>
            <Plus className='size-4' />
            {t('doctor.addButton')}
          </Link>
        </Button>
      </div>

      <MedicToolbar>
        <div className='flex flex-col gap-3'>
          <div className='relative'>
            <Search className='pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground' />
            <Input
              aria-label='Search doctors'
              className='h-9 pl-9'
              placeholder='Search clinician, specialty, clinic, phone, email'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className='overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
            <div className='flex min-w-max gap-2'>
              {filterOptions.map((filter) => (
                <Button
                  key={filter.key}
                  type='button'
                  size='sm'
                  variant={specialtyFilter === filter.key ? 'default' : 'outline'}
                  className='h-9 shrink-0'
                  aria-pressed={specialtyFilter === filter.key}
                  onClick={() => setSpecialtyFilter(filter.key)}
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
              <div className='font-medium'>Care team</div>
              <Badge variant='outline'>{filteredDoctors.length} shown</Badge>
            </div>
          </div>

          {doctorsQuery.isFetching ? (
            <div className='flex min-h-64 items-center justify-center'>
              <LoadingSpinner />
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className='p-8 text-sm text-muted-foreground'>No clinicians match these filters.</div>
          ) : (
            <div>
              {filteredDoctors.map((doctor) => (
                <MedicWorklistRow
                  key={doctor.id}
                  selected={selectedDoctor?.id === doctor.id}
                  onClick={() => setSelectedId(doctor.id)}
                  className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_120px]'
                >
                  <div className='min-w-0'>
                    <div className='flex min-w-0 flex-wrap items-center gap-2'>
                      <UserRound className='size-4 shrink-0 text-primary' />
                      <span className='truncate font-medium'>
                        {doctor.firstName} {doctor.lastName}
                      </span>
                      {doctor.isPreferred && (
                        <MedicStatusBadge variant='yellow' icon={Star}>
                          Preferred
                        </MedicStatusBadge>
                      )}
                    </div>
                    <p className='mt-1 truncate text-sm text-muted-foreground'>
                      {getSpecialtyLabel(doctor.specialty)} · {doctor.practiceName || 'No practice name'}
                    </p>
                  </div>
                  <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                    <Mail className='size-4' />
                    <span className='truncate'>{doctor.email || doctor.phoneNumber || 'No contact'}</span>
                  </div>
                  <div className='text-sm text-muted-foreground'>{doctorDate(doctor.createdAt)}</div>
                </MedicWorklistRow>
              ))}
            </div>
          )}
        </MedicPanel>

        <aside className='space-y-4'>
          <MedicPanel className='p-4'>
            <div className='flex items-center gap-2 text-base font-semibold'>
              <ShieldCheck className='size-4' />
              Clinician detail
            </div>
            {selectedDoctor ? (
              <div className='mt-4 space-y-4'>
                <div>
                  <div className='text-lg font-semibold leading-tight text-balance'>{fullName}</div>
                  <div className='mt-1 flex flex-wrap gap-2'>
                    <Badge variant='secondary'>{getSpecialtyLabel(selectedDoctor.specialty)}</Badge>
                    {selectedDoctor.isPreferred && <Badge variant='yellow'>Preferred</Badge>}
                    {selectedDoctor.acceptsInsurance && <Badge variant='outline'>Insurance</Badge>}
                  </div>
                </div>

                <MedicClinicalDetail label='Practice' value={selectedDoctor.practiceName} />
                <MedicClinicalDetail label='Phone' value={selectedDoctor.phoneNumber} />
                <MedicClinicalDetail label='Email' value={selectedDoctor.email} />
                <MedicClinicalDetail label='Address' value={address} />
                <MedicClinicalDetail label='License' value={selectedDoctor.licenseNumber} />
                <MedicClinicalDetail label='Office hours' value={selectedDoctor.officeHours} />
                <MedicClinicalDetail label='Notes' value={selectedDoctor.notes} />

                <div className='grid grid-cols-2 gap-2'>
                  <Button asChild variant='secondary' size='sm'>
                    <Link href={`/medical-data/doctors/${selectedDoctor.id}`}>
                      <Pencil className='size-4' />
                      Edit
                    </Link>
                  </Button>
                  <Button variant='outline' size='sm' onClick={() => setDeleteTarget(selectedDoctor)}>
                    <Trash2 className='size-4 text-red-500' />
                    Delete
                  </Button>
                </div>

                <div className='grid gap-2 rounded-lg border border-border bg-muted/25 p-3 text-sm'>
                  <div className='flex items-center gap-2 font-medium'>
                    <Building2 className='size-4 text-primary' />
                    Handoff context
                  </div>
                  <div className='flex items-center gap-2 text-muted-foreground'>
                    <Phone className='size-4' />
                    {selectedDoctor.phoneNumber || 'No phone number recorded'}
                  </div>
                  <div className='flex items-center gap-2 text-muted-foreground'>
                    <MapPin className='size-4' />
                    {address || 'No address recorded'}
                  </div>
                </div>
              </div>
            ) : (
              <p className='mt-4 text-sm text-muted-foreground'>Select a clinician to inspect care-team details.</p>
            )}
          </MedicPanel>
        </aside>
      </div>

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        title={t('doctor.confirmDelete')}
        description='This removes the doctor from the current profile directory. Existing appointments should be reviewed before deleting a clinician record.'
        confirmLabel={t('doctor.list.actions.delete')}
        isPending={deleteDoctorMutation.isPending}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          deleteDoctorMutation.mutate({ id: deleteTarget.id });
          setDeleteTarget(null);
        }}
      />
    </>
  );
};
