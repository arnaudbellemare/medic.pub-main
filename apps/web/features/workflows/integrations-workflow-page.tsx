'use client';

import { SyncEventQuickActions } from '../hospital-operations/quick-action-forms';
import { useErpSyncEvents } from '../hospital-operations/use-hospital-operations';
import { MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge, type BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  DatabaseZap,
  FileClock,
  FileText,
  PackageCheck,
  PlugZap,
  RefreshCcw,
  Search,
  ShieldCheck,
  ShoppingCart
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type SyncLane = 'all' | 'push' | 'pull' | 'failed' | 'retry' | 'reconciliation';
type SyncStatus = 'Synced' | 'Failed' | 'Retry queued' | 'Reconciled' | 'Manual review';
type SystemMode = 'Odoo first' | 'SAP if present' | 'Local HIS' | 'Manual export';

type SyncEvent = {
  id: string;
  lane: Exclude<SyncLane, 'all'>;
  title: string;
  system: string;
  mode: SystemMode;
  direction: string;
  owner: string;
  status: SyncStatus;
  failureReason: string;
  retryState: string;
  reconciliation: string;
  payload: string;
  nextAction: string;
  reference: string;
};

const demoSyncEvents: SyncEvent[] = [
  {
    id: 'sync-patient-adt',
    lane: 'push',
    title: 'Patient/admission event push',
    system: 'Medic.pub -> Odoo',
    mode: 'Odoo first',
    direction: 'Outbound',
    owner: 'Integration admin',
    status: 'Synced',
    failureReason: '-',
    retryState: 'No retry needed',
    reconciliation: 'Identity snapshot accepted',
    payload: 'Patient ID, hospital ID, encounter number, admission timestamp',
    nextAction: 'Keep admission event ownership in Medic.pub and monitor Odoo invoice creation.',
    reference: 'ADT-2026-0142'
  },
  {
    id: 'sync-invoice-status',
    lane: 'pull',
    title: 'Invoice status import',
    system: 'Odoo -> Medic.pub',
    mode: 'Odoo first',
    direction: 'Inbound',
    owner: 'Finance',
    status: 'Synced',
    failureReason: '-',
    retryState: 'No retry needed',
    reconciliation: 'Invoice F-2026-3842 matches ERP ledger',
    payload: 'Odoo invoice ID, validation state, cancellation state, patient-visible bill status',
    nextAction: 'Publish updated invoice status to patient portal.',
    reference: 'ODOO-INV-88431'
  },
  {
    id: 'sync-payment-reference',
    lane: 'reconciliation',
    title: 'Payment reference import',
    system: 'ERP -> Medic.pub',
    mode: 'SAP if present',
    direction: 'Inbound',
    owner: 'Accounting',
    status: 'Manual review',
    failureReason: 'Hospital has not confirmed whether SAP is used for payment ledger.',
    retryState: 'Blocked until discovery',
    reconciliation: 'Cannot reconcile until target finance system is confirmed',
    payload: 'Payment reference, paid amount, payer share, patient balance',
    nextAction: 'Confirm if the hospital uses Odoo, SAP, local HIS, paper, or hybrid payment tracking.',
    reference: 'DISCOVERY-PAYMENT'
  },
  {
    id: 'sync-purchase-handoff',
    lane: 'push',
    title: 'Purchase order handoff',
    system: 'Medic.pub -> Odoo purchasing',
    mode: 'Odoo first',
    direction: 'Outbound',
    owner: 'Purchasing',
    status: 'Retry queued',
    failureReason: 'Supplier cost center missing from purchase request.',
    retryState: 'Retry after cost center mapping',
    reconciliation: 'Open discrepancy: requisition exists but Odoo PO not created',
    payload: 'Purchase request, stock threshold, supplier, cost center, requested quantity',
    nextAction: 'Map cost center and replay purchase handoff from retry queue.',
    reference: 'REQ-HEP-2201'
  },
  {
    id: 'sync-pacs-failure',
    lane: 'failed',
    title: 'PACS metadata push',
    system: 'Medic.pub -> PACS',
    mode: 'Local HIS',
    direction: 'Outbound',
    owner: 'Radiology / IT',
    status: 'Failed',
    failureReason: 'Missing modality code in imaging metadata.',
    retryState: 'Needs mapper correction before replay',
    reconciliation: 'Document exists in Medic.pub, PACS accession missing',
    payload: 'Patient ID, accession, modality code, report document reference',
    nextAction: 'Map missing modality code and replay failed events.',
    reference: 'PACS-ERR-031'
  },
  {
    id: 'sync-manual-export',
    lane: 'reconciliation',
    title: 'Manual billing export',
    system: 'Medic.pub CSV -> Finance',
    mode: 'Manual export',
    direction: 'Outbound',
    owner: 'Billing office',
    status: 'Reconciled',
    failureReason: '-',
    retryState: 'Manual archive retained',
    reconciliation: 'Export total matches billing reconciliation screen',
    payload: 'Patient bill, service catalog line, tariff, invoice state, ERP reference column',
    nextAction: 'Keep manual export until API ownership and finance system are confirmed.',
    reference: 'BILL-EXPORT-2026-07'
  }
];

const syncStatusLabel = (status: string): SyncStatus => {
  if (status === 'SUCCESS') return 'Synced';
  if (status === 'FAILED') return 'Failed';
  if (status === 'RETRYING') return 'Retry queued';
  if (status === 'RECONCILED') return 'Reconciled';
  return 'Manual review';
};

const syncLane = (event: { direction: string; status: string }): Exclude<SyncLane, 'all'> => {
  if (event.status === 'FAILED') return 'failed';
  if (event.status === 'RETRYING') return 'retry';
  if (event.status === 'RECONCILED') return 'reconciliation';
  if (event.direction === 'PULL' || event.direction === 'MANUAL_IMPORT') return 'pull';
  if (event.direction === 'MANUAL_EXPORT') return 'reconciliation';
  return 'push';
};

const systemMode = (system: string): SystemMode => {
  if (system === 'ODOO') return 'Odoo first';
  if (system === 'SAP') return 'SAP if present';
  if (system === 'LOCAL_HIS') return 'Local HIS';
  return 'Manual export';
};

const mapSyncEvent = (event: {
  id: string;
  system: string;
  direction: string;
  kind: string;
  status: string;
  aggregateType: string;
  externalReference: string | null;
  title: string;
  ownerRole: string;
  failureReason: string;
  retryCount: number;
  reconciliationNote: string;
  payload: unknown;
}): SyncEvent => {
  const status = syncStatusLabel(event.status);

  return {
    id: event.id,
    lane: syncLane(event),
    title: event.title,
    system: `${event.system} ${event.direction}`,
    mode: systemMode(event.system),
    direction: event.direction.replace('_', ' '),
    owner: event.ownerRole,
    status,
    failureReason: event.failureReason || '-',
    retryState: event.retryCount > 0 ? `${event.retryCount} retry attempt${event.retryCount === 1 ? '' : 's'}` : 'No retry queued',
    reconciliation: event.reconciliationNote || 'No reconciliation note yet',
    payload: event.payload ? JSON.stringify(event.payload) : `${event.kind} on ${event.aggregateType}`,
    nextAction:
      status === 'Failed'
        ? 'Fix the failure reason and replay from the retry queue.'
        : status === 'Retry queued'
          ? 'Retry after the mapped dependency is corrected.'
          : 'Monitor and reconcile against the owning system.',
    reference: event.externalReference ?? event.id.slice(0, 8)
  };
};

const lanes: Array<{ value: SyncLane; label: string; icon: LucideIcon }> = [
  { value: 'all', label: 'All sync events', icon: PlugZap },
  { value: 'push', label: 'Push to ERP', icon: ArrowUpFromLine },
  { value: 'pull', label: 'Pull from ERP', icon: ArrowDownToLine },
  { value: 'failed', label: 'Failures', icon: AlertTriangle },
  { value: 'retry', label: 'Retry queue', icon: RefreshCcw },
  { value: 'reconciliation', label: 'Reconciliation', icon: ClipboardCheck }
];

const ownershipRows = [
  ['Odoo first', 'Use when hospital runs Odoo for billing, accounting, purchasing, stock, or payroll.'],
  ['SAP only if present', 'Do not sell Medic.pub as SAP-dependent; integrate SAP only where the hospital uses it.'],
  ['Local HIS / paper', 'Begin with manual export/import and reconciliation before API automation.'],
  ['Medic.pub owns', 'Patient identity, admissions, clinical evidence, portal visibility, access logs.'],
  ['ERP owns', 'Final invoice ledger, accounting entries, purchasing approvals, payment references.']
];

const statusVariant = (status: SyncStatus): BadgeProps['variant'] => {
  if (status === 'Synced' || status === 'Reconciled') return 'green';
  if (status === 'Failed') return 'red';
  if (status === 'Retry queued' || status === 'Manual review') return 'yellow';
  return 'outline';
};

const laneMatches = (event: SyncEvent, lane: SyncLane) =>
  lane === 'all' ||
  event.lane === lane ||
  (lane === 'retry' && event.status === 'Retry queued') ||
  (lane === 'failed' && event.status === 'Failed');

export const IntegrationsWorkflowPage = () => {
  const syncEventsQuery = useErpSyncEvents();
  const [lane, setLane] = useState<SyncLane>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(demoSyncEvents[0]?.id ?? '');
  const liveSyncEvents = useMemo(() => (syncEventsQuery.data ?? []).map(mapSyncEvent), [syncEventsQuery.data]);
  const syncEvents = liveSyncEvents.length > 0 ? liveSyncEvents : demoSyncEvents;

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return syncEvents.filter((event) => {
      const searchable = [
        event.title,
        event.system,
        event.mode,
        event.owner,
        event.status,
        event.failureReason,
        event.retryState,
        event.reconciliation,
        event.payload,
        event.reference
      ]
        .join(' ')
        .toLowerCase();

      return laneMatches(event, lane) && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [lane, query, syncEvents]);

  const selectedEvent = filteredEvents.find((event) => event.id === selectedId) ?? filteredEvents[0] ?? syncEvents[0];
  const failedEvents = syncEvents.filter((event) => event.status === 'Failed');
  const retryEvents = syncEvents.filter((event) => event.status === 'Retry queued');
  const reconciledEvents = syncEvents.filter((event) => event.status === 'Reconciled' || event.status === 'Synced');
  const selectedSyncEventRecord = (syncEventsQuery.data ?? []).find((event) => event.id === selectedEvent?.id);

  return (
    <div className='mx-auto flex w-full max-w-[1760px] flex-col gap-5 pb-10'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
          <div>
            <div className='mb-2 flex flex-wrap items-center gap-2'>
              <H2>Integrations and ERP sync</H2>
              <Badge variant='outline'>Odoo / SAP / local HIS</Badge>
            </div>
            <p className='max-w-3xl text-sm leading-6 text-muted-foreground'>
              Odoo-first where used by the hospital, SAP only if present, local HIS/manual export where required, with
              sync logs, failure reasons, retry queue, and reconciliation evidence.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='outline' size='sm'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Billing
              </Link>
            </Button>
            <Button asChild size='sm'>
              <Link href='/implementation-roadmap'>
                <ClipboardCheck className='size-4' />
                Roadmap
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className='grid gap-3 md:grid-cols-4'>
        <Metric icon={DatabaseZap} label='Sync events' value={syncEvents.length} detail='Push, pull, manual export' />
        <Metric
          icon={AlertTriangle}
          label='Failed'
          value={failedEvents.length}
          detail='Needs mapper/data fix'
          variant={failedEvents.length ? 'red' : 'green'}
        />
        <Metric
          icon={RefreshCcw}
          label='Retry queued'
          value={retryEvents.length}
          detail='Replay after correction'
          variant={retryEvents.length ? 'yellow' : 'green'}
        />
        <Metric
          icon={CheckCircle2}
          label='Reconciled / synced'
          value={reconciledEvents.length}
          detail='No open discrepancy'
          variant='green'
        />
      </div>

      <SyncEventQuickActions selectedEvent={selectedSyncEventRecord} />

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[720px] xl:grid-cols-[260px_minmax(0,1fr)_450px]'>
          <aside className='border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='px-2 text-xs font-semibold uppercase text-muted-foreground'>Sync lanes</div>
            <div className='mt-3 space-y-1'>
              {lanes.map((option) => {
                const Icon = option.icon;
                const active = lane === option.value;
                const count = syncEvents.filter((event) => laneMatches(event, option.value)).length;

                return (
                  <button
                    key={option.value}
                    type='button'
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-card',
                      active && 'bg-card text-foreground shadow-sm ring-1 ring-border'
                    )}
                    onClick={() => {
                      setLane(option.value);
                      setSelectedId('');
                    }}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Icon aria-hidden='true' className='size-4 shrink-0 text-primary' />
                      <span className='truncate font-medium'>{option.label}</span>
                    </span>
                    <span className='text-xs tabular-nums text-muted-foreground'>{count}</span>
                  </button>
                );
              })}
            </div>

            <div className='mt-5'>
              <label htmlFor='sync-search' className='px-2 text-xs font-semibold uppercase text-muted-foreground'>
                Search
              </label>
              <div className='relative mt-2'>
                <Search
                  aria-hidden='true'
                  className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
                />
                <Input
                  id='sync-search'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedId('');
                  }}
                  placeholder='System, ref, failure'
                  className='pl-9'
                />
              </div>
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-3 text-sm'>
              <div className='flex items-center gap-2 font-medium'>
                <ShieldCheck aria-hidden='true' className='size-4 text-primary' />
                Integration rule
              </div>
              <p className='mt-2 text-muted-foreground'>
                Do not automate ownership confusion. Confirm system of record, then sync with logs and reconciliation.
              </p>
            </div>
          </aside>

          <section className='min-w-0 border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <div className='text-base font-semibold'>Sync log</div>
                <div className='mt-1 text-sm text-muted-foreground'>{filteredEvents.length} visible integration events.</div>
              </div>
              <MedicStatusBadge icon={ArrowLeftRight}>{retryEvents.length} retry queued</MedicStatusBadge>
            </div>

            {filteredEvents.map((event) => (
              <MedicWorklistRow
                key={event.id}
                selected={selectedEvent?.id === event.id}
                onClick={() => setSelectedId(event.id)}
                className='p-4'
              >
                <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='font-semibold'>{event.title}</span>
                      <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
                      <Badge variant='outline'>{event.mode}</Badge>
                    </div>
                    <p className='mt-1 text-sm text-muted-foreground'>
                      {event.system} · {event.direction} · {event.reference}
                    </p>
                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{event.nextAction}</p>
                  </div>
                  <div className='flex flex-wrap gap-2 md:justify-end'>
                    <Badge variant={event.failureReason === '-' ? 'green' : 'yellow'}>
                      {event.failureReason === '-' ? 'No failure' : 'Failure reason'}
                    </Badge>
                    <Badge variant={event.reconciliation.includes('Open') || event.reconciliation.includes('Cannot') ? 'yellow' : 'green'}>
                      Reconciliation
                    </Badge>
                  </div>
                </div>
              </MedicWorklistRow>
            ))}
          </section>

          <aside className='bg-card'>
            {selectedEvent ? (
              <SyncDetail event={selectedEvent} />
            ) : (
              <div className='p-5 text-sm text-muted-foreground'>Select a sync event to review integration evidence.</div>
            )}
          </aside>
        </div>
      </MedicPanel>

      <MedicPanel className='overflow-hidden'>
        <div className='border-b border-border p-4 font-semibold'>System ownership rules</div>
        <div className='divide-y divide-border'>
          {ownershipRows.map(([label, detail]) => (
            <div key={label} className='grid gap-2 p-4 text-sm md:grid-cols-[180px_1fr]'>
              <div className='font-medium'>{label}</div>
              <div className='text-muted-foreground'>{detail}</div>
            </div>
          ))}
        </div>
      </MedicPanel>
    </div>
  );
};

