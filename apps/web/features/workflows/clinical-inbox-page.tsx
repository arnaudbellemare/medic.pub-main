'use client';

import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  Inbox,
  PackageSearch,
  RadioTower,
  Search,
  Sparkles,
  Stethoscope,
  UserRoundCheck
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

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

const kindIcon: Record<InboxKind, typeof Stethoscope> = {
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
    decision: 'Confirm patient match, inspect source file, approve or reject the document.',
    evidence: 'Source artifact, OCR summary, uploader, profile access event.',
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
    decision: 'Review raw export, verify patient identity, then approve import.',
    evidence: 'Device import, source artifact, parser result, audit event.',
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
    evidence: 'Clinical session, clinician identity, resulting decision.',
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
    evidence: 'Appointment, timeline events, approved patient data, document references.',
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
    evidence: 'Stock item, planned procedure, inventory movement, audit event.',
    date: 'This week',
    href: '/stock-pharmacy'
  }
];

const priorityTone: Record<InboxPriority, string> = {
  high: 'border-amber-200 bg-amber-50 text-amber-800',
  medium: 'border-blue-200 bg-blue-50 text-blue-700',
  low: 'border-slate-200 bg-slate-50 text-slate-700'
};

export const ClinicalInboxPage = () => {
  const [selectedKind, setSelectedKind] = useState<InboxKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(items[0]?.id ?? null);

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

  return (
    <main className='mx-auto min-h-[calc(100dvh-2rem)] max-w-[1500px] space-y-5 px-4 py-5 sm:px-6'>
      <section className='rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-3xl font-semibold tracking-tight text-balance'>Clinical inbox</h1>
              <Badge variant='secondary' className='rounded-md'>
                All queue
              </Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              One queue for unresolved clinical work: imports, unsigned notes, patient documents, upcoming visits, and
              stock issues that can block care.
            </p>
          </div>

          <div className='flex flex-wrap gap-2'>
            <Button variant='secondary' className='rounded-lg'>
              <Sparkles className='size-4' />
              AI prioritize
            </Button>
            <Button asChild className='rounded-lg'>
              <Link href='/medical-data/device-imports'>
                <RadioTower className='size-4' />
                Review imports
              </Link>
            </Button>
            <Button asChild variant='outline' className='rounded-lg bg-background'>
              <Link href='/medical-data/timeline'>
                <ClipboardList className='size-4' />
                Timeline
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className='grid gap-3 md:grid-cols-4'>
        <MetricCard icon={Inbox} label='Open inbox items' value={items.length} />
        <MetricCard icon={AlertTriangle} label='High priority' value={highPriority} tone='amber' />
        <MetricCard icon={Stethoscope} label='Clinical work' value={clinicalCount} />
        <MetricCard icon={PackageSearch} label='Operations work' value={operationsCount} />
      </section>

      <section className='grid min-h-[650px] overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,42,0.06)] lg:grid-cols-[260px_minmax(0,1fr)_390px]'>
        <aside className='border-b border-border bg-muted/20 p-4 lg:border-b-0 lg:border-r'>
          <div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Queues</div>
          <div className='mt-3 space-y-1'>
            {filters.map((filter) => {
              const active = selectedKind === filter.value;
              return (
                <button
                  key={filter.value}
                  type='button'
                  aria-pressed={active}
                  className={[
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    active
                      ? 'bg-card text-foreground shadow-sm ring-1 ring-border'
                      : 'text-muted-foreground hover:bg-card/70'
                  ].join(' ')}
                  onClick={() => {
                    setSelectedKind(filter.value);
                    setSelectedItemId(null);
                  }}
                >
                  <span className='font-medium'>{filter.label}</span>
                  <span className='text-xs tabular-nums'>{counts.get(filter.value) ?? 0}</span>
                </button>
              );
            })}
          </div>

          <div className='mt-5 border-t border-border pt-4'>
            <label className='text-xs font-semibold uppercase tracking-wide text-muted-foreground' htmlFor='inbox-search'>
              Search
            </label>
            <div className='mt-2 flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3'>
              <Search className='size-4 shrink-0 text-muted-foreground' />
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

        <div className='min-w-0 border-b border-border lg:border-b-0 lg:border-r'>
          <div className='flex items-center justify-between border-b border-border px-4 py-3'>
            <div>
              <div className='font-medium'>Worklist</div>
              <div className='text-sm text-muted-foreground'>Sorted by urgency and latest source activity.</div>
            </div>
            <Badge variant={filteredItems.length > 0 ? 'secondary' : 'default'} className='tabular-nums'>
              {filteredItems.length} visible
            </Badge>
          </div>

          <div className='divide-y divide-border'>
            {filteredItems.length === 0 ? (
              <div className='space-y-3 p-6'>
                <div className='flex size-10 items-center justify-center rounded-lg border border-border bg-muted/30'>
                  <CheckCircle2 className='size-5 text-green-600' />
                </div>
                <div>
                  <div className='font-medium'>No matching inbox work</div>
                  <p className='mt-1 max-w-md text-sm leading-6 text-muted-foreground'>
                    When a lab file, unsigned note, appointment prep task, or stock alert needs attention, it will
                    appear here with the source and next decision.
                  </p>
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
                    className={[
                      'grid w-full gap-3 p-4 text-left transition-colors md:grid-cols-[minmax(0,1fr)_120px]',
                      selected ? 'bg-muted/45' : 'hover:bg-muted/25'
                    ].join(' ')}
                    onClick={() => setSelectedItemId(item.id)}
                  >
                    <div className='min-w-0'>
                      <div className='flex min-w-0 items-center gap-2'>
                        <Icon className='size-4 shrink-0 text-primary' />
                        <span className='truncate font-medium'>{item.title}</span>
                      </div>
                      <p className='mt-1 truncate text-sm text-muted-foreground'>{item.detail}</p>
                      <div className='mt-2 flex flex-wrap gap-1.5'>
                        <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${priorityTone[item.priority]}`}>
                          {item.priority}
                        </span>
                        <Badge variant='outline'>{item.status}</Badge>
                        <Badge variant='secondary'>{kindLabel[item.kind]}</Badge>
                      </div>
                    </div>
                    <div className='text-sm text-muted-foreground md:text-right'>{item.date}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <aside className='bg-muted/10 p-4'>
          {selectedItem ? (
            <div className='space-y-4'>
              <div>
                <div className='flex items-center gap-2 text-base font-semibold'>
                  {(() => {
                    const Icon = kindIcon[selectedItem.kind];
                    return <Icon className='size-4' />;
                  })()}
                  Work item
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Review the source, decision, evidence trail, and next action.
                </p>
              </div>

              <div className='rounded-lg border border-border bg-card p-4'>
                <div className='text-lg font-semibold leading-6 text-balance'>{selectedItem.title}</div>
                <div className='mt-3 flex flex-wrap gap-2'>
                  <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${priorityTone[selectedItem.priority]}`}>
                    {selectedItem.priority}
                  </span>
                  <Badge variant='outline'>{selectedItem.status}</Badge>
                  <Badge variant='secondary'>{kindLabel[selectedItem.kind]}</Badge>
                </div>
              </div>

              <div className='rounded-lg border border-dashed border-border bg-card p-4 text-sm'>
                <div className='flex items-center gap-2 font-medium'>
                  {selectedItem.kind === 'document' || selectedItem.kind === 'device' ? (
                    <FileText className='size-4 text-primary' />
                  ) : (
                    <Inbox className='size-4 text-primary' />
                  )}
                  {selectedItem.kind === 'document' || selectedItem.kind === 'device'
                    ? 'Source file preview'
                    : 'Task preview'}
                </div>
                <p className='mt-2 break-words text-muted-foreground'>{selectedItem.source}</p>
                <p className='mt-3 text-xs leading-5 text-muted-foreground'>
                  Open the workflow to inspect the source, parsed values, OCR summary, or operational context.
                </p>
              </div>

              <DetailBlock label='Patient/event detail' value={selectedItem.detail} />
              <DetailBlock label='Next decision' value={selectedItem.decision} />
              <DetailBlock label='Evidence trail' value={selectedItem.evidence} />
              <DetailBlock label='Received or due' value={selectedItem.date} />

              <div className='grid gap-2'>
                {selectedItem.kind === 'document' || selectedItem.kind === 'scheduling' ? (
                  <Button type='button' variant='secondary' className='w-full justify-start'>
                    <Sparkles className='size-4' />
                    {selectedItem.kind === 'document' ? 'AI summarize for review' : 'AI prepare appointment brief'}
                  </Button>
                ) : null}
                <Button asChild className='w-full justify-start'>
                  <Link href={selectedItem.href}>
                    <UserRoundCheck className='size-4' />
                    {actionLabel[selectedItem.kind]}
                  </Link>
                </Button>
                <Button asChild variant='outline' className='w-full justify-start bg-background'>
                  <Link href='/medical-data/timeline'>
                    <ExternalLink className='size-4' />
                    Open evidence timeline
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}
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
  icon: typeof Inbox;
  label: string;
  value: number;
  tone?: 'default' | 'amber';
}) => (
  <div className='rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'>
    <div className='flex min-h-20 items-start justify-between gap-3'>
      <div>
        <div className='text-sm font-medium leading-5 text-muted-foreground'>{label}</div>
        <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
      </div>
      <span
        className={[
          'inline-flex size-8 items-center justify-center rounded-lg border',
          tone === 'amber' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-border bg-muted/30 text-foreground'
        ].join(' ')}
      >
        <Icon className='size-4' />
      </span>
    </div>
  </div>
);

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-card p-3'>
    <div className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>{label}</div>
    <p className='mt-1 text-sm leading-6 text-foreground'>{value}</p>
  </div>
);

export default ClinicalInboxPage;
