'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bed,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  DollarSign,
  DoorOpen,
  HeartPulse,
  Pill,
  Search,
  ShieldAlert,
  Stethoscope,
  Syringe,
  UsersRound
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type OpsView = 'all' | 'admissions' | 'beds' | 'emergency' | 'or' | 'discharge' | 'quality';
type OpsPriority = 'red' | 'amber' | 'green' | 'blue' | 'teal' | 'navy';

type OpsItem = {
  id: string;
  view: Exclude<OpsView, 'all'>;
  title: string;
  detail: string;
  owner: string;
  status: string;
  priority: OpsPriority;
  nextAction: string;
  evidence: string;
};

type FloorPressure = {
  name: string;
  occupied: number;
  total: number;
  reserved: number;
  tag?: string;
  priority: OpsPriority;
};

const filters: Array<{ value: OpsView; label: string; icon: LucideIcon }> = [
  { value: 'all', label: 'All operations', icon: Activity },
  { value: 'admissions', label: 'Admissions / ADT', icon: ClipboardList },
  { value: 'beds', label: 'Bed management', icon: Bed },
  { value: 'emergency', label: 'Emergency triage', icon: HeartPulse },
  { value: 'or', label: 'OR schedule', icon: Syringe },
  { value: 'discharge', label: 'Discharge readiness', icon: DoorOpen },
  { value: 'quality', label: 'Quality incidents', icon: ShieldAlert }
];

const opsItems: OpsItem[] = [
  {
    id: 'adt-nadia',
    view: 'admissions',
    title: 'ICU transfer from ED',
    detail: 'Nadia Kaci moved to ICU 04 with sepsis watch and hourly urine output.',
    owner: 'Emergency / ICU',
    status: 'Critical transfer',
    priority: 'red',
    nextAction: 'Confirm receiving unit handoff and critical monitoring checklist.',
    evidence: 'ADT event, ED note, ICU bed assignment, and monitoring order.'
  },
  {
    id: 'adt-reda',
    view: 'admissions',
    title: 'Surgery admission postponed',
    detail: 'Reda Amrani surgery flow delayed after INR 3.8 and vitamin K administration.',
    owner: 'Surgery',
    status: 'Postponed INR',
    priority: 'red',
    nextAction: 'Track anticoagulation correction and reschedule OR once safe.',
    evidence: 'Lab INR, anesthesia note, OR schedule, and medication administration.'
  },
  {
    id: 'bed-icu',
    view: 'beds',
    title: 'ICU bed pressure',
    detail: '17 of 20 ICU beds occupied with 1 reserved bed and high critical-care load.',
    owner: 'ICU',
    status: '85% occupied',
    priority: 'red',
    nextAction: 'Review discharge candidates and escalation plan for next ICU request.',
    evidence: 'Bed board, ADT transfers, reserved bed list, and discharge readiness.'
  },
  {
    id: 'bed-ed',
    view: 'beds',
    title: 'Emergency zone saturation',
    detail: '13 of 16 emergency beds occupied with one reserved slot.',
    owner: 'Emergency',
    status: '81% occupied',
    priority: 'red',
    nextAction: 'Move stable patients into assigned services before evening peak.',
    evidence: 'ED bed grid, triage board, pending transfer queue.'
  },
  {
    id: 'triage-acs',
    view: 'emergency',
    title: 'P1 chest pain triage',
    detail: 'Youcef Brahimi has suspected ACS with positive troponin and ECG change.',
    owner: 'Emergency cardiology',
    status: 'P1',
    priority: 'red',
    nextAction: 'Keep cardiology consult active and track H3 troponin.',
    evidence: 'Triage note, ECG, H0 troponin, cardiology call log.'
  },
  {
    id: 'or-checklist',
    view: 'or',
    title: 'WHO checklist pending',
    detail: 'Orthopedic arthroscopy scheduled at 14:00 needs safety checklist validation.',
    owner: 'OR 2',
    status: 'Preparation',
    priority: 'amber',
    nextAction: 'Validate safety checklist before room turnover.',
    evidence: 'OR room schedule, checklist status, surgeon assignment.'
  },
  {
    id: 'discharge-fatima',
    view: 'discharge',
    title: 'Discharge packet 80%',
    detail: 'Fatima Hadj planned discharge still needs final prescription and education note.',
    owner: 'Cardiology',
    status: '80% ready',
    priority: 'amber',
    nextAction: 'Complete patient education and pharmacy reconciliation.',
    evidence: 'Discharge checklist, prescriptions, patient education status.'
  },
  {
    id: 'quality-med',
    view: 'quality',
    title: 'Near-miss medication event',
    detail: 'Intercepted medication near-miss in surgery, level 2 severity.',
    owner: 'Quality / Surgery',
    status: 'Under review',
    priority: 'amber',
    nextAction: 'Complete root-cause analysis and assign prevention action.',
    evidence: 'Incident declaration, medication trace, nurse note, pharmacist review.'
  },
  {
    id: 'quality-monitor',
    view: 'quality',
    title: 'Biomedical monitor outage',
    detail: 'Monitor failure opened for biomedical maintenance follow-up.',
    owner: 'Biomedical',
    status: 'Open',
    priority: 'blue',
    nextAction: 'Confirm replacement device and close maintenance trace.',
    evidence: 'Device ticket, room assignment, maintenance audit log.'
  }
];

