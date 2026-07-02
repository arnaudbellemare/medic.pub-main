'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  RadioTower,
  Search,
  Send,
  ShieldAlert,
  TrendingUp
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type DiseaseStatus = 'threshold' | 'cluster' | 'stable' | 'down' | 'watch';

type DiseaseSignal = {
  id: string;
  name: string;
  cases7d: number;
  trendLabel: string;
  trendValue: number;
  trendDirection: 'up' | 'flat' | 'down';
  status: DiseaseStatus;
  statusLabel: string;
  context: string;
  nextAction: string;
  declaration: string;
};

type SummaryMetric = {
  label: string;
  value: string;
  detail?: string;
  icon: LucideIcon;
  variant: 'blue' | 'red' | 'yellow' | 'green';
};

const weeklySignals = [
  { day: 'L', label: 'Monday', value: 4 },
  { day: 'M', label: 'Tuesday', value: 6 },
  { day: 'M', label: 'Wednesday', value: 5 },
  { day: 'J', label: 'Thursday', value: 7 },
  { day: 'V', label: 'Friday', value: 8 },
  { day: 'S', label: 'Saturday', value: 6 },
  { day: 'D', label: 'Sunday', value: 5 }
];

const diseaseSignals: DiseaseSignal[] = [
  {
    id: 'flu',
    name: 'Grippe saisonnière',
    cases7d: 24,
    trendLabel: '+18 %',
    trendValue: 18,
    trendDirection: 'up',
    status: 'threshold',
    statusLabel: 'Seuil proche',
    context: 'Emergency and general practice reports are rising across the current week.',
    nextAction: 'Review threshold packet and prepare automatic declaration evidence.',
    declaration: 'ARS pre-alert packet ready'
  },
  {
    id: 'gastro',
    name: 'Gastro-entérite',
    cases7d: 9,
    trendLabel: '+12 %',
    trendValue: 12,
    trendDirection: 'up',
    status: 'cluster',
    statusLabel: 'Cluster pédiatrie',
    context: 'Pediatric cases are grouped around the same care unit and intake window.',
    nextAction: 'Confirm cluster metadata and notify the pediatric lead.',
    declaration: 'Cluster note drafted'
  },
  {
    id: 'covid',
    name: 'COVID-19',
    cases7d: 5,
    trendLabel: 'Stable',
    trendValue: 0,
    trendDirection: 'flat',
    status: 'stable',
    statusLabel: 'Stable',
    context: 'Case count is steady with no threshold movement during this reporting window.',
    nextAction: 'Keep passive monitoring active.',
    declaration: 'No declaration required'
  },
  {
    id: 'measles',
    name: 'Rougeole',
    cases7d: 2,
    trendLabel: 'En baisse',
    trendValue: -1,
    trendDirection: 'down',
    status: 'down',
    statusLabel: 'En baisse',
    context: 'Reported cases are decreasing after earlier isolation and contact checks.',
    nextAction: 'Keep the signal on the weekly watchlist until zero cases.',
    declaration: 'Watchlist entry updated'
  },
  {
    id: 'meningitis',
    name: 'Méningite',
    cases7d: 1,
    trendLabel: 'Vigilance',
    trendValue: 0,
    trendDirection: 'flat',
    status: 'watch',
    statusLabel: 'Vigilance',
    context: 'Single high-sensitivity report remains open for clinical confirmation.',
    nextAction: 'Confirm isolation status and attached clinical evidence.',
    declaration: 'Evidence checklist pending'
  }
];

const summaryMetrics: SummaryMetric[] = [
  { label: 'Cas signalés — 7 j', value: '41', icon: Activity, variant: 'blue' },
  { label: 'Pathologies en hausse', value: '2', detail: 'Grippe · Gastro', icon: TrendingUp, variant: 'red' },
  { label: 'Seuils approchés', value: '1', icon: AlertTriangle, variant: 'yellow' },
  { label: 'Déclarations transmises', value: '12', detail: 'automatiques', icon: FileCheck2, variant: 'green' }
];

