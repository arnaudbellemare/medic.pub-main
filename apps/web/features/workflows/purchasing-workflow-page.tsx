'use client';

import { PurchaseRequestQuickActions } from '../hospital-operations/quick-action-forms';
import { usePurchaseRequests } from '../hospital-operations/use-hospital-operations';
import { MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge, type BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  PackageCheck,
  Pill,
  RefreshCcw,
  Search,
  ShoppingCart,
  Truck,
  Warehouse
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type PurchaseLane = 'all' | 'clinical-use' | 'requests' | 'odoo' | 'receiving' | 'reconciliation';
type PurchaseStatus = 'Clinical deduction' | 'Request pending' | 'Odoo handoff' | 'Receiving' | 'Reconciled' | 'Blocked';

type PurchaseCase = {
  id: string;
  lane: Exclude<PurchaseLane, 'all'>;
  title: string;
  item: string;
  department: string;
  quantity: string;
  status: PurchaseStatus;
  urgency: string;
  stockTrigger: string;
  requestState: string;
  odooState: string;
  receivingState: string;
  reconciliation: string;
  nextAction: string;
  reference: string;
};

const demoPurchaseCases: PurchaseCase[] = [
  {
    id: 'pur-heparin',
    lane: 'requests',
    title: 'Heparin urgent reorder',
    item: 'Heparin 5,000 IU',
    department: 'Dialysis / Pharmacy',
    quantity: '120 vials',
    status: 'Request pending',
    urgency: '36h stock-out risk',
    stockTrigger: 'Clinical dispensing dropped quantity below reorder point.',
    requestState: 'Purchase request drafted from stock threshold.',
    odooState: 'Waiting approval handoff',
    receivingState: 'Not received',
    reconciliation: 'Not reconciled until Odoo PO and receiving scan exist.',
    nextAction: 'Approve urgent request and push purchase order to Odoo.',
    reference: 'REQ-HEP-2201'
  },
  {
    id: 'pur-sutures',
    lane: 'clinical-use',
    title: 'OR sutures deducted from procedure',
    item: 'Vicryl 2-0 sutures',
    department: 'OR / Sterilization',
    quantity: '36 packs',
    status: 'Clinical deduction',
    urgency: 'Normal replenishment',
    stockTrigger: 'Stock deduction linked to completed surgical cases.',
    requestState: 'Suggested reorder generated.',
    odooState: 'Not pushed',
    receivingState: 'Not received',
    reconciliation: 'Clinical deduction matches procedure usage report.',
    nextAction: 'Review consumption trend before approving reorder.',
    reference: 'USE-OR-884'
  },
  {
    id: 'pur-gloves',
    lane: 'odoo',
    title: 'Gloves Odoo purchase handoff',
    item: 'Nitrile gloves M/L',
    department: 'Central supply',
    quantity: '80 boxes',
    status: 'Odoo handoff',
    urgency: 'Accounting approval',
    stockTrigger: 'Supply threshold reached in two units.',
    requestState: 'Approved by supply manager.',
    odooState: 'Pushed to Odoo, waiting cost-center approval.',
    receivingState: 'Not received',
    reconciliation: 'Open: requisition exists, Odoo PO pending approval.',
    nextAction: 'Resolve cost-center approval and keep retry log linked.',
    reference: 'ODOO-PO-DRAFT-77'
  },
  {
    id: 'pur-contrast',
    lane: 'receiving',
    title: 'Radiology contrast receiving',
    item: 'Iodinated contrast',
    department: 'Radiology',
    quantity: '24 bottles',
    status: 'Receiving',
    urgency: 'Expiry scan required',
    stockTrigger: 'Purchase order received at dock.',
    requestState: 'PO approved.',
    odooState: 'PO confirmed',
    receivingState: 'Lot and expiry scan missing.',
    reconciliation: 'Cannot post inventory accounting until lot/expiry captured.',
    nextAction: 'Scan lot, expiry, and delivery note before stock increase.',
    reference: 'RCV-RAD-421'
  },
  {
    id: 'pur-saline',
    lane: 'reconciliation',
    title: 'Saline inventory accounting',
    item: 'Normal saline 500ml',
    department: 'Inpatient supply',
    quantity: '300 bags',
    status: 'Reconciled',
    urgency: 'Closed',
    stockTrigger: 'Purchase received and stock increased.',
    requestState: 'Approved.',
    odooState: 'Odoo PO matched.',
    receivingState: 'Received and lot scanned.',
    reconciliation: 'Medic.pub stock movement matches Odoo inventory accounting.',
    nextAction: 'Close reconciliation report for the billing period.',
    reference: 'REC-SAL-300'
  }
];

const purchaseStatusLabel = (status: string): PurchaseStatus => {
  if (status === 'RECONCILED') return 'Reconciled';
  if (status === 'BLOCKED' || status === 'CANCELLED') return 'Blocked';
  if (status === 'RECEIVING' || status === 'RECEIVED') return 'Receiving';
  if (status === 'APPROVED' || status === 'SENT_TO_ODOO') return 'Odoo handoff';
  return 'Request pending';
};

const purchaseLane = (request: { status: string; stockTrigger: string }): Exclude<PurchaseLane, 'all'> => {
  if (request.status === 'RECONCILED') return 'reconciliation';
  if (request.status === 'RECEIVING' || request.status === 'RECEIVED') return 'receiving';
  if (request.status === 'APPROVED' || request.status === 'SENT_TO_ODOO') return 'odoo';
  if (request.stockTrigger.toLowerCase().includes('clinical')) return 'clinical-use';
  return 'requests';
};

const mapPurchaseRequest = (request: {
  id: string;
  requestNumber: string;
  itemName: string;
  department: string;
  quantity: number;
  unit: string;
  status: string;
  urgency: string;
  stockTrigger: string;
  requestState: string;
  odooState: string;
  receivingState: string;
  reconciliationNote: string;
  nextAction: string;
  odooPurchaseOrderRef: string | null;
}): PurchaseCase => ({
  id: request.id,
  lane: purchaseLane(request),
  title: request.requestNumber,
  item: request.itemName,
  department: request.department,
  quantity: `${request.quantity} ${request.unit}`,
  status: purchaseStatusLabel(request.status),
  urgency: request.urgency,
  stockTrigger: request.stockTrigger,
  requestState: request.requestState,
  odooState: request.odooState,
  receivingState: request.receivingState,
  reconciliation: request.reconciliationNote,
  nextAction: request.nextAction,
  reference: request.odooPurchaseOrderRef ?? request.requestNumber
});

const lanes: Array<{ value: PurchaseLane; label: string; icon: LucideIcon }> = [
  { value: 'all', label: 'All purchasing', icon: ShoppingCart },
  { value: 'clinical-use', label: 'Clinical deduction', icon: Pill },
  { value: 'requests', label: 'Requests', icon: ClipboardCheck },
  { value: 'odoo', label: 'Odoo handoff', icon: ArrowRight },
  { value: 'receiving', label: 'Receiving', icon: Truck },
  { value: 'reconciliation', label: 'Reconciliation', icon: FileCheck2 }
];

const statusVariant = (status: PurchaseStatus): BadgeProps['variant'] => {
  if (status === 'Reconciled') return 'green';
  if (status === 'Blocked') return 'red';
  if (status === 'Request pending' || status === 'Receiving' || status === 'Odoo handoff') return 'yellow';
  if (status === 'Clinical deduction') return 'blue';
  return 'outline';
};

export const PurchasingWorkflowPage = () => {
  const purchaseRequestsQuery = usePurchaseRequests();
  const [lane, setLane] = useState<PurchaseLane>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(demoPurchaseCases[0]?.id ?? '');
  const livePurchaseCases = useMemo(
    () => (purchaseRequestsQuery.data ?? []).map(mapPurchaseRequest),
    [purchaseRequestsQuery.data]
  );
  const purchaseCases = livePurchaseCases.length > 0 ? livePurchaseCases : demoPurchaseCases;

  const filteredCases = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return purchaseCases.filter((item) => {
      const matchesLane = lane === 'all' || item.lane === lane;
      const searchable = [
        item.title,
        item.item,
        item.department,
        item.quantity,
        item.status,
        item.urgency,
        item.stockTrigger,
        item.requestState,
        item.odooState,
        item.receivingState,
        item.reconciliation,
        item.reference
      ]
        .join(' ')
        .toLowerCase();

      return matchesLane && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [lane, query, purchaseCases]);

  const selectedCase = filteredCases.find((item) => item.id === selectedId) ?? filteredCases[0] ?? purchaseCases[0];
  const pendingRequests = purchaseCases.filter((item) => item.status === 'Request pending');
  const odooHandoffs = purchaseCases.filter((item) => item.status === 'Odoo handoff');
  const receiving = purchaseCases.filter((item) => item.status === 'Receiving');
  const reconciled = purchaseCases.filter((item) => item.status === 'Reconciled');
  const selectedPurchaseRequestRecord = (purchaseRequestsQuery.data ?? []).find((request) => request.id === selectedCase?.id);

  return (
    <div className='mx-auto flex w-full max-w-[1760px] flex-col gap-5 pb-10'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
          <div>
            <div className='mb-2 flex flex-wrap items-center gap-2'>
              <H2>Purchasing and supply handoff</H2>
              <Badge variant='outline'>Stock to Odoo</Badge>
            </div>
            <p className='max-w-3xl text-sm leading-6 text-muted-foreground'>
              Stock deduction linked to clinical events, pharmacy dispensing, purchase requests, Odoo purchase order
              handoff, receiving scan, and inventory accounting reconciliation.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='outline' size='sm'>
              <Link href='/stock-pharmacy'>
                <Warehouse className='size-4' />
                Stock / pharmacy
              </Link>
            </Button>
            <Button asChild size='sm'>
              <Link href='/integrations'>
                <ArrowRight className='size-4' />
                Odoo sync
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className='grid gap-3 md:grid-cols-4'>
        <Metric
          icon={ClipboardCheck}
          label='Pending requests'
          value={pendingRequests.length}
          detail='Need approval'
          variant={pendingRequests.length ? 'yellow' : 'green'}
        />
        <Metric icon={ArrowRight} label='Odoo handoffs' value={odooHandoffs.length} detail='PO approval queue' variant='yellow' />
        <Metric icon={Truck} label='Receiving scans' value={receiving.length} detail='Lot/expiry needed' variant='blue' />
        <Metric icon={FileCheck2} label='Reconciled' value={reconciled.length} detail='Stock matches accounting' variant='green' />
      </div>

      <PurchaseRequestQuickActions selectedRequest={selectedPurchaseRequestRecord} />

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[700px] xl:grid-cols-[260px_minmax(0,1fr)_430px]'>
          <aside className='border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='px-2 text-xs font-semibold uppercase text-muted-foreground'>Supply lanes</div>
            <div className='mt-3 space-y-1'>
              {lanes.map((option) => {
                const Icon = option.icon;
                const active = lane === option.value;
                const count =
                  option.value === 'all'
                    ? purchaseCases.length
                    : purchaseCases.filter((item) => item.lane === option.value).length;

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
              <label htmlFor='purchase-search' className='px-2 text-xs font-semibold uppercase text-muted-foreground'>
                Search
              </label>
              <div className='relative mt-2'>
                <Search
                  aria-hidden='true'
                  className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
                />
                <Input
                  id='purchase-search'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedId('');
                  }}
                  placeholder='Item, PO, department'
                  className='pl-9'
                />
              </div>
            </div>
          </aside>

          <section className='min-w-0 border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <div className='text-base font-semibold'>Supply worklist</div>
                <div className='mt-1 text-sm text-muted-foreground'>{filteredCases.length} visible supply cases.</div>
              </div>
              <MedicStatusBadge icon={RefreshCcw}>{odooHandoffs.length} Odoo handoff</MedicStatusBadge>
            </div>

            {filteredCases.map((item) => (
              <MedicWorklistRow
                key={item.id}
                selected={selectedCase?.id === item.id}
                onClick={() => setSelectedId(item.id)}
                className='p-4'
              >
                <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='font-semibold'>{item.title}</span>
                      <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
                    </div>
                    <p className='mt-1 text-sm text-muted-foreground'>
                      {item.item} · {item.department} · {item.quantity}
                    </p>
                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{item.nextAction}</p>
                  </div>
                  <div className='flex flex-wrap gap-2 md:justify-end'>
                    <Badge variant={item.reconciliation.includes('matches') ? 'green' : 'yellow'}>Reconciliation</Badge>
                    <Badge variant='outline'>{item.reference}</Badge>
                  </div>
                </div>
              </MedicWorklistRow>
            ))}
          </section>

          <aside className='bg-card'>
            {selectedCase ? (
              <PurchaseDetail item={selectedCase} />
            ) : (
              <div className='p-5 text-sm text-muted-foreground'>Select a purchase case to inspect handoff state.</div>
            )}
          </aside>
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

const PurchaseDetail = ({ item }: { item: PurchaseCase }) => {
  const steps = [
    { label: 'Clinical stock trigger', value: item.stockTrigger, done: true, icon: Pill },
    { label: 'Purchase request', value: item.requestState, done: !item.requestState.includes('drafted'), icon: ClipboardCheck },
    { label: 'Odoo PO handoff', value: item.odooState, done: item.odooState.includes('confirmed') || item.odooState.includes('matched'), icon: ShoppingCart },
    { label: 'Receiving scan', value: item.receivingState, done: item.receivingState.includes('Received'), icon: Truck },
    { label: 'Inventory accounting', value: item.reconciliation, done: item.reconciliation.includes('matches'), icon: FileCheck2 }
  ];

  return (
    <div className='flex h-full flex-col'>
      <div className='border-b border-border p-5'>
        <div className='flex items-start justify-between gap-3'>
          <div>
            <div className='text-lg font-semibold'>{item.item}</div>
            <p className='mt-1 text-sm text-muted-foreground'>
              {item.department} · {item.quantity}
            </p>
          </div>
          <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
        </div>
        <div className='mt-4 flex flex-wrap gap-2'>
          <Badge variant='outline'>{item.reference}</Badge>
          <Badge variant={item.urgency.includes('risk') ? 'red' : 'outline'}>{item.urgency}</Badge>
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto p-5'>
        <section>
          <div className='text-sm font-semibold'>Supply-chain control points</div>
          <div className='mt-3 space-y-2'>
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div key={step.label} className='flex gap-3 rounded-lg border border-border bg-background p-3 text-sm'>
                  <Icon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-primary' />
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center justify-between gap-3'>
                      <div className='font-medium'>{step.label}</div>
                      {step.done ? (
                        <CheckCircle2 aria-hidden='true' className='size-4 text-primary' />
                      ) : (
                        <AlertTriangle aria-hidden='true' className='size-4 text-amber-600' />
                      )}
                    </div>
                    <div className='mt-1 text-muted-foreground'>{step.value}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className='mt-5'>
          <div className='text-sm font-semibold'>Next action</div>
          <div className='mt-3 rounded-lg border border-border bg-muted/15 p-3 text-sm text-muted-foreground'>
            {item.nextAction}
          </div>
        </section>
      </div>

      <div className='border-t border-border bg-muted/15 p-5'>
        <div className='grid gap-2'>
          <Button asChild>
            <Link href='/integrations'>
              <ArrowRight className='size-4' />
              Open Odoo sync
            </Link>
          </Button>
          <div className='grid grid-cols-2 gap-2'>
            <Button asChild variant='outline'>
              <Link href='/stock-pharmacy'>
                <Warehouse className='size-4' />
                Stock
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Billing
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