const floorPressure: FloorPressure[] = [
  { name: 'RDC - Urgences', occupied: 13, total: 16, reserved: 1, tag: 'Emergency zone', priority: 'red' },
  { name: 'RDC - Reanimation', occupied: 17, total: 20, reserved: 1, tag: 'Critical care', priority: 'red' },
  { name: '1er - Medecine interne', occupied: 48, total: 60, reserved: 3, priority: 'amber' },
  { name: '2e - Chirurgie', occupied: 41, total: 56, reserved: 4, priority: 'amber' },
  { name: '3e - Mere-enfant', occupied: 33, total: 48, reserved: 2, priority: 'green' },
  { name: '4e - Oncologie', occupied: 29, total: 40, reserved: 1, priority: 'amber' }
];

const managementMetrics = [
  { label: 'Billed this month', value: '14M DA', detail: '+8%', tone: 'green' as const },
  { label: 'Occupancy rate', value: '77%', detail: '224/300 beds', tone: 'green' as const },
  { label: 'Staff present', value: '574/620', detail: '28 on leave', tone: 'red' as const },
  { label: 'Stock alerts', value: '3', detail: '2 urgent orders', tone: 'red' as const }
];

const wardMetrics = [
  { label: 'Ward patients', value: '24', detail: '2e - Surgery', tone: 'green' as const },
  { label: 'Meds to give', value: '17', detail: '5 overdue', tone: 'red' as const },
  { label: 'Vitals due', value: '9', detail: 'Morning round', tone: 'amber' as const },
  { label: 'Handovers done', value: '12', detail: 'Shift complete', tone: 'green' as const }
];

const wardTasks = [
  { time: '09:00', patient: 'Reda Amrani - 212', detail: 'Vitamin K IV · INR control at 14h', status: 'Priority', tone: 'red' as const },
  { time: '09:30', patient: 'Fatima Hadj - 204', detail: 'Capillary glucose + oral treatment', status: 'To do', tone: 'amber' as const },
  { time: '10:15', patient: 'Amina Saidi - 412', detail: 'Docetaxel infusion surveillance', status: 'In progress', tone: 'green' as const },
  { time: 'Continuous', patient: 'Nadia Kaci - ICU 04', detail: 'Scope + hourly urine output', status: 'Critical', tone: 'red' as const }
];

const variantForPriority: Record<OpsPriority, 'red' | 'yellow' | 'green' | 'blue' | 'default' | 'outline'> = {
  red: 'red',
  amber: 'yellow',
  green: 'green',
  blue: 'blue',
  teal: 'default',
  navy: 'outline'
};

