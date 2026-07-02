'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FlaskConical,
  Microscope,
  Search,
  Sparkles,
  UserRound
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type LabTone = 'green' | 'amber' | 'red' | 'blue';

const labMetrics = [
  { label: 'Analyses today', value: '86', icon: FlaskConical },
  { label: 'Critical values', value: '4', icon: AlertTriangle, tone: 'red' as const },
  { label: 'Pending', value: '19', icon: Search, tone: 'amber' as const },
  { label: 'Validated', value: '63', icon: CheckCircle2, tone: 'green' as const }
];

const labResults = [
  { label: 'HbA1c', value: '7.1 %', range: '4.0 - 5.6 %', status: 'Elevated', tone: 'amber' as const },
  { label: 'Creatinine', value: '78', range: 'umol/L · 50-110', status: 'Normal', tone: 'green' as const },
  { label: 'LDL', value: '2.4 g/L', range: '< 1.6', status: 'High', tone: 'amber' as const },
  { label: 'Blood sugar', value: '1.28 g/L', range: '0.70 - 1.10', status: 'Borderline', tone: 'amber' as const }
];

const criticalValues = [
  { patient: 'Reda Amrani', value: 'INR 3.8' },
  { patient: 'Nadia Kaci', value: 'Lactate 3.2' },
  { patient: 'Youcef Brahimi', value: 'Troponin 0.9' }
];

const labQueue = [
  {
    time: '08:12',
    title: 'Bilan - Fatima Hadj',
    detail: 'HbA1c elevated, creatinine normal. OCR source dated 02/04/2025.',
    status: 'Needs review',
    tone: 'amber' as const
  },
  {
    time: '08:35',
    title: 'Troponin - Youcef Brahimi',
    detail: 'Positive troponin, ACS pathway attached to emergency worklist.',
    status: 'Critical',
    tone: 'red' as const
  },
  {
    time: '09:05',
    title: 'Creatinine - Karim Bouzid',
    detail: 'Dialysis patient trend ready for nephrology validation.',
    status: 'Pending',
    tone: 'blue' as const
  }
];

type LabQueueItem = (typeof labQueue)[number];

const defaultLabQueueItem: LabQueueItem = labQueue[0] ?? {
  time: '--:--',
  title: 'No selected result',
  detail: 'Select a lab queue item to inspect evidence and next action.',
  status: 'Pending',
  tone: 'blue' as const
};

