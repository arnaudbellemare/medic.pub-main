'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Inbox,
  PackageSearch,
  RadioTower,
  RotateCcw,
  Search,
  Sparkles,
  Stethoscope
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

type InboxKind = 'clinical' | 'device' | 'document' | 'stock' | 'scheduling';
type InboxPriority = 'high' | 'medium' | 'low';

type InboxItem = {
  id: string;
  kind: InboxKind;
  priority: InboxPriority;
  title: string;
  detail: string;
  source: string;
  status: string;
  decision: string;
  evidence: string;
  date: string;
  href: string;
};

const filters: Array<{ value: InboxKind | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'clinical', label: 'Clinical' },
  { value: 'device', label: 'Devices' },
  { value: 'document', label: 'Documents' },
  { value: 'stock', label: 'Stock' },
  { value: 'scheduling', label: 'Scheduling' }
];

const kindIcon: Record<InboxKind, LucideIcon> = {
  clinical: Stethoscope,
  device: RadioTower,
  document: FileText,
  stock: PackageSearch,
  scheduling: CalendarClock
};

const kindLabel: Record<InboxKind, string> = {
  clinical: 'Clinical note',
  device: 'Device import',
  document: 'Document',
  stock: 'Stock task',
  scheduling: 'Appointment prep'
};

const actionLabel: Record<InboxKind, string> = {
  clinical: 'Sign note',
  device: 'Approve import',
  document: 'Open document',
  stock: 'Reorder stock',
  scheduling: 'Prepare appointment'
};

const items: InboxItem[] = [
  {
    id: 'lab-pdf',
    kind: 'document',
    priority: 'high',
    title: 'Lab PDF uploaded',
    detail: 'Match patient and review the extracted summary.',
    source: 'CBC-results-2026-06-21.pdf',
    status: 'Needs review',
    decision: 'Confirm patient match, inspect the source file, then approve or reject the document.',
    evidence: 'Source artifact, OCR summary, uploader, and profile access event.',
    date: 'Today 09:42',
    href: '/documents'
  },
  {
    id: 'ecg-import',
    kind: 'device',
    priority: 'high',
    title: 'ECG device import',
    detail: 'Confirm source file and parsed values before filing to the timeline.',
    source: 'CardioLab ECG export XML',
    status: 'Parsed',
    decision: 'Review raw export, verify patient identity, then approve the import.',
    evidence: 'Device import, source artifact, parser result, and audit event.',
    date: 'Today 08:15',
    href: '/medical-data/device-imports'
  },
  {
    id: 'unsigned-note',
    kind: 'clinical',
    priority: 'high',
    title: 'Unsigned consultation note',
    detail: 'Doctor note needs review before patient portal sharing.',
    source: 'Consultation workflow',
    status: 'Unsigned',
    decision: 'Complete required fields, sign the note, and publish approved items.',
    evidence: 'Clinical session, clinician identity, and resulting decision.',
    date: 'Yesterday 16:10',
    href: '/medical-data/consultations'
  },
  {
    id: 'visit-prep',
    kind: 'scheduling',
    priority: 'medium',
    title: 'Consultation tomorrow',
    detail: 'Prepare brief from history, documents, device imports, and wearable data if available.',
    source: 'Appointment schedule and patient timeline',
    status: 'Upcoming',
    decision: 'Prepare appointment brief and flag missing information.',
    evidence: 'Appointment, timeline events, approved patient data, and document references.',
    date: 'Tomorrow 10:30',
    href: '/medical-data/appointments'
  },
  {
    id: 'stock-alert',
    kind: 'stock',
    priority: 'low',
    title: 'Stock alert',
    detail: 'Medication linked to a planned procedure is approaching low stock.',
    source: 'Stock and pharmacy inventory',
    status: 'Low stock',
    decision: 'Confirm need, suggest reorder, and keep purchase approval manual.',
    evidence: 'Stock item, planned procedure, inventory movement, and audit event.',
    date: 'This week',
    href: '/stock-pharmacy'
  }
];

const priorityVariant: Record<InboxPriority, 'yellow' | 'blue' | 'outline'> = {
  high: 'yellow',
  medium: 'blue',
  low: 'outline'
};