export const OperationsCommandCenterPage = () => {
  const [selectedView, setSelectedView] = useState<OpsView>('all');
  const [query, setQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState(opsItems[0]!.id);
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return opsItems.filter((item) => {
      const matchesView = selectedView === 'all' || item.view === selectedView;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [item.title, item.detail, item.owner, item.status, item.nextAction].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        );

      return matchesView && matchesQuery;
    });
  }, [query, selectedView]);

  const selectedItem =
    filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? opsItems[0]!;
  const criticalCount = opsItems.filter((item) => item.priority === 'red').length;
  const amberCount = opsItems.filter((item) => item.priority === 'amber').length;
  const averageOccupancy = Math.round(
    (floorPressure.reduce((total, floor) => total + floor.occupied, 0) /
      floorPressure.reduce((total, floor) => total + floor.total, 0)) *
      100
  );

  const toggleResolved = () => {
    setResolvedIds((current) =>
      current.includes(selectedItem.id)
        ? current.filter((id) => id !== selectedItem.id)
        : [...current, selectedItem.id]
    );
  };

  return (
    <main className='mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-3 pb-10 md:px-6'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>Operations command center</h1>
              <Badge variant='outline'>Patient flow</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              Adapted HIS workflows for admissions, bed pressure, emergency triage, OR readiness, discharge tasks, and
              quality incidents.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button variant='secondary' className='rounded-lg' onClick={toggleResolved}>
              <CheckCircle2 aria-hidden='true' className='size-4' />
              {resolvedIds.includes(selectedItem.id) ? 'Resolved' : 'Mark resolved'}
            </Button>
            <Button asChild className='rounded-lg'>
              <Link href='/clinical-inbox'>
                <ArrowRight aria-hidden='true' className='size-4' />
                Clinical inbox
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4' aria-label='Operations summary'>
        <MetricCard icon={ClipboardList} label='Admissions today' value='21' detail='6 transfers' />
        <MetricCard icon={Bed} label='Bed occupancy' value={`${averageOccupancy}%`} detail='224 / 300 beds' />
        <MetricCard icon={AlertTriangle} label='Critical blockers' value={String(criticalCount)} detail='INR · ICU · ACS' tone='red' />
        <MetricCard icon={ShieldAlert} label='Incidents open' value={String(amberCount)} detail='Quality review' tone='amber' />
      </section>

      <section className='grid gap-5 xl:grid-cols-2' aria-label='Manager and nurse operations'>
        <ManagementSnapshot />
        <WardCareSnapshot />
      </section>

      <section className='grid gap-5 xl:grid-cols-[230px_minmax(0,1fr)_340px]'>
        <aside className='rounded-lg border border-border bg-card p-3 shadow-sm'>
          <div className='text-xs font-semibold text-muted-foreground'>Operational lanes</div>
          <div className='mt-3 grid gap-1'>
            {filters.map((filter) => {
              const active = selectedView === filter.value;
              const Icon = filter.icon;
              const count =
                filter.value === 'all' ? opsItems.length : opsItems.filter((item) => item.view === filter.value).length;

              return (
                <button
                  key={filter.value}
                  type='button'
                  aria-pressed={active}
                  className={cn(
                    'flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'bg-muted/60 text-foreground' : 'text-muted-foreground'
                  )}
                  onClick={() => {
                    setSelectedView(filter.value);
                    setSelectedItemId('');
                  }}
                >
                  <span className='inline-flex min-w-0 items-center gap-2'>
                    <Icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
                    <span className='truncate'>{filter.label}</span>
                  </span>
                  <span className='tabular-nums'>{count}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className='space-y-5'>
          <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
            <div className='flex flex-col gap-4 border-b border-border p-4 lg:flex-row lg:items-end lg:justify-between'>
              <div>
                <div className='flex items-center gap-2'>
                  <Bed aria-hidden='true' className='size-5 text-primary' />
                  <h2 className='text-lg font-semibold tracking-tight'>Bed pressure by unit</h2>
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>Floor occupancy and reserved beds from the flow board.</p>
              </div>
              <div className='flex h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 lg:w-72'>
                <Search aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                <input
                  className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
                  placeholder='Search workflow'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedItemId('');
                  }}
                />
              </div>
            </div>
            <div className='grid gap-3 p-4 md:grid-cols-2'>
              {floorPressure.map((floor) => {
                const pct = Math.round((floor.occupied / floor.total) * 100);

                return (
                  <div key={floor.name} className='rounded-lg border border-border bg-muted/20 p-3'>
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0'>
                        <div className='truncate font-medium'>{floor.name}</div>
                        <div className='mt-1 text-xs text-muted-foreground'>
                          {floor.occupied}/{floor.total} occupied · {floor.reserved} reserved
                        </div>
                      </div>
                      <Badge variant={variantForPriority[floor.priority]}>{pct}%</Badge>
                    </div>
                    <div className='mt-3 h-2 rounded-full bg-background'>
                      <div
                        className={cn(
                          'h-2 rounded-full',
                          floor.priority === 'red'
                            ? 'bg-red-500'
                            : floor.priority === 'amber'
                              ? 'bg-amber-500'
                              : 'bg-primary'
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {floor.tag ? <div className='mt-2 text-xs font-medium text-muted-foreground'>{floor.tag}</div> : null}
                  </div>
                );
              })}
            </div>
          </section>

          <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
            <div className='flex items-center justify-between gap-3 border-b border-border p-4'>
              <div>
                <h2 className='text-lg font-semibold tracking-tight'>Operational worklist</h2>
                <p className='mt-1 text-sm text-muted-foreground'>Click a workflow to inspect next action and evidence.</p>
              </div>
              <Badge variant='secondary'>{filteredItems.length} visible</Badge>
            </div>
            <div className='divide-y divide-border'>
              {filteredItems.length === 0 ? (
                <div className='grid min-h-52 place-items-center p-6 text-center'>
                  <div>
                    <ClipboardCheck aria-hidden='true' className='mx-auto size-8 text-muted-foreground' />
                    <div className='mt-3 font-medium'>No workflows match this view.</div>
                    <p className='mt-1 text-sm text-muted-foreground'>Clear the filter or search another operation.</p>
                  </div>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <OpsRow
                    key={item.id}
                    item={item}
                    selected={item.id === selectedItem.id}
                    resolved={resolvedIds.includes(item.id)}
                    onSelect={() => setSelectedItemId(item.id)}
                  />
                ))
              )}
            </div>
          </section>
        </div>

        <aside className='rounded-lg border border-border bg-card p-4 shadow-sm'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <div className='text-sm text-muted-foreground'>Selected workflow</div>
              <h2 className='mt-1 text-xl font-semibold text-balance'>{selectedItem.title}</h2>
            </div>
            <Badge variant={variantForPriority[selectedItem.priority]}>{selectedItem.status}</Badge>
          </div>

          <div className='mt-4 flex flex-wrap gap-2'>
            <Badge variant='outline'>{selectedItem.owner}</Badge>
            <Badge variant={resolvedIds.includes(selectedItem.id) ? 'green' : 'secondary'}>
              {resolvedIds.includes(selectedItem.id) ? 'Resolved' : 'Open'}
            </Badge>
          </div>

          <div className='mt-5 space-y-4'>
            <DetailBlock label='Patient/event detail' value={selectedItem.detail} />
            <DetailBlock label='Next decision' value={selectedItem.nextAction} />
            <DetailBlock label='Evidence trail' value={selectedItem.evidence} />
          </div>

          <div className='mt-5 grid gap-2'>
            <Button className='w-full rounded-lg' onClick={toggleResolved}>
              <CheckCircle2 aria-hidden='true' className='size-4' />
              {resolvedIds.includes(selectedItem.id) ? 'Reopen workflow' : 'Mark resolved'}
            </Button>
            <Button asChild variant='outline' className='w-full rounded-lg'>
              <Link href='/profiles'>
                <Stethoscope aria-hidden='true' className='size-4' />
                Open patient profiles
              </Link>
            </Button>
          </div>
        </aside>
      </section>
    </main>
  );
};

const MetricCard = ({
  icon: Icon,
  label,
  value,
  detail,
  tone = 'default'
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  tone?: 'default' | 'red' | 'amber';
}) => (
  <div className='min-h-32 rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-start justify-between gap-3'>
      <div className='min-w-0'>
        <div className='line-clamp-2 text-sm font-medium leading-5 text-muted-foreground'>{label}</div>
        <div className='mt-3 text-3xl font-semibold tracking-tight tabular-nums'>{value}</div>
        <div className='mt-1 text-sm text-muted-foreground'>{detail}</div>
      </div>
      <span
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/35',
          tone === 'red' && 'border-red-200 bg-red-50 text-red-700',
          tone === 'amber' && 'border-amber-200 bg-amber-50 text-amber-700'
        )}
      >
        <Icon aria-hidden='true' className='size-4' />
      </span>
    </div>
  </div>
);

