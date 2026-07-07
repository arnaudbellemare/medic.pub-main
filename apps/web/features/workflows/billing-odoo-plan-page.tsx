'use client';

import { HospitalImplementationRoadmap } from './hospital-implementation-roadmap';
import { InvoiceQuickActions } from '../hospital-operations/quick-action-forms';
import { useErpSyncEvents, useHospitalInvoices, useInsuranceClaims } from '../hospital-operations/use-hospital-operations';
import { MedicPanel, MedicStatusBadge } from '@/components/medic-design-system';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { H2 } from '@repo/ui/components/typography';
import type { HospitalInvoice } from '@repo/database/schema';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  DatabaseZap,
  FileClock,
  FileText,
  PackageCheck,
  PlugZap,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  UsersRound
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type Tone = 'green' | 'yellow' | 'red' | 'blue' | 'outline';

type Stage = {
  title: string;
  detail: string;
  owner: string;
  status: string;
  tone: Tone;
  icon: LucideIcon;
};

const ownershipRows = [
  ['Patient identity', 'Medic.pub', 'Odoo receives billing identity snapshot after validation.'],
  ['Admissions / encounters', 'Medic.pub first', 'Odoo can receive admission and billing events.'],
  ['Clinical records', 'Medic.pub', 'Clinical evidence and documents are not owned by Odoo.'],
  ['Invoices', 'Odoo later / ERP final ledger', 'Medic.pub shows state, patient copy, and reconciliation.'],
  ['TPA / insurance claim', 'Medic.pub + payer', 'Claim packet links invoice, documents, payer response, denial, and reimbursement.'],
  ['Stock and purchases', 'Shared later', 'Medic.pub owns clinical deduction; Odoo owns purchase accounting.']
];

const billingStages: Stage[] = [
  {
    title: 'Service catalog',
    detail: 'Hospital services, departments, billable items, and tariff version.',
    owner: 'Billing admin',
    status: 'Configure first',
    tone: 'green',
    icon: FileText
  },
  {
    title: 'Medical act coding',
    detail: 'Local act codes, ICD mapping where needed, procedure/service references.',
    owner: 'Clinical + billing',
    status: 'Discovery',
    tone: 'yellow',
    icon: ClipboardCheck
  },
  {
    title: 'Invoice draft',
    detail: 'Draft invoice created from encounter, services, stock, and documents.',
    owner: 'Billing desk',
    status: 'Workflow',
    tone: 'blue',
    icon: ReceiptText
  },
  {
    title: 'Validation / cancellation',
    detail: 'Finance validates, cancels, corrects, or sends invoice to ERP.',
    owner: 'Finance',
    status: 'Control point',
    tone: 'yellow',
    icon: ShieldCheck
  },
  {
    title: 'Patient portal bill',
    detail: 'Patient sees invoice status, payer share, receipts, and documents.',
    owner: 'Patient portal',
    status: 'Visible',
    tone: 'green',
    icon: CreditCard
  },
  {
    title: 'ERP reference',
    detail: 'Odoo/SAP/local HIS invoice ID stored for reconciliation.',
    owner: 'Integration admin',
    status: 'Sync ready',
    tone: 'blue',
    icon: PlugZap
  }
];

const claimStages: Stage[] = [
  {
    title: 'Eligibility',
    detail: 'Coverage, payer, employer, mutual, or TPA eligibility recorded.',
    owner: 'Insurance desk',
    status: 'Required',
    tone: 'green',
    icon: ShieldCheck
  },
  {
    title: 'Pre-authorization',
    detail: 'Approval needed for surgery, imaging, dialysis, or specialty care.',
    owner: 'Care coordination',
    status: 'Conditional',
    tone: 'yellow',
    icon: FileClock
  },
  {
    title: 'Claim package',
    detail: 'Invoice plus medical documents, procedure note, lab/imaging evidence.',
    owner: 'Billing + clinical',
    status: 'Assemble',
    tone: 'blue',
    icon: FileText
  },
  {
    title: 'Submission',
    detail: 'Manual upload, export file, or API submit when payer supports it.',
    owner: 'TPA operator',
    status: 'Track',
    tone: 'outline',
    icon: ArrowRight
  },
  {
    title: 'Denial / resubmission',
    detail: 'Reject reason, missing document, correction task, and resubmission log.',
    owner: 'Insurance desk',
    status: 'Exception',
    tone: 'red',
    icon: AlertTriangle
  },
  {
    title: 'Reimbursement',
    detail: 'Accepted amount, payer date, patient balance, and receipt handoff.',
    owner: 'Finance',
    status: 'Close loop',
    tone: 'green',
    icon: CircleDollarSign
  }
];