export const LaboratoryResultsPage = () => {
  const [selected, setSelected] = useState<LabQueueItem>(defaultLabQueueItem);

  return (
    <main className='mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-3 pb-10 md:px-6'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>Laboratory results</h1>
              <Badge variant='outline'>OCR + AI review</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              Daily lab queue adapted from the HIS workflow: critical values, OCR results, patient-matched panels, and
              professional validation before filing to the record.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='secondary'>
              <Link href='/documents'>
                <FileText className='size-4' />
                Lab documents
              </Link>
            </Button>
            <Button asChild>
              <Link href='/clinical-inbox'>
                <AlertTriangle className='size-4' />
                Clinical inbox
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' aria-label='Laboratory summary'>
        {labMetrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section className='rounded-lg border border-red-200 bg-red-50/70 p-4 text-sm text-red-700 shadow-sm'>
        <div className='flex flex-wrap items-center gap-3'>
          <AlertTriangle className='size-4 shrink-0' />
          <span className='font-semibold'>Critical values:</span>
          {criticalValues.map((item) => (
            <span key={`${item.patient}-${item.value}`} className='inline-flex items-center gap-2'>
              <span className='font-medium text-foreground'>{item.patient}</span>
              <span>{item.value}</span>
            </span>
          ))}
        </div>
      </section>

      <section className='grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <div className='space-y-5'>
          <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
            <div className='flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between'>
              <div>
                <div className='flex items-center gap-2'>
                  <Microscope className='size-5 text-primary' />
                  <h2 className='text-lg font-semibold tracking-tight'>Lab panel - Fatima Hadj</h2>
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>Structured results extracted from an OCR source.</p>
              </div>
              <Badge variant='default'>OCR · 02/04/2025</Badge>
            </div>
            <div className='grid gap-3 p-4 md:grid-cols-2'>
              {labResults.map((result) => (
                <div key={result.label} className='rounded-lg border border-border bg-muted/15 p-4'>
                  <div className='flex items-start justify-between gap-3'>
                    <div>
                      <div className='font-medium'>{result.label}</div>
                      <div className={cn('mt-3 text-3xl font-semibold tabular-nums', toneText(result.tone))}>
                        {result.value}
                      </div>
                      <div className='mt-1 text-sm text-muted-foreground'>{result.range}</div>
                    </div>
                    <Badge variant={toneBadge(result.tone)}>{result.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
            <div className='border-t border-border bg-amber-50/70 p-4 text-sm text-amber-700'>
              <div className='flex items-start gap-2'>
                <Sparkles className='mt-0.5 size-4 shrink-0' />
                <span>
                  AI: HbA1c rising. Therapeutic adjustment should be reviewed by the care team before patient-visible
                  publication.
                </span>
              </div>
            </div>
          </section>

          <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
            <div className='border-b border-border p-4'>
              <h2 className='text-lg font-semibold tracking-tight'>Validation queue</h2>
              <p className='mt-1 text-sm text-muted-foreground'>Click a result to inspect evidence and next action.</p>
            </div>
            <div className='divide-y divide-border'>
              {labQueue.map((item) => (
                <button
                  key={`${item.time}-${item.title}`}
                  type='button'
                  className={cn(
                    'grid w-full gap-3 p-4 text-left transition-colors hover:bg-muted/35 md:grid-cols-[80px_minmax(0,1fr)_120px]',
                    selected.title === item.title && 'bg-muted/45'
                  )}
                  onClick={() => setSelected(item)}
                >
                  <div className='font-semibold text-muted-foreground tabular-nums'>{item.time}</div>
                  <div className='min-w-0'>
                    <div className='truncate font-medium'>{item.title}</div>
                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
                  </div>
                  <Badge variant={toneBadge(item.tone)}>{item.status}</Badge>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
          <div className='flex items-center gap-2'>
            <UserRound className='size-5 text-primary' />
            <h2 className='text-lg font-semibold tracking-tight'>Selected result</h2>
          </div>
          <div className='mt-4 rounded-lg border border-border bg-muted/15 p-4'>
            <div className='text-sm text-muted-foreground'>{selected.time}</div>
            <div className='mt-1 text-xl font-semibold'>{selected.title}</div>
            <p className='mt-2 text-sm leading-6 text-muted-foreground'>{selected.detail}</p>
            <div className='mt-4'>
              <Badge variant={toneBadge(selected.tone)}>{selected.status}</Badge>
            </div>
          </div>
          <div className='mt-4 space-y-2 text-sm'>
            <DetailRow label='Source' value='OCR lab document + patient match' />
            <DetailRow label='Next step' value='Validate abnormal values before filing to timeline' />
            <DetailRow label='Connected routes' value='Documents, Clinical inbox, Timeline' />
          </div>
          <Button asChild className='mt-5 w-full justify-start'>
            <Link href='/medical-data/timeline'>
              <FileText className='size-4' />
              Open patient timeline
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
  tone?: LabTone;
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

const toneBadge = (tone: LabTone) =>
  tone === 'red' ? 'red' : tone === 'amber' ? 'yellow' : tone === 'green' ? 'green' : 'blue';

const toneText = (tone: LabTone) =>
  tone === 'red'
    ? 'text-red-600'
    : tone === 'amber'
      ? 'text-amber-600'
      : tone === 'green'
        ? 'text-primary'
        : 'text-blue-700';

const toneBox = (tone: LabTone) =>
  tone === 'red'
    ? 'border-red-200 bg-red-50 text-red-700'
    : tone === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : tone === 'green'
        ? 'border-green-200 bg-green-50 text-green-700'
        : 'border-blue-200 bg-blue-50 text-blue-700';

export default LaboratoryResultsPage;