const ManagementSnapshot = () => (
  <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
    <div className='grid gap-3 border-b border-border p-4 sm:grid-cols-2 xl:grid-cols-4'>
      {managementMetrics.map((metric) => (
        <MiniMetric key={metric.label} {...metric} />
      ))}
    </div>
    <div className='grid gap-0 lg:grid-cols-2'>
      <div className='border-b border-border p-4 lg:border-b-0 lg:border-r'>
        <div className='flex items-center gap-2'>
          <Bed className='size-4 text-primary' />
          <h2 className='font-semibold tracking-tight'>Occupancy by zone</h2>
        </div>
        <div className='mt-4 space-y-3'>
          {floorPressure.map((floor) => (
            <ProgressLine
              key={floor.name}
              label={floor.name}
              value={`${floor.occupied}/${floor.total} · ${Math.round((floor.occupied / floor.total) * 100)}%`}
              pct={Math.round((floor.occupied / floor.total) * 100)}
              tone={floor.priority}
            />
          ))}
        </div>
      </div>
      <div className='p-4'>
        <div className='flex items-center gap-2'>
          <DollarSign className='size-4 text-primary' />
          <h2 className='font-semibold tracking-tight'>Finances - 30 days</h2>
        </div>
        <div className='mt-4 space-y-4'>
          <ProgressLine label='Insurance recovery' value='71%' pct={71} tone='navy' />
          <ProgressLine label='Unpaid' value='210K DA' pct={12} tone='red' />
          <div className='grid gap-2 pt-2 text-sm'>
            <div className='flex items-center justify-between gap-3'>
              <span className='text-muted-foreground'>Average cost / stay</span>
              <span className='font-semibold tabular-nums'>86 000 DA</span>
            </div>
            <div className='flex items-center justify-between gap-3'>
              <span className='text-muted-foreground'>Average length of stay</span>
              <span className='font-semibold tabular-nums'>4.6 days</span>
            </div>
          </div>
          <div className='rounded-lg border border-border bg-muted/20 p-3 text-sm text-muted-foreground'>
            Data synchronized with Odoo ERP.
          </div>
        </div>
      </div>
    </div>
  </section>
);