const Metric = ({
  icon: Icon,
  label,
  value,
  detail,
  variant = 'outline'
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  detail: string;
  variant?: BadgeProps['variant'];
}) => (
  <div className='rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-start justify-between gap-3'>
      <div>
        <div className='text-sm font-medium text-muted-foreground'>{label}</div>
        <div className='mt-2 text-2xl font-semibold tabular-nums'>{value}</div>
        <div className='mt-1 text-sm text-muted-foreground'>{detail}</div>
      </div>
      <Badge variant={variant}>
        <Icon aria-hidden='true' className='size-3.5' />
      </Badge>
    </div>
  </div>
);

const SyncDetail = ({ event }: { event: SyncEvent }) => {
  const evidence = [
    { label: 'System', value: event.system },
    { label: 'Mode', value: event.mode },
    { label: 'Direction', value: event.direction },
    { label: 'Owner', value: event.owner },
    { label: 'Failure reason', value: event.failureReason },
    { label: 'Retry state', value: event.retryState },
    { label: 'Reconciliation', value: event.reconciliation },
    { label: 'Payload', value: event.payload }
  ];

  return (
    <div className='flex h-full flex-col'>
      <div className='border-b border-border p-5'>
        <div className='flex items-start justify-between gap-3'>
          <div>
            <div className='text-lg font-semibold'>{event.title}</div>
            <p className='mt-1 text-sm text-muted-foreground'>{event.reference}</p>
          </div>
          <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto p-5'>
        <section>
          <div className='text-sm font-semibold'>Sync evidence</div>
          <div className='mt-3 space-y-2'>
            {evidence.map((item) => (
              <div key={item.label} className='rounded-lg border border-border bg-background p-3 text-sm'>
                <div className='text-xs font-semibold uppercase text-muted-foreground'>{item.label}</div>
                <div className='mt-1 text-foreground'>{item.value}</div>
              </div>
            ))}
          </div>
        </section>

        <section className='mt-5'>
          <div className='text-sm font-semibold'>Next action</div>
          <div className='mt-3 rounded-lg border border-border bg-muted/15 p-3 text-sm text-muted-foreground'>
            {event.nextAction}
          </div>
        </section>
      </div>

      <div className='border-t border-border bg-muted/15 p-5'>
        <div className='grid gap-2'>
          <Button asChild>
            <Link href='/billing-odoo'>
              <CreditCard className='size-4' />
              Billing and ERP plan
            </Link>
          </Button>
          <div className='grid grid-cols-2 gap-2'>
            <Button asChild variant='outline'>
              <Link href='/stock-pharmacy'>
                <PackageCheck className='size-4' />
                Stock
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link href='/purchasing'>
                <ShoppingCart className='size-4' />
                Purchasing
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
