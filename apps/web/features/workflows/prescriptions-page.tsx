'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Pill,
  Plus,
  ShieldAlert,
  Stethoscope
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type PrescriptionTone = 'green' | 'amber' | 'red' | 'blue';

const prescriptionMetrics = [
  { label: 'Active prescriptions', value: '214', icon: Pill },
  { label: 'Detected interactions', value: '1', icon: ShieldAlert, tone: 'red' as const },
  { label: 'Renewals requested', value: '7', icon: ClipboardList, tone: 'amber' as const },
  { label: 'Pharmacy validated 24h', value: '96', icon: CheckCircle2, tone: 'green' as const }
];

const prescriptions = [
  {
    initials: 'RA',
    patient: 'Reda Amrani',
    medication: 'Heparin',
    dose: '5000 UI 2x/day',
    prescriber: 'Dr. Chaibi',
    status: 'Suspended',
    tone: 'red' as const,
    note: 'Major interaction with aspirin and INR 3.8.'
  },
  {
    initials: 'FH',
    patient: 'Fatima Hadj',
    medication: 'Amlodipine',
    dose: '10 mg 1x/day',
    prescriber: 'Dr. Benali',
    status: 'Active',
    tone: 'green' as const,
    note: 'Hypertension follow-up.'
  },
  {
    initials: 'FH',
    patient: 'Fatima Hadj',
    medication: 'Metformin',
    dose: '850 mg 2x/day',
    prescriber: 'Dr. Benali',
    status: 'Active',
    tone: 'green' as const,
    note: 'Diabetes type 2. HbA1c rising.'
  },
  {
    initials: 'NK',
    patient: 'Nadia Kaci',
    medication: 'Noradrenaline',
    dose: '0.3 ug/kg/min',
    prescriber: 'Dr. Mansouri',
    status: 'IV continuous',
    tone: 'red' as const,
    note: 'ICU sepsis monitoring.'
  }
];