const statusFilters: Array<{ value: DiseaseStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All signals' },
  { value: 'threshold', label: 'Seuil proche' },
  { value: 'cluster', label: 'Cluster' },
  { value: 'watch', label: 'Vigilance' },
  { value: 'stable', label: 'Stable' },
  { value: 'down', label: 'En baisse' }
];

const statusVariant: Record<DiseaseStatus, 'red' | 'orange' | 'green' | 'blue' | 'yellow'> = {
  threshold: 'red',
  cluster: 'orange',
  stable: 'green',
  down: 'blue',
  watch: 'yellow'
};

const trendIcon: Record<DiseaseSignal['trendDirection'], LucideIcon> = {
  up: TrendingUp,
  flat: ArrowRight,
  down: ArrowDown
};

export const EpidemiologySurveillancePage = () => {
  const [selectedStatus, setSelectedStatus] = useState<DiseaseStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedDiseaseId, setSelectedDiseaseId] = useState(diseaseSignals[0]!.id);
  const [transmittedIds, setTransmittedIds] = useState<string[]>([]);
  const [reviewedIds, setReviewedIds] = useState<string[]>([]);

  const filteredSignals = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return diseaseSignals.filter((signal) => {
      const matchesStatus = selectedStatus === 'all' || signal.status === selectedStatus;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [signal.name, signal.statusLabel, signal.context, signal.declaration].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        );

      return matchesStatus && matchesQuery;
    });
  }, [query, selectedStatus]);

  const selectedDisease =
    filteredSignals.find((signal) => signal.id === selectedDiseaseId) ?? filteredSignals[0] ?? diseaseSignals[0]!;
  const transmittedCount = 12 + transmittedIds.length;
  const reviewedCount = reviewedIds.length;
  const maxDailyCases = Math.max(...weeklySignals.map((signal) => signal.value), 1);

  const toggleReviewed = () => {
    setReviewedIds((current) =>
      current.includes(selectedDisease.id)
        ? current.filter((id) => id !== selectedDisease.id)
        : [...current, selectedDisease.id]
    );
  };

  const transmitDeclaration = () => {
    setTransmittedIds((current) => (current.includes(selectedDisease.id) ? current : [...current, selectedDisease.id]));
  };

  return (
    <main className='mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-3 pb-10 md:px-6'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>Epidemiology surveillance</h1>
              <Badge variant='outline'>Weekly signal board</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              Surveillance épidémiologique for reported cases, rising pathologies, threshold proximity, and automatic
              declaration tracking.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button variant='secondary' className='rounded-lg' onClick={toggleReviewed}>
              <CheckCircle2 aria-hidden='true' className='size-4' />
              {reviewedIds.includes(selectedDisease.id) ? 'Reviewed' : 'Mark reviewed'}
            </Button>
            <Button className='rounded-lg' onClick={transmitDeclaration}>
              <Send aria-hidden='true' className='size-4' />
              {transmittedIds.includes(selectedDisease.id) ? 'Transmitted' : 'Transmit'}
            </Button>
          </div>
        </div>
      </section>

      <section className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' aria-label='Surveillance summary'>
        {summaryMetrics.map((metric) => (
          <SummaryCard key={metric.label} metric={metric} value={metric.label === 'Déclarations transmises' ? String(transmittedCount) : metric.value} />
        ))}
      </section>

      <section className='grid gap-5 xl:grid-cols-[minmax(0,1fr)_430px]'>
        <div className='space-y-5'>
          <section className='rounded-lg border border-border bg-card p-4 shadow-sm'>
            <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <div className='flex items-center gap-2'>
                  <BarChart3 aria-hidden='true' className='size-5 text-primary' />
                  <h2 className='text-lg font-semibold tracking-tight'>Cas signalés par jour — semaine en cours</h2>
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>Total weekly reports: 41 · peak day: Friday.</p>
              </div>
              <Badge variant='secondary'>{reviewedCount} reviewed</Badge>
            </div>

            <div className='mt-6 grid min-h-60 grid-cols-7 items-end gap-2 sm:gap-4' role='list' aria-label='Daily reported cases'>
              {weeklySignals.map((signal) => {
                const height = Math.max(48, Math.round((signal.value / maxDailyCases) * 180));
                const isPeak = signal.value === maxDailyCases;

                return (
                  <div key={`${signal.label}-${signal.value}`} className='flex min-w-0 flex-col items-center gap-2' role='listitem'>
                    <div className='text-sm font-semibold tabular-nums text-muted-foreground'>{signal.value}</div>
                    <div
                      className={cn(
                        'w-full max-w-24 rounded-t-lg border border-primary/15 transition-colors',
                        isPeak ? 'bg-primary' : 'bg-primary/20'
                      )}
                      style={{ height }}
                      aria-label={`${signal.label}: ${signal.value} cases`}
                    />
                    <div className='text-xs font-medium text-muted-foreground'>{signal.day}</div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
            <div className='flex flex-col gap-4 border-b border-border p-4 lg:flex-row lg:items-end lg:justify-between'>
              <div>
                <div className='flex items-center gap-2'>
                  <RadioTower aria-hidden='true' className='size-5 text-primary' />
                  <h2 className='text-lg font-semibold tracking-tight'>Tableau de surveillance</h2>
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>Disease-level trend, threshold, and declaration state.</p>
              </div>
              <div className='flex h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 lg:w-72'>
                <Search aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                <input
                  className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
                  placeholder='Search disease or status'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedDiseaseId('');
                  }}
                />
              </div>
            </div>

            <div className='flex gap-2 overflow-x-auto border-b border-border p-3'>
              {statusFilters.map((filter) => (
                <button
                  key={filter.value}
                  type='button'
                  aria-pressed={selectedStatus === filter.value}
                  className={cn(
                    'h-9 shrink-0 rounded-lg border px-3 text-sm font-medium transition-colors hover:border-primary/30 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selectedStatus === filter.value
                      ? 'border-primary/35 bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground'
                  )}
                  onClick={() => {
                    setSelectedStatus(filter.value);
                    setSelectedDiseaseId('');
                  }}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className='divide-y divide-border'>
              {filteredSignals.length === 0 ? (
                <div className='grid min-h-52 place-items-center p-6 text-center'>
                  <div>
                    <ShieldAlert aria-hidden='true' className='mx-auto size-8 text-muted-foreground' />
                    <div className='mt-3 font-medium'>No surveillance signals match this view.</div>
                    <p className='mt-1 text-sm text-muted-foreground'>Clear the filter or search another pathology.</p>
                  </div>
                </div>
              ) : (
                filteredSignals.map((signal) => (
                  <SignalRow
                    key={signal.id}
                    signal={signal}
                    selected={signal.id === selectedDisease.id}
                    transmitted={transmittedIds.includes(signal.id)}
                    reviewed={reviewedIds.includes(signal.id)}
                    onSelect={() => setSelectedDiseaseId(signal.id)}
                  />
                ))
              )}
            </div>
          </section>
        </div>

        <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <div className='text-sm text-muted-foreground'>Selected signal</div>
              <h2 className='mt-1 text-xl font-semibold text-balance'>{selectedDisease.name}</h2>
            </div>
            <Badge variant={statusVariant[selectedDisease.status]}>{selectedDisease.statusLabel}</Badge>
          </div>

          <div className='mt-5 grid grid-cols-2 gap-3'>
            <DetailMetric label='7 j' value={String(selectedDisease.cases7d)} />
            <DetailMetric label='Tendance' value={selectedDisease.trendLabel} />
          </div>

          <div className='mt-5 space-y-4'>
            <DetailBlock label='Context' value={selectedDisease.context} />
            <DetailBlock label='Next action' value={selectedDisease.nextAction} />
            <DetailBlock label='Declaration state' value={selectedDisease.declaration} />
          </div>

          <div className='mt-5 grid gap-2'>
            <Button className='w-full rounded-lg' onClick={transmitDeclaration}>
              <Send aria-hidden='true' className='size-4' />
              {transmittedIds.includes(selectedDisease.id) ? 'Declaration transmitted' : 'Transmit declaration'}
            </Button>
            <Button asChild variant='outline' className='w-full rounded-lg'>
              <Link href='/clinical-inbox'>
                <Activity aria-hidden='true' className='size-4' />
                Open clinical inbox
              </Link>
            </Button>
          </div>
        </aside>
      </section>
    </main>
  );
};

const SummaryCard = ({ metric, value }: { metric: SummaryMetric; value: string }) => {
  const Icon = metric.icon;

  return (
    <div className='min-h-32 rounded-lg border border-border bg-card p-4 shadow-sm'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <div className='line-clamp-2 text-sm font-medium leading-5 text-muted-foreground'>{metric.label}</div>
          <div className='mt-3 text-4xl font-semibold tracking-tight tabular-nums'>{value}</div>
          {metric.detail ? <div className={cn('mt-1 text-sm font-semibold', metric.variant === 'green' ? 'text-primary' : 'text-muted-foreground')}>{metric.detail}</div> : null}
        </div>
        <Badge variant={metric.variant} className='shrink-0'>
          <Icon aria-hidden='true' className='size-3.5' />
        </Badge>
      </div>
    </div>
  );
};

const SignalRow = ({
  signal,
  selected,
  transmitted,
  reviewed,
  onSelect
}: {
  signal: DiseaseSignal;
  selected: boolean;
  transmitted: boolean;
  reviewed: boolean;
  onSelect: () => void;
}) => {
  const TrendIcon = trendIcon[signal.trendDirection];

  return (
    <button
      type='button'
      className={cn(
        'grid w-full gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:grid-cols-[minmax(0,1fr)_80px_120px_150px]',
        selected && 'bg-muted/45'
      )}
      onClick={onSelect}
    >
      <div className='min-w-0'>
        <div className='flex min-w-0 items-center gap-2'>
          <span className='truncate font-medium'>{signal.name}</span>
          {reviewed ? <CheckCircle2 aria-hidden='true' className='size-4 shrink-0 text-primary' /> : null}
        </div>
        <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{signal.context}</p>
      </div>
      <div>
        <div className='text-xs font-semibold text-muted-foreground md:hidden'>7 j</div>
        <div className='font-semibold tabular-nums'>{signal.cases7d}</div>
      </div>
      <div>
        <div className='text-xs font-semibold text-muted-foreground md:hidden'>Tendance</div>
        <div className={cn('inline-flex items-center gap-1 text-sm font-semibold', signal.trendDirection === 'up' ? 'text-red-600' : signal.trendDirection === 'down' ? 'text-primary' : 'text-muted-foreground')}>
          <TrendIcon aria-hidden='true' className='size-4' />
          {signal.trendLabel}
        </div>
      </div>
      <div className='flex flex-wrap items-center gap-2 md:justify-end'>
        <Badge variant={statusVariant[signal.status]}>{signal.statusLabel}</Badge>
        {transmitted ? <Badge variant='green'>Sent</Badge> : null}
      </div>
    </button>
  );
};

const DetailMetric = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-muted/25 p-3'>
    <div className='text-xs font-semibold text-muted-foreground'>{label}</div>
    <div className='mt-1 text-2xl font-semibold tabular-nums'>{value}</div>
  </div>
);

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className='text-xs font-semibold text-muted-foreground'>{label}</div>
    <p className='mt-1 text-sm leading-6 text-foreground'>{value}</p>
  </div>
);

export default EpidemiologySurveillancePage;
