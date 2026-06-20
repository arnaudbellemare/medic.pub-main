'use client';

import { useClinicalSessions } from '../clinical-session/use-clinical-sessions';
import { useCreateClinicalSession } from '../clinical-session/use-create-clinical-session';
import { MedicPanel, MedicStatusBadge, MedicSurface } from '@/components/medic-design-system';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { Textarea } from '@repo/ui/components/textarea';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Droplets,
  Eye,
  HeartPulse,
  Save,
  Stethoscope
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

type Specialty = 'CARDIOLOGY' | 'DIALYSIS' | 'OPHTHALMOLOGY' | 'REANIMATION';
type BadgeVariant = BadgeProps['variant'];

type SpecialtyField = {
  label: string;
  key: string;
  placeholder: string;
  unit?: string;
};

type SpecialtyConfig = {
  description: string;
  fields: SpecialtyField[];
  icon: LucideIcon;
  label: string;
  protocolFocus: string;
};

const specialtyConfig: Record<Specialty, SpecialtyConfig> = {
  CARDIOLOGY: {
    label: 'Cardiology',
    description: 'Follow-up, chest pain, ECG, blood pressure, and cardiovascular risk review.',
    icon: HeartPulse,
    protocolFocus: 'Vitals + ECG summary',
    fields: [
      { label: 'Blood pressure', key: 'bloodPressure', placeholder: '132/84', unit: 'mmHg' },
      { label: 'Heart rate', key: 'heartRate', placeholder: '74', unit: 'bpm' },
      { label: 'ECG summary', key: 'ecgSummary', placeholder: 'Sinus rhythm, no acute changes' },
      { label: 'Chest pain score', key: 'chestPainScore', placeholder: '0-10' }
    ]
  },
  DIALYSIS: {
    label: 'Dialysis',
    description: 'Session preparation with pre/post weight, ultrafiltration, and access-site review.',
    icon: Droplets,
    protocolFocus: 'Weights + access site',
    fields: [
      { label: 'Pre weight', key: 'preWeight', placeholder: '74.2', unit: 'kg' },
      { label: 'Post weight', key: 'postWeight', placeholder: '72.8', unit: 'kg' },
      { label: 'UF goal', key: 'ufGoal', placeholder: '1.4', unit: 'L' },
      { label: 'Access site', key: 'accessSite', placeholder: 'Left AV fistula, clean' }
    ]
  },
  OPHTHALMOLOGY: {
    label: 'Ophthalmology',
    description: 'Vision and pressure capture before specialist review or imaging follow-up.',
    icon: Eye,
    protocolFocus: 'Acuity + IOP',
    fields: [
      { label: 'Visual acuity OD', key: 'visualAcuityOd', placeholder: '20/25' },
      { label: 'Visual acuity OS', key: 'visualAcuityOs', placeholder: '20/30' },
      { label: 'IOP OD', key: 'iopOd', placeholder: '15', unit: 'mmHg' },
      { label: 'IOP OS', key: 'iopOs', placeholder: '16', unit: 'mmHg' }
    ]
  },
  REANIMATION: {
    label: 'Reanimation',
    description: 'Critical-care review for neurologic status, ventilation, support, and severity scoring.',
    icon: Activity,
    protocolFocus: 'GCS + ventilation',
    fields: [
      { label: 'GCS', key: 'gcs', placeholder: '15' },
      { label: 'Ventilation mode', key: 'ventilationMode', placeholder: 'Room air, NIV, invasive' },
      { label: 'Vasoactive support', key: 'vasoactiveSupport', placeholder: 'None, norepinephrine dose...' },
      { label: 'SOFA score', key: 'sofaScore', placeholder: '0-24' }
    ]
  }
};

const specialties = Object.keys(specialtyConfig) as Specialty[];