const WardCareSnapshot = () => (
  <section className='overflow-hidden rounded-lg border border-border bg-card shadow-sm'>
    <div className='grid gap-3 border-b border-border p-4 sm:grid-cols-2 xl:grid-cols-4'>
      {wardMetrics.map((metric) => (
        <MiniMetric key={metric.label} {...metric} />
      ))}
    </div>
    <div className='grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.9fr)]'>
      <div className='border-b border-border p-4 lg:border-b-0 lg:border-r'>
        <div className='flex items-center gap-2'>
          <ClipboardList className='size-4 text-primary' />
          <h2 className='font-semibold tracking-tight'>Care tasks - morning</h2>
        </div>
        <div className='mt-4 divide-y divide-border'>
          {wardTasks.map((task) => (
            <div key={`${task.time}-${task.patient}`} className='grid gap-3 py-3 sm:grid-cols-[82px_minmax(0,1fr)_96px]'>
              <div className='font-semibold text-blue-800 tabular-nums'>{task.time}</div>
              <div className='min-w-0'>
                <div className='truncate font-medium'>{task.patient}</div>
                <div className='mt-1 truncate text-sm text-muted-foreground'>{task.detail}</div>
              </div>
              <Badge variant={toneBadge(task.tone)} className='h-fit justify-self-start sm:justify-self-end'>
                {task.status}
              </Badge>
            </div>
          ))}
        </div>
      </div>
      <div className='p-4'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-2'>
            <Bed className='size-4 text-primary' />
            <h2 className='font-semibold tracking-tight'>My ward - 2e Surgery</h2>
          </div>
          <span className='font-semibold tabular-nums'>41/56</span>
        </div>
        <ProgressLine label='Occupancy' value='41/56' pct={73} tone='amber' className='mt-4' />
        <MiniBedGrid />
        <div className='mt-4 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-700'>
          <div className='flex items-start gap-2'>
            <Pill className='mt-0.5 size-4 shrink-0' />
            <span>Ward stock: Heparin 5000 UI under threshold (12).</span>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const MiniMetric = ({
  label,
  value,
  detail,
  tone = 'blue'
}: {
  label: string;
  value: string;
  detail: string;
  tone?: 'green' | 'red' | 'amber' | 'blue';
}) => (
  <div className='min-w-0'>
    <div className='truncate text-sm font-medium text-muted-foreground'>{label}</div>
    <div className='mt-2 text-3xl font-semibold tracking-tight tabular-nums'>{value}</div>
    <div className={cn('mt-1 truncate text-sm font-semibold', toneText(tone))}>{detail}</div>
  </div>
);

const ProgressLine = ({
  label,
  value,
  pct,
  tone,
  className
}: {
  label: string;
  value: string;
  pct: number;
  tone: OpsPriority;
  className?: string;
}) => (
  <div className={className}>
    <div className='flex items-center justify-between gap-3 text-sm'>
      <span className='truncate text-muted-foreground'>{label}</span>
      <span className='font-semibold tabular-nums'>{value}</span>
    </div>
    <div className='mt-2 h-2 rounded-full bg-muted'>
      <div className={cn('h-2 rounded-full', progressFill(tone))} style={{ width: `${pct}%` }} />
    </div>
  </div>
);

const MiniBedGrid = () => {
  const occupied = new Set([1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 15, 17, 18, 19, 21, 22, 24]);
  const reserved = new Set([2, 9]);
  return (
    <div className='mt-4 grid grid-cols-6 gap-2 sm:grid-cols-12'>
      {Array.from({ length: 24 }, (_, index) => {
        const bed = index + 1;
        const tone = occupied.has(bed) ? 'red' : reserved.has(bed) ? 'amber' : 'green';
        return (
          <span
            key={bed}
            className={cn(
              'flex h-8 items-center justify-center rounded-md border text-[11px] font-semibold tabular-nums',
              toneBox(tone)
            )}
          >
            C{String(bed).padStart(2, '0')}
          </span>
        );
      })}
    </div>
  );
};

const OpsRow = ({
  item,
  selected,
  resolved,
  onSelect
}: {
  item: OpsItem;
  selected: boolean;
  resolved: boolean;
  onSelect: () => void;
}) => (
  <button
    type='button'
    className={cn(
      'grid w-full gap-3 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:grid-cols-[minmax(0,1fr)_140px]',
      selected && 'bg-muted/45'
    )}
    onClick={onSelect}
  >
    <div className='min-w-0'>
      <div className='flex min-w-0 items-center gap-2'>
        <span className='truncate font-medium'>{item.title}</span>
        {resolved ? <CheckCircle2 aria-hidden='true' className='size-4 shrink-0 text-primary' /> : null}
      </div>
      <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
      <div className='mt-3 flex flex-wrap gap-2'>
        <Badge variant='outline'>{item.owner}</Badge>
        <Badge variant={variantForPriority[item.priority]}>{item.status}</Badge>
      </div>
    </div>
    <div className='flex items-center gap-2 text-sm font-medium text-muted-foreground md:justify-end'>
      Inspect
      <ArrowRight aria-hidden='true' className='size-4' />
    </div>
  </button>
);

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className='text-xs font-semibold text-muted-foreground'>{label}</div>
    <p className='mt-1 text-sm leading-6 text-foreground'>{value}</p>
  </div>
);

const toneBadge = (tone: 'green' | 'red' | 'amber' | 'blue') =>
  tone === 'red' ? 'red' : tone === 'amber' ? 'yellow' : tone === 'green' ? 'green' : 'blue';

const toneText = (tone: 'green' | 'red' | 'amber' | 'blue') =>
  tone === 'red'
    ? 'text-red-600'
    : tone === 'amber'
      ? 'text-amber-600'
      : tone === 'green'
        ? 'text-primary'
        : 'text-blue-700';

const toneBox = (tone: 'green' | 'red' | 'amber' | 'blue') =>
  tone === 'red'
    ? 'border-red-200 bg-red-50 text-red-700'
    : tone === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : tone === 'green'
        ? 'border-green-200 bg-green-50 text-green-700'
        : 'border-blue-200 bg-blue-50 text-blue-700';

const progressFill = (tone: OpsPriority) =>
  tone === 'red'
    ? 'bg-red-500'
    : tone === 'amber'
      ? 'bg-amber-500'
      : tone === 'green' || tone === 'teal'
        ? 'bg-primary'
        : 'bg-blue-700';

export default OperationsCommandCenterPage;