const syncEvents = [
  {
    event: 'Patient/admission push',
    system: 'Medic.pub -> Odoo',
    status: 'Ready after Phase 1',
    owner: 'Integration admin',
    evidence: 'Patient ID, encounter number, admission timestamp'
  },
  {
    event: 'Invoice status import',
    system: 'Odoo -> Medic.pub',
    status: 'Phase 3',
    owner: 'Finance',
    evidence: 'ERP invoice ID, validation status, cancellation status'
  },
  {
    event: 'Payment reference import',
    system: 'Odoo/SAP -> Medic.pub',
    status: 'Phase 3',
    owner: 'Accounting',
    evidence: 'Payment reference, paid amount, payment date'
  },
  {
    event: 'Purchase order handoff',
    system: 'Medic.pub -> Odoo',
    status: 'Phase 5',
    owner: 'Purchasing',
    evidence: 'Stock threshold, requisition, supplier, PO status'
  }
];

const guardrails = [
  'Odoo first where the hospital uses Odoo.',
  'SAP only if the hospital already uses SAP for finance, procurement, billing, or reporting.',
  'Manual export/import before full bidirectional automation.',
  'Every push/pull must have sync log, failure reason, retry state, and reconciliation.',
  'Medic.pub stays the clinical and patient workflow layer, not a SAP replacement.'
];

const badgeVariant = (tone: Tone) => {
  if (tone === 'green') return 'green';
  if (tone === 'yellow') return 'yellow';
  if (tone === 'red') return 'red';
  if (tone === 'blue') return 'blue';
  return 'outline';
};

const StageCard = ({ stage }: { stage: Stage }) => {
  const Icon = stage.icon;

  return (
    <div className='rounded-lg border border-border bg-card p-4 shadow-sm'>
      <div className='flex items-start justify-between gap-3'>
        <span className='inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted/35 text-primary'>
          <Icon aria-hidden='true' className='size-4' />
        </span>
        <Badge variant={badgeVariant(stage.tone)}>{stage.status}</Badge>
      </div>
      <div className='mt-4 text-sm font-semibold'>{stage.title}</div>
      <p className='mt-2 min-h-12 text-sm leading-5 text-muted-foreground'>{stage.detail}</p>
      <div className='mt-4 text-xs font-medium text-muted-foreground'>Owner</div>
      <div className='mt-1 text-sm font-medium'>{stage.owner}</div>
    </div>
  );
};