export const PrescriptionsPage = () => {
  const [selected, setSelected] = useState(prescriptions[0]!);

  return (
    <main className='mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-3 pb-10 md:px-6'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>Prescriptions</h1>
              <Badge variant='outline'>Medication safety</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              Medication workflow adapted from the HIS screen: active prescriptions, renewals, pharmacy validation, and
              interaction alerts that route back into clinical review.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='secondary'>
              <Link href='/stock-pharmacy'>
                <Pill className='size-4' />
                Stock / pharmacy
              </Link>
            </Button>
            <Button asChild>
              <Link href='/medical-data/consultations'>
                <Plus className='size-4' />
                New from consultation
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' aria-label='Prescription summary'>
        {prescriptionMetrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section className='rounded-lg border border-red-200 bg-red-50/70 p-4 text-sm text-red-700 shadow-sm'>
        <div className='flex items-start gap-2'>
          <AlertTriangle className='mt-0.5 size-4 shrink-0' />
          <div>
            <span className='font-semibold'>Major interaction:</span> Heparin + aspirin for{' '}
            <span className='font-semibold text-foreground'>Reda Amrani</span> - hemorrhagic risk (INR 3.8). Heparin
            suspended by Dr. Chaibi.
          </div>
        </div>
      </section>

      <section className='grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
          <div className='flex items-center justify-between gap-3 border-b border-border p-4'>
            <div>
              <div className='flex items-center gap-2'>
                <Pill className='size-5 text-primary' />
                <h2 className='text-lg font-semibold tracking-tight'>Active prescriptions</h2>
              </div>
              <p className='mt-1 text-sm text-muted-foreground'>Click a patient row to inspect medication context.</p>
            </div>
            <Badge variant='outline'>{prescriptions.length} shown</Badge>
          </div>

          <div className='overflow-x-auto'>
            <div className='min-w-[760px]'>
              <div className='grid grid-cols-[90px_1.2fr_1fr_1fr_1fr] gap-4 border-b border-border px-4 py-3 text-xs font-semibold uppercase text-muted-foreground'>
                <div>Patient</div>
                <div>Medication</div>
                <div>Dosage</div>
                <div>Prescriber</div>
                <div>Status</div>
              </div>
              {prescriptions.map((item) => (
                <button
                  key={`${item.patient}-${item.medication}`}
                  type='button'
                  className={cn(
                    'grid w-full grid-cols-[90px_1.2fr_1fr_1fr_1fr] gap-4 px-4 py-4 text-left transition-colors hover:bg-muted/35',
                    selected.patient === item.patient && selected.medication === item.medication && 'bg-muted/45'
                  )}
                  onClick={() => setSelected(item)}
                >
                  <div className='flex items-center gap-3'>
                    <span className='flex size-8 items-center justify-center rounded-lg border border-border bg-muted/30 text-xs font-semibold text-primary'>
                      {item.initials}
                    </span>
                    <span className='font-medium'>{item.patient}</span>
                  </div>
                  <div className='font-medium'>{item.medication}</div>
                  <div className='text-muted-foreground'>{item.dose}</div>
                  <div className='text-muted-foreground'>{item.prescriber}</div>
                  <div>
                    <Badge variant={toneBadge(item.tone)}>{item.status}</Badge>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
          <div className='flex items-center gap-2'>
            <Stethoscope className='size-5 text-primary' />
            <h2 className='text-lg font-semibold tracking-tight'>Medication context</h2>
          </div>
          <div className='mt-4 rounded-lg border border-border bg-muted/15 p-4'>
            <div className='text-xl font-semibold'>{selected.patient}</div>
            <div className='mt-1 text-sm text-muted-foreground'>{selected.medication}</div>
            <div className='mt-3'>
              <Badge variant={toneBadge(selected.tone)}>{selected.status}</Badge>
            </div>
            <p className='mt-3 text-sm leading-6 text-muted-foreground'>{selected.note}</p>
          </div>
          <div className='mt-4 grid gap-2 text-sm'>
            <DetailRow label='Prescription source' value='Consultation note + pharmacy validation queue' />
            <DetailRow label='Safety review' value='Interactions should be resolved before renewal or patient publication' />
            <DetailRow label='Evidence' value='Labs, prescriptions, stock movement, prescriber identity' />
          </div>
          <Button asChild className='mt-5 w-full justify-start'>
            <Link href='/documents'>
              <FileText className='size-4' />
              Open medication documents
            </Link>
          </Button>
        </aside>
      </section>
    </main>
  );
};

const MetricCard = ({
  icon: Icon,
  label,
  value,
  tone = 'blue'
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone?: PrescriptionTone;
}) => (
  <div className='rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex min-h-24 items-start justify-between gap-3'>
      <div>
        <div className='text-sm font-medium text-muted-foreground'>{label}</div>
        <div className='mt-2 text-3xl font-semibold tracking-tight tabular-nums'>{value}</div>
      </div>
      <span className={cn('flex size-9 items-center justify-center rounded-lg border', toneBox(tone))}>
        <Icon className='size-4' />
      </span>
    </div>
  </div>
);

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-muted/15 p-3'>
    <div className='text-xs font-semibold text-muted-foreground'>{label}</div>
    <div className='mt-1 text-sm'>{value}</div>
  </div>
);

const toneBadge = (tone: PrescriptionTone) =>
  tone === 'red' ? 'red' : tone === 'amber' ? 'yellow' : tone === 'green' ? 'green' : 'blue';

const toneBox = (tone: PrescriptionTone) =>
  tone === 'red'
    ? 'border-red-200 bg-red-50 text-red-700'
    : tone === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : tone === 'green'
        ? 'border-green-200 bg-green-50 text-green-700'
        : 'border-blue-200 bg-blue-50 text-blue-700';

export default PrescriptionsPage;
