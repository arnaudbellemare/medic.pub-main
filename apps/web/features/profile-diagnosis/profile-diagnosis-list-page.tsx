'use client';

import { useDeleteProfileDiagnosis } from './use-delete-profile-diagnosis';
import { useDiagnosisSeverityOptions } from './use-diagnosis-severity-options';
import { useDiagnosisStatusOptions } from './use-diagnosis-status-options';
import { useProfileDiagnoses } from './use-profile-diagnoses';
import {
  MedicClinicalDetail,
  MedicMetric,
  MedicPanel,
  MedicStatusBadge,
  MedicToolbar,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { useI18n } from '@/locales/client';
import type { Diagnosis, ProfileDiagnosis } from '@repo/database/schema';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H3 } from '@repo/ui/components/typography';
import { format, isAfter, subDays } from 'date-fns';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  HeartPulse,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type BadgeVariant = BadgeProps['variant'];
type ProfileDiagnosisRow = ProfileDiagnosis & {
  diagnosis?: Pick<Diagnosis, 'id' | 'name' | 'code' | 'codingSystem' | 'description'> | null;
};
type FilterKey = 'all' | 'active' | 'chronic' | 'severe' | 'managed' | 'cured' | 'needsReview' | 'recent';

const dateOnly = (date?: string | null) => {
  if (!date) return '-';

  const datePart = date.split('T')[0];
  if (datePart && /^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const parsedDate = new Date(`${datePart}T12:00:00`);
    return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
  }

  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy');
};