export const BillingOdooPlanPage = () => {
  const invoicesQuery = useHospitalInvoices();
  const claimsQuery = useInsuranceClaims();
  const syncEventsQuery = useErpSyncEvents();
  const invoices = invoicesQuery.data ?? [];
  const claims = claimsQuery.data ?? [];
  const liveSyncEvents = syncEventsQuery.data ?? [];
  const payableInvoices = invoices.filter((invoice) => ['PAYMENT_PENDING', 'PARTIALLY_PAID', 'VALIDATED'].includes(invoice.status));
  const rejectedClaims = claims.filter((claim) => claim.status === 'REJECTED');
  const failedSyncEvents = liveSyncEvents.filter((event) => event.status === 'FAILED' || event.status === 'RETRYING');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const selectedInvoice = invoices.find((invoice) => invoice.id === selectedInvoiceId) ?? invoices[0];

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-4 md:flex-row md:items-start md:justify-between'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <H2>Billing, TPA and Odoo planning</H2>
            <Badge variant='outline'>Revenue cycle</Badge>
          </div>
          <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
            Algeria deployment should make patient identity, invoice state, claim evidence, ERP sync, and reconciliation
            visible before any full automation is promised.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button asChild variant='outline' size='sm'>
            <Link href='/insurance'>
              <ShieldCheck className='size-4' />
              Insurance board
            </Link>
          </Button>
          <Button asChild size='sm'>
            <Link href='/implementation-roadmap'>
              <ClipboardCheck className='size-4' />
              Full roadmap
            </Link>
          </Button>
        </div>
      </div>

      <div className='grid gap-3 md:grid-cols-4'>
        <Metric icon={UsersRound} label='Identity dependency' value='ADT first' detail='Patient and encounter registry' />
        <Metric icon={ReceiptText} label='Invoices' value={invoices.length ? String(invoices.length) : '6 states'} detail={`${payableInvoices.length} needing payment action`} />
        <Metric icon={ShieldCheck} label='Claims' value={claims.length ? String(claims.length) : '6 steps'} detail={`${rejectedClaims.length} rejected or appeal-ready`} />
        <Metric icon={DatabaseZap} label='ERP sync' value={liveSyncEvents.length ? String(liveSyncEvents.length) : '4 events'} detail={`${failedSyncEvents.length} failed or retry queued`} />
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_430px]'>
        <InvoiceQuickActions selectedInvoice={selectedInvoice} />
        <MedicPanel className='overflow-hidden'>
          <div className='border-b border-border p-4'>
            <div className='font-semibold'>Live invoice records</div>
            <p className='mt-1 text-sm text-muted-foreground'>
              Select an invoice to update its state. New records appear here after creation.
            </p>
          </div>
          <div className='divide-y divide-border'>
            {invoices.length > 0 ? (
              invoices.slice(0, 6).map((invoice) => (
                <button
                  key={invoice.id}
                  type='button'
                  className='flex w-full flex-col gap-2 p-4 text-left transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  onClick={() => setSelectedInvoiceId(invoice.id)}
                >
                  <div className='flex items-center justify-between gap-3'>
                    <span className='font-medium'>{invoice.invoiceNumber}</span>
                    <Badge variant={invoice.status === 'PAID' || invoice.status === 'ERP_SYNCED' ? 'green' : 'outline'}>
                      {invoice.status}
                    </Badge>
                  </div>
                  <div className='text-sm text-muted-foreground'>{invoice.description || 'No description'}</div>
                  <div className='text-sm font-medium tabular-nums'>{formatInvoiceMoney(invoice)}</div>
                </button>
              ))
            ) : (
              <div className='p-4 text-sm text-muted-foreground'>
                No live invoices yet. Create the first invoice from the action panel.
              </div>
            )}
          </div>
        </MedicPanel>
      </div>

      <MedicPanel className='p-4'>
        <div className='flex flex-col gap-2 md:flex-row md:items-center md:justify-between'>
          <div>
            <div className='font-semibold'>Deployment priority chain</div>
            <p className='mt-1 text-sm text-muted-foreground'>
              The billing module depends on the same rollout sequence as the hospital implementation plan.
            </p>
          </div>
          <MedicStatusBadge icon={CheckCircle2}>Start with clean ownership</MedicStatusBadge>
        </div>
        <div className='mt-4'>
          <HospitalImplementationRoadmap mode='compact' />
        </div>
      </MedicPanel>

      <MedicPanel className='overflow-hidden'>
        <div className='border-b border-border p-4'>
          <div className='font-semibold'>Billing and invoice lifecycle</div>
          <p className='mt-1 text-sm text-muted-foreground'>
            The first production workflow should show what was charged, why, by whom, and what state the invoice is in.
          </p>
        </div>
        <div className='grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3'>
          {billingStages.map((stage) => (
            <StageCard key={stage.title} stage={stage} />
          ))}
        </div>
      </MedicPanel>

      <MedicPanel className='overflow-hidden'>
        <div className='border-b border-border p-4'>
          <div className='font-semibold'>TPA / insurance reimbursement workflow</div>
          <p className='mt-1 text-sm text-muted-foreground'>
            Claims become reliable only after invoice, encounter, coverage, and document evidence are connected.
          </p>
        </div>
        <div className='grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3'>
          {claimStages.map((stage) => (
            <StageCard key={stage.title} stage={stage} />
          ))}
        </div>
      </MedicPanel>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]'>
        <MedicPanel className='overflow-hidden'>
          <div className='flex items-center gap-2 border-b border-border p-4 font-semibold'>
            <ArrowLeftRight aria-hidden='true' className='size-4 text-primary' />
            ERP sync queue and reconciliation
          </div>
          <div className='divide-y divide-border'>
            {syncEvents.map((event) => (
              <div key={event.event} className='grid gap-3 p-4 text-sm lg:grid-cols-[190px_170px_150px_1fr]'>
                <div className='font-medium'>{event.event}</div>
                <Badge variant='outline' className='w-fit'>
                  {event.system}
                </Badge>
                <div className='text-muted-foreground'>{event.status}</div>
                <div>
                  <div className='font-medium'>{event.owner}</div>
                  <div className='mt-1 text-muted-foreground'>{event.evidence}</div>
                </div>
              </div>
            ))}
          </div>
          <div className='border-t border-border bg-muted/15 p-4 text-sm text-muted-foreground'>
            Reconciliation should compare Medic.pub encounter, invoice, claim, payment, stock, and ERP references before
            closing a billing period.
          </div>
        </MedicPanel>

        <MedicPanel className='p-4'>
          <div className='flex items-center gap-2 font-semibold'>
            <RotateCcw aria-hidden='true' className='size-4 text-primary' />
            Integration guardrails
          </div>
          <div className='mt-4 space-y-3'>
            {guardrails.map((item) => (
              <div key={item} className='rounded-lg border border-border bg-muted/20 p-3 text-sm'>
                {item}
              </div>
            ))}
          </div>
          <div className='mt-4 grid gap-2'>
            <Button asChild variant='outline'>
              <Link href='/integrations'>
                <PlugZap className='size-4' />
                Open integrations
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link href='/purchasing'>
                <ShoppingCart className='size-4' />
                Open purchasing
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link href='/stock-pharmacy'>
                <PackageCheck className='size-4' />
                Open stock / pharmacy
              </Link>
            </Button>
          </div>
        </MedicPanel>
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='flex items-center gap-2 border-b border-border p-4 font-semibold'>
          <Building2 aria-hidden='true' className='size-4 text-primary' />
          Record ownership
        </div>
        <div className='divide-y divide-border'>
          {ownershipRows.map(([recordType, owner, note]) => (
            <div key={recordType} className='grid gap-2 p-4 text-sm md:grid-cols-[190px_210px_1fr]'>
              <span className='font-medium'>{recordType}</span>
              <Badge variant='outline' className='w-fit'>
                {owner}
              </Badge>
              <span className='text-muted-foreground'>{note}</span>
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
  detail
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}) => (
  <div className='rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='flex items-start justify-between gap-3'>
      <div>
        <div className='text-sm font-medium text-muted-foreground'>{label}</div>
        <div className='mt-2 text-xl font-semibold'>{value}</div>
        <div className='mt-1 text-sm text-muted-foreground'>{detail}</div>
      </div>
      <span className='inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted/35 text-primary'>
        <Icon aria-hidden='true' className='size-4' />
      </span>
    </div>
  </div>
);

const formatInvoiceMoney = (invoice: HospitalInvoice) =>
  new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: invoice.currency,
    maximumFractionDigits: 0
  }).format(invoice.amountCents / 100);