export const ClinicalInboxPage = () => {
  const [selectedKind, setSelectedKind] = useState<InboxKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(items[0]?.id ?? null);

  const counts = useMemo(
    () =>
      new Map<InboxKind | 'all', number>([
        ['all', items.length],
        ['clinical', items.filter((item) => item.kind === 'clinical').length],
        ['device', items.filter((item) => item.kind === 'device').length],
        ['document', items.filter((item) => item.kind === 'document').length],
        ['stock', items.filter((item) => item.kind === 'stock').length],
        ['scheduling', items.filter((item) => item.kind === 'scheduling').length]
      ]),
    []
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return items.filter((item) => {
      const matchesKind = selectedKind === 'all' || item.kind === selectedKind;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [item.title, item.detail, item.source, item.status, item.decision].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        );

      return matchesKind && matchesQuery;
    });
  }, [query, selectedKind]);

  const selectedItem = filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? null;
  const highPriority = items.filter((item) => item.priority === 'high').length;
  const clinicalCount = items.filter((item) => item.kind === 'clinical' || item.kind === 'device').length;
  const operationsCount = items.filter((item) => item.kind === 'stock' || item.kind === 'scheduling').length;
  const hasActiveFilters = selectedKind !== 'all' || query.trim().length > 0;
  const focusHighPriority = () => {
    setSelectedKind('all');
    setQuery('');
    setSelectedItemId(items.find((item) => item.priority === 'high')?.id ?? items[0]?.id ?? null);
  };
  const resetFilters = () => {
    setSelectedKind('all');
    setQuery('');
    setSelectedItemId(items[0]?.id ?? null);
  };

  return (
    <main className='medic-inbox mx-auto w-full max-w-[1180px] space-y-5 pb-10'>
      <section className='medic-inbox-hero'>
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='text-3xl font-semibold text-balance'>Clinical inbox</h1>
            <Badge variant='outline'>All queue</Badge>
          </div>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>
            One queue for imports, unsigned notes, patient documents, upcoming visits, and stock issues that can block
            care.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button type='button' variant='secondary' className='rounded-lg' onClick={focusHighPriority}>
            <Sparkles aria-hidden='true' className='size-4' />
            AI prioritize
          </Button>
          <Button asChild className='rounded-lg'>
            <Link href='/medical-data/device-imports'>
              <RadioTower aria-hidden='true' className='size-4' />
              Review imports
            </Link>
          </Button>
          <Button asChild variant='outline' className='rounded-lg'>
            <Link href='/medical-data/timeline'>
              <ClipboardList aria-hidden='true' className='size-4' />
              Timeline
            </Link>
          </Button>
        </div>
      </section>

      <section className='medic-inbox-metrics' aria-label='Inbox summary'>
        <MetricCard icon={Inbox} label='Open inbox items' value={items.length} />
        <MetricCard icon={AlertTriangle} label='High priority' value={highPriority} tone='amber' />
        <MetricCard icon={Stethoscope} label='Clinical work' value={clinicalCount} />
        <MetricCard icon={PackageSearch} label='Operations work' value={operationsCount} />
      </section>

      <section className='medic-inbox-workspace'>
        <aside className='medic-inbox-sidebar'>
          <div>
            <div className='text-xs font-semibold text-muted-foreground'>Queues</div>
            <div className='mt-3 grid gap-1'>
              {filters.map((filter) => {
                const active = selectedKind === filter.value;

                return (
                  <button
                    key={filter.value}
                    type='button'
                    aria-pressed={active}
                    className={cn('medic-inbox-filter', active && 'is-active')}
                    onClick={() => {
                      setSelectedKind(filter.value);
                      setSelectedItemId(null);
                    }}
                  >
                    <span>{filter.label}</span>
                    <span>{counts.get(filter.value) ?? 0}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className='mt-5 border-t border-border pt-4'>
            <label className='text-xs font-semibold text-muted-foreground' htmlFor='inbox-search'>
              Search
            </label>
            <div className='mt-2 flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3'>
              <Search aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
              <input
                id='inbox-search'
                className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
                placeholder='Source, status, decision'
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedItemId(null);
                }}
              />
            </div>
          </div>
        </aside>

        <div className='medic-inbox-list'>
          <div className='medic-inbox-list-head'>
            <div>
              <div className='font-medium'>Worklist</div>
              <div className='text-sm text-muted-foreground'>Sorted by urgency and latest source activity.</div>
            </div>
            <Badge variant='secondary' className='tabular-nums'>
              {filteredItems.length} visible
            </Badge>
          </div>

          <div className='divide-y divide-border'>
            {filteredItems.length === 0 ? (
              <div className='grid min-h-60 place-items-center p-6 text-center'>
                <div>
                  <CheckCircle2 aria-hidden='true' className='mx-auto size-8 text-green-600' />
                  <div className='mt-3 font-medium'>No inbox items match this view.</div>
                  <p className='mt-1 text-sm text-muted-foreground'>Clear the filter or search another source.</p>
                  {hasActiveFilters ? (
                    <Button type='button' variant='outline' size='sm' className='mt-4' onClick={resetFilters}>
                      <RotateCcw aria-hidden='true' className='size-4' />
                      Reset queue
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              filteredItems.map((item) => {
                const Icon = kindIcon[item.kind];
                const selected = selectedItem?.id === item.id;

                return (
                  <button
                    key={item.id}
                    type='button'
                    aria-pressed={selected}
                    className={cn('medic-inbox-row', selected && 'is-selected')}
                    onClick={() => setSelectedItemId(item.id)}
                  >
                    <div className='min-w-0'>
                      <div className='flex min-w-0 items-center gap-2'>
                        <Icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
                        <span className='truncate font-medium'>{item.title}</span>
                      </div>
                      <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.detail}</p>
                      <div className='mt-3 flex flex-wrap gap-2'>
                        <Badge variant={priorityVariant[item.priority]}>{item.status}</Badge>
                        <Badge variant='outline'>{kindLabel[item.kind]}</Badge>
                      </div>
                    </div>
                    <div className='text-sm text-muted-foreground'>{item.date}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <aside className='medic-inbox-detail'>
          {selectedItem ? (
            <>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='text-sm text-muted-foreground'>Selected item</div>
                  <h2 className='mt-1 text-xl font-semibold text-balance'>{selectedItem.title}</h2>
                </div>
                <Badge variant={priorityVariant[selectedItem.priority]}>{selectedItem.status}</Badge>
              </div>
              <div className='mt-4 flex flex-wrap gap-2'>
                <Badge variant='outline'>{kindLabel[selectedItem.kind]}</Badge>
                <Badge variant='secondary'>{selectedItem.date}</Badge>
              </div>

              <div className='mt-5 grid gap-4'>
                <DetailBlock label='Source' value={selectedItem.source} />
                <DetailBlock label='Patient/event detail' value={selectedItem.detail} />
                <DetailBlock label='Next decision' value={selectedItem.decision} />
                <DetailBlock label='Evidence trail' value={selectedItem.evidence} />
              </div>

              <Button asChild className='mt-5 w-full rounded-lg'>
                <Link href={selectedItem.href}>{actionLabel[selectedItem.kind]}</Link>
              </Button>
            </>
          ) : (
            <div className='grid min-h-72 place-items-center text-center'>
              <div>
                <Inbox aria-hidden='true' className='mx-auto size-8 text-muted-foreground' />
                <div className='mt-3 font-medium'>Nothing selected</div>
                <p className='mt-1 text-sm text-muted-foreground'>Select a row to inspect the evidence trail.</p>
              </div>
            </div>
          )}
        </aside>
      </section>
    </main>
  );
};

const MetricCard = ({
  icon: Icon,
  label,
  value,
  tone = 'default'
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: 'default' | 'amber';
}) => (
  <div className='medic-inbox-metric'>
    <div>
      <div className='text-sm font-medium leading-5 text-muted-foreground'>{label}</div>
      <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
    </div>
    <span className={cn('medic-inbox-metric-icon', tone === 'amber' && 'is-amber')}>
      <Icon aria-hidden='true' className='size-4' />
    </span>
  </div>
);

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className='text-xs font-semibold text-muted-foreground'>{label}</div>
    <p className='mt-1 text-sm leading-6 text-foreground'>{value}</p>
  </div>
);

export default ClinicalInboxPage;