export const ProfileDiagnosisListPage = () => {
  const t = useI18n();
  const profileDiagnosesQuery = useProfileDiagnoses();
  const deleteProfileDiagnosisMutation = useDeleteProfileDiagnosis();
  const diagnosisSeverityOptions = useDiagnosisSeverityOptions();
  const diagnosisStatusOptions = useDiagnosisStatusOptions();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProfileDiagnosisRow | null>(null);

  const diagnoses = useMemo(
    () =>
      ((profileDiagnosesQuery.data ?? []) as ProfileDiagnosisRow[])
        .slice()
        .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()),
    [profileDiagnosesQuery.data]
  );

  const getSeverityLabel = (severity?: string | null) =>
    diagnosisSeverityOptions.find((option) => option.value === severity)?.label ?? severity ?? '-';

  const getStatusLabel = (status?: string | null) =>
    diagnosisStatusOptions.find((option) => option.value === status)?.label ?? status ?? '-';

  const getSeverityBadgeVariant = (severity?: string | null): BadgeVariant => {
    switch (severity) {
      case 'MILD':
        return 'green';
      case 'MODERATE':
        return 'yellow';
      case 'SEVERE':
        return 'orange';
      case 'LIFE_THREATENING':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getStatusBadgeVariant = (status?: string | null): BadgeVariant => {
    switch (status) {
      case 'ACTIVE':
        return 'default';
      case 'CHRONIC':
        return 'red';
      case 'REMISSION':
      case 'CURED':
        return 'green';
      case 'MANAGED':
        return 'blue';
      default:
        return 'secondary';
    }
  };

  const isNeedsReview = (diagnosis: ProfileDiagnosisRow) =>
    diagnosis.severity === 'SEVERE' ||
    diagnosis.severity === 'LIFE_THREATENING' ||
    diagnosis.status === 'UNKNOWN' ||
    !diagnosis.treatment;

  const filteredDiagnoses = diagnoses.filter((diagnosis) => {
    const search = query.trim().toLowerCase();
    const searchable = [
      diagnosis.diagnosis?.name,
      diagnosis.diagnosis?.code,
      diagnosis.diagnosis?.codingSystem,
      diagnosis.diagnosedBy,
      diagnosis.personalSymptoms,
      diagnosis.treatment,
      diagnosis.notes
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    const matchesSearch = !search || searchable.includes(search);
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && diagnosis.isActive) ||
      (filter === 'chronic' && diagnosis.status === 'CHRONIC') ||
      (filter === 'severe' && ['SEVERE', 'LIFE_THREATENING'].includes(diagnosis.severity ?? '')) ||
      (filter === 'managed' && diagnosis.status === 'MANAGED') ||
      (filter === 'cured' && diagnosis.status === 'CURED') ||
      (filter === 'needsReview' && isNeedsReview(diagnosis)) ||
      (filter === 'recent' &&
        Boolean(diagnosis.createdAt && isAfter(new Date(diagnosis.createdAt), subDays(new Date(), 30))));

    return matchesSearch && matchesFilter;
  });

  const selectedDiagnosis =
    filteredDiagnoses.find((diagnosis) => diagnosis.id === selectedId) ?? filteredDiagnoses[0] ?? null;

  const activeCount = diagnoses.filter((diagnosis) => diagnosis.isActive).length;
  const highSeverityCount = diagnoses.filter((diagnosis) =>
    ['SEVERE', 'LIFE_THREATENING'].includes(diagnosis.severity ?? '')
  ).length;
  const needsReviewCount = diagnoses.filter(isNeedsReview).length;
  const chronicCount = diagnoses.filter((diagnosis) => diagnosis.status === 'CHRONIC').length;

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: diagnoses.length },
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'needsReview', label: 'Needs review', count: needsReviewCount },
    { key: 'severe', label: 'Severe', count: highSeverityCount },
    { key: 'chronic', label: 'Chronic', count: chronicCount },
    { key: 'managed', label: 'Managed', count: diagnoses.filter((diagnosis) => diagnosis.status === 'MANAGED').length },
    { key: 'cured', label: 'Cured', count: diagnoses.filter((diagnosis) => diagnosis.status === 'CURED').length },
    {
      key: 'recent',
      label: 'Recent',
      count: diagnoses.filter(
        (diagnosis) => diagnosis.createdAt && isAfter(new Date(diagnosis.createdAt), subDays(new Date(), 30))
      ).length
    }
  ];

  if (profileDiagnosesQuery.isFetching) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <div>
          <H3 className='text-balance'>{t('profileDiagnosis.title')}</H3>
          <p className='mt-2 max-w-2xl text-sm text-muted-foreground text-pretty'>
            Patient problem list with severity, status, symptoms, treatment, and clinical follow-up context.
          </p>
        </div>
        <Button asChild>
          <Link href='/medical-data/diagnosis/create'>
            <Plus className='size-4' />
            {t('profileDiagnosis.addButton')}
          </Link>
        </Button>
      </div>

      <div className='grid gap-3 md:grid-cols-4'>
        <MedicMetric
          icon={Activity}
          label='Active problems'
          value={activeCount}
          variant={activeCount ? 'default' : 'outline'}
        />
        <MedicMetric
          icon={AlertTriangle}
          label='High severity'
          value={highSeverityCount}
          variant={highSeverityCount ? 'destructive' : 'outline'}
        />
        <MedicMetric
          icon={ClipboardList}
          label='Needs review'
          value={needsReviewCount}
          variant={needsReviewCount ? 'yellow' : 'outline'}
        />
        <MedicMetric
          icon={HeartPulse}
          label='Chronic'
          value={chronicCount}
          variant={chronicCount ? 'red' : 'outline'}
        />
      </div>

      <MedicToolbar>
        <div className='flex flex-col gap-3'>
          <div className='relative min-w-0 flex-1'>
            <Search className='pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground' />
            <Input
              className='h-9 pl-9'
              placeholder='Search condition, code, symptom, doctor, treatment'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className='overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
            <div className='flex min-w-max gap-2'>
              {filters.map((item) => (
                <Button
                  key={item.key}
                  type='button'
                  size='sm'
                  variant={filter === item.key ? 'default' : 'outline'}
                  className='h-9 shrink-0'
                  onClick={() => setFilter(item.key)}
                  aria-pressed={filter === item.key}
                >
                  {item.label}
                  <span className='tabular-nums opacity-70'>{item.count}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      </MedicToolbar>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]'>
        <MedicPanel className='overflow-hidden'>
          <div className='border-b border-border p-4'>
            <div className='flex items-center justify-between gap-3'>
              <div className='font-medium'>Problem list</div>
              <Badge variant='outline'>{filteredDiagnoses.length} shown</Badge>
            </div>
          </div>

          {filteredDiagnoses.length === 0 ? (
            <div className='space-y-4 p-8 text-center'>
              <div className='mx-auto flex size-11 items-center justify-center rounded-lg border border-border bg-muted/40 text-primary'>
                <FileText className='size-5' />
              </div>
              <div>
                <div className='font-medium'>No matching conditions</div>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Adjust the search or create the first patient condition.
                </p>
              </div>
              <Button asChild size='sm'>
                <Link href='/medical-data/diagnosis/create'>Add condition</Link>
              </Button>
            </div>
          ) : (
            <div>
              {filteredDiagnoses.map((diagnosis) => (
                <ProblemRow
                  key={diagnosis.id}
                  diagnosis={diagnosis}
                  selected={selectedDiagnosis?.id === diagnosis.id}
                  severityLabel={getSeverityLabel(diagnosis.severity)}
                  severityVariant={getSeverityBadgeVariant(diagnosis.severity)}
                  statusLabel={getStatusLabel(diagnosis.status)}
                  statusVariant={getStatusBadgeVariant(diagnosis.status)}
                  needsReview={isNeedsReview(diagnosis)}
                  onSelect={() => setSelectedId(diagnosis.id)}
                />
              ))}
            </div>
          )}
        </MedicPanel>

        <aside className='space-y-4'>
          <Card className='rounded-lg shadow-none'>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Stethoscope className='size-4' />
                Clinical detail
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              {selectedDiagnosis ? (
                <>
                  <div>
                    <div className='text-lg font-semibold leading-tight text-balance'>
                      {selectedDiagnosis.diagnosis?.name ?? 'Uncatalogued diagnosis'}
                    </div>
                    <div className='mt-1 text-sm text-muted-foreground'>
                      {[selectedDiagnosis.diagnosis?.codingSystem, selectedDiagnosis.diagnosis?.code]
                        .filter(Boolean)
                        .join(' · ') || selectedDiagnosis.diagnosisId}
                    </div>
                  </div>

                  <div className='flex flex-wrap gap-2'>
                    <Badge variant={getSeverityBadgeVariant(selectedDiagnosis.severity)}>
                      {getSeverityLabel(selectedDiagnosis.severity)}
                    </Badge>
                    <Badge variant={getStatusBadgeVariant(selectedDiagnosis.status)}>
                      {getStatusLabel(selectedDiagnosis.status)}
                    </Badge>
                    {selectedDiagnosis.isActive && <Badge variant='outline'>Active</Badge>}
                  </div>

                  <MedicClinicalDetail label='Symptoms' value={selectedDiagnosis.personalSymptoms} />
                  <MedicClinicalDetail label='Triggers' value={selectedDiagnosis.personalTriggers} />
                  <MedicClinicalDetail label='Treatment' value={selectedDiagnosis.treatment} />
                  <MedicClinicalDetail label='Notes' value={selectedDiagnosis.notes} />

                  <div className='grid gap-3 rounded-lg border border-border bg-muted/25 p-3 text-sm'>
                    <div className='flex items-center justify-between gap-3'>
                      <span className='text-muted-foreground'>First observed</span>
                      <span className='font-medium'>{dateOnly(selectedDiagnosis.firstObserved)}</span>
                    </div>
                    <div className='flex items-center justify-between gap-3'>
                      <span className='text-muted-foreground'>Last occurrence</span>
                      <span className='font-medium'>{dateOnly(selectedDiagnosis.lastOccurrence)}</span>
                    </div>
                    <div className='flex items-center justify-between gap-3'>
                      <span className='text-muted-foreground'>Diagnosed by</span>
                      <span className='font-medium'>{selectedDiagnosis.diagnosedBy || '-'}</span>
                    </div>
                  </div>

                  <div className='flex flex-wrap gap-2'>
                    <Button asChild size='sm'>
                      <Link href={`/medical-data/diagnosis/${selectedDiagnosis.id}`}>
                        <Pencil className='size-4' />
                        Edit
                      </Link>
                    </Button>
                    <Button variant='outline' size='sm' onClick={() => setDeleteTarget(selectedDiagnosis)}>
                      <Trash2 className='size-4 text-red-500' />
                      Delete
                    </Button>
                  </div>
                </>
              ) : (
                <p className='text-sm text-muted-foreground'>Select a condition to see clinical detail.</p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete condition?</DialogTitle>
            <DialogDescription>
              This removes the condition from the current patient profile. The action should only be used for incorrect
              entries.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant='outline'>Cancel</Button>
            </DialogClose>
            <Button
              variant='destructive'
              disabled={!deleteTarget || deleteProfileDiagnosisMutation.isPending}
              onClick={() => {
                if (!deleteTarget) return;
                deleteProfileDiagnosisMutation.mutate({ id: deleteTarget.id });
                setDeleteTarget(null);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const ProblemRow = ({
  diagnosis,
  selected,
  severityLabel,
  severityVariant,
  statusLabel,
  statusVariant,
  needsReview,
  onSelect
}: {
  diagnosis: ProfileDiagnosisRow;
  selected: boolean;
  severityLabel: string;
  severityVariant: BadgeVariant;
  statusLabel: string;
  statusVariant: BadgeVariant;
  needsReview: boolean;
  onSelect: () => void;
}) => (
  <MedicWorklistRow selected={selected} onClick={onSelect}>
    <div className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-center'>
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='truncate font-medium'>{diagnosis.diagnosis?.name ?? 'Uncatalogued diagnosis'}</span>
          {diagnosis.diagnosis?.code && <MedicStatusBadge>{diagnosis.diagnosis.code}</MedicStatusBadge>}
          {needsReview && (
            <MedicStatusBadge variant='yellow' icon={AlertTriangle}>
              Review
            </MedicStatusBadge>
          )}
        </div>
        <div className='mt-2 grid gap-2 text-sm text-muted-foreground md:grid-cols-3'>
          <span className='flex min-w-0 items-center gap-1.5'>
            <ShieldCheck className='size-3.5 shrink-0' />
            {diagnosis.diagnosedBy || 'No clinician recorded'}
          </span>
          <span className='flex items-center gap-1.5'>
            <CalendarDays className='size-3.5' />
            {dateOnly(diagnosis.firstObserved || diagnosis.createdAt)}
          </span>
          <span className='truncate'>
            {diagnosis.treatment || diagnosis.personalSymptoms || 'No treatment note yet'}
          </span>
        </div>
      </div>

      <div className='flex flex-wrap gap-2 lg:justify-end'>
        <MedicStatusBadge variant={severityVariant}>{severityLabel}</MedicStatusBadge>
        <MedicStatusBadge variant={statusVariant}>{statusLabel}</MedicStatusBadge>
        {diagnosis.isActive ? (
          <MedicStatusBadge icon={Activity}>Active</MedicStatusBadge>
        ) : (
          <MedicStatusBadge variant='secondary' icon={CheckCircle2}>
            Inactive
          </MedicStatusBadge>
        )}
      </div>
    </div>
  </MedicWorklistRow>
);