export const SpecialtyFormsPage = () => {
  const createSession = useCreateClinicalSession();
  const sessionsQuery = useClinicalSessions();
  const [specialty, setSpecialty] = useState<Specialty>('CARDIOLOGY');
  const [values, setValues] = useState<Record<string, string>>({});
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');

  const config = specialtyConfig[specialty];
  const fields = config.fields;
  const completed = fields.filter((field) => values[field.key]?.trim()).length;
  const missingFields = fields.filter((field) => !values[field.key]?.trim());
  const hasConclusion = assessment.trim().length > 0 && plan.trim().length > 0;
  const canSign = completed === fields.length && hasConclusion;
  const progress = Math.round((completed / fields.length) * 100);
  const Icon = config.icon;

  const recentSessions = useMemo(
    () => (sessionsQuery.data ?? []).filter((session) => session.specialty === specialty).slice(0, 4),
    [sessionsQuery.data, specialty]
  );

  const structuredInputs = Object.fromEntries(fields.map((field) => [field.key, values[field.key] ?? '']));

  const save = async (requestedStatus: 'NEEDS_REVIEW' | 'SIGNED') => {
    const savedStatus = requestedStatus === 'SIGNED' && canSign ? 'SIGNED' : 'NEEDS_REVIEW';

    await createSession.mutateAsync({
      title: `${config.label} structured session`,
      specialty,
      status: savedStatus,
      reasonForVisit: reasonForVisit || `${config.label} specialty session`,
      structuredInputs,
      assessment,
      treatmentPlan: plan,
      signedAt: savedStatus === 'SIGNED' ? new Date().toISOString() : undefined
    });
  };

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <div>
          <H2>Specialty forms</H2>
          <p className='mt-2 max-w-2xl text-sm text-muted-foreground text-pretty'>
            Guided specialty sessions with required measurements, assessment, plan, and review status.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' disabled={createSession.isPending} onClick={() => save('NEEDS_REVIEW')}>
            <Save className='size-4' />
            Save for review
          </Button>
          <Button disabled={!canSign || createSession.isPending} onClick={() => save('SIGNED')}>
            <ClipboardCheck className='size-4' />
            Sign session
          </Button>
        </div>
      </div>

      <MedicPanel className='p-2'>
        <div className='overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          <div className='flex min-w-max gap-1'>
            {specialties.map((value) => {
              const specialtyItem = specialtyConfig[value];
              const SpecialtyIcon = specialtyItem.icon;
              const active = value === specialty;

              return (
                <button
                  key={value}
                  type='button'
                  className={cn(
                    'flex min-w-[190px] items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors',
                    active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                  aria-pressed={active}
                  onClick={() => setSpecialty(value)}
                >
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md border', active ? 'border-primary-foreground/20 bg-primary-foreground/10' : 'border-border bg-muted/30 text-primary')}>
                    <SpecialtyIcon className='size-4' />
                  </span>
                  <span className='min-w-0'>
                    <span className='block truncate font-medium'>{specialtyItem.label}</span>
                    <span className={cn('block truncate text-xs', active ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                      {specialtyItem.protocolFocus}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </MedicPanel>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <div className='space-y-4'>
          <MedicPanel className='p-4'>
            <div className='grid gap-4 md:grid-cols-[1fr_220px] md:items-center'>
              <div className='flex gap-3'>
                <span className='flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/30 text-primary'>
                  <Icon className='size-5' />
                </span>
                <div>
                  <div className='font-semibold'>{config.label} session</div>
                  <p className='mt-1 text-sm text-muted-foreground text-pretty'>{config.description}</p>
                </div>
              </div>

              <div>
                <div className='flex items-center justify-between text-sm'>
                  <span className='text-muted-foreground'>Required fields</span>
                  <span className='font-medium tabular-nums'>
                    {completed}/{fields.length}
                  </span>
                </div>
                <div className='mt-2 h-2 overflow-hidden rounded-full bg-muted'>
                  <div className='h-full rounded-full bg-primary' style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          </MedicPanel>

          <MedicPanel className='p-4'>
            <div className='flex items-center gap-2 text-base font-semibold'>
                <Stethoscope className='size-4' />
                Patient context
            </div>
            <div className='mt-4'>
              <div className='space-y-2'>
                <Label htmlFor='reason-for-visit'>Reason for visit</Label>
                <Textarea
                  id='reason-for-visit'
                  className='min-h-20'
                  placeholder='Short clinical reason for this specialty session'
                  value={reasonForVisit}
                  onChange={(event) => setReasonForVisit(event.target.value)}
                />
              </div>
            </div>
          </MedicPanel>

          <MedicPanel className='p-4'>
            <div className='flex items-center gap-2 text-base font-semibold'>
                <ClipboardList className='size-4' />
                Required measurements
            </div>
            <div className='mt-4 grid gap-4 md:grid-cols-2'>
              {fields.map((field) => (
                <div key={field.key} className='space-y-2'>
                  <div className='flex items-center justify-between gap-3'>
                    <Label htmlFor={`specialty-field-${field.key}`}>{field.label}</Label>
                    {values[field.key]?.trim() ? (
                      <CheckCircle2 className='size-4 text-green-600' />
                    ) : (
                      <AlertCircle className='size-4 text-muted-foreground' />
                    )}
                  </div>
                  <div className='relative'>
                    <Input
                      id={`specialty-field-${field.key}`}
                      className={field.unit ? 'pr-16' : undefined}
                      placeholder={field.placeholder}
                      value={values[field.key] ?? ''}
                      onChange={(event) =>
                        setValues((currentValues) => ({ ...currentValues, [field.key]: event.target.value }))
                      }
                    />
                    {field.unit && (
                      <span className='pointer-events-none absolute right-3 top-2.5 text-sm text-muted-foreground'>
                        {field.unit}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </MedicPanel>

          <MedicPanel className='p-4'>
            <div className='text-base font-semibold'>Clinical conclusion</div>
            <div className='mt-4 grid gap-4 md:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='clinical-assessment'>Assessment</Label>
                <Textarea
                  id='clinical-assessment'
                  className='min-h-28'
                  placeholder='Clinical interpretation, changes, risks'
                  value={assessment}
                  onChange={(event) => setAssessment(event.target.value)}
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='clinical-plan'>Plan</Label>
                <Textarea
                  id='clinical-plan'
                  className='min-h-28'
                  placeholder='Treatment, follow-up, next action'
                  value={plan}
                  onChange={(event) => setPlan(event.target.value)}
                />
              </div>
            </div>
          </MedicPanel>
        </div>

        <aside className='space-y-4'>
          <MedicPanel className='p-4'>
            <div className='text-base font-semibold'>Readiness</div>
            <div className='mt-4 space-y-4'>
              <ReadinessRow label='Specialty selected' done variant='green' />
              <ReadinessRow label='Required measurements' done={completed === fields.length} />
              <ReadinessRow label='Assessment and plan' done={hasConclusion} />

              <div className='rounded-lg border border-border bg-muted/25 p-3'>
                <div className='flex items-center justify-between gap-3'>
                  <span className='text-sm font-medium'>Session status</span>
                  <MedicStatusBadge variant={canSign ? 'green' : 'yellow'}>
                    {canSign ? 'Ready to sign' : 'Needs review'}
                  </MedicStatusBadge>
                </div>
                {missingFields.length > 0 && (
                  <div className='mt-3 text-sm text-muted-foreground'>
                    Missing: {missingFields.map((field) => field.label).join(', ')}
                  </div>
                )}
              </div>
            </div>
          </MedicPanel>

          <MedicPanel className='p-4'>
            <div className='text-base font-semibold'>Recent {config.label.toLowerCase()} sessions</div>
            <div className='mt-4 space-y-2'>
              {recentSessions.length === 0 ? (
                <MedicSurface className='p-3 text-sm text-muted-foreground'>
                  No recent sessions for this specialty.
                </MedicSurface>
              ) : (
                recentSessions.map((session) => (
                  <MedicSurface key={session.id} className='p-3 text-sm'>
                    <div className='font-medium'>{session.title}</div>
                    <div className='mt-2 flex items-center justify-between gap-3'>
                      <MedicStatusBadge variant={session.status === 'SIGNED' ? 'green' : 'outline'}>
                        {session.status}
                      </MedicStatusBadge>
                      <span className='text-muted-foreground'>
                        {session.createdAt ? new Date(session.createdAt).toLocaleDateString() : '-'}
                      </span>
                    </div>
                  </MedicSurface>
                ))
              )}
            </div>
          </MedicPanel>
        </aside>
      </div>
    </div>
  );
};

const ReadinessRow = ({ label, done, variant }: { label: string; done: boolean; variant?: BadgeVariant }) => (
  <div className='flex items-center justify-between gap-3 text-sm'>
    <span className='text-muted-foreground'>{label}</span>
    <MedicStatusBadge variant={done ? (variant ?? 'green') : 'outline'}>{done ? 'Done' : 'Open'}</MedicStatusBadge>
  </div>
);
