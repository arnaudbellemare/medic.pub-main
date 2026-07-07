'use client';

import { MedicPanel, MedicStatusBadge } from '@/components/medic-design-system';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { H2 } from '@repo/ui/components/typography';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileCheck2,
  PackageCheck,
  PlugZap,
  ShieldCheck,
  ShoppingCart,
  UsersRound
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

type RoadmapMode = 'full' | 'compact';
type PriorityTone = 'active' | 'next' | 'later';

type Priority = {
  id: string;
  number: number;
  title: string;
  href: string;
  icon: LucideIcon;
  tone: PriorityTone;
  deliverable: string;
  why: string;
  scope: string[];
};

type Phase = {
  id: string;
  title: string;
  focus: string;
  href: string;
  exit: string;
  scope: string[];
};

const priorities: Priority[] = [
  {
    id: 'identity',
    number: 1,
    title: 'Patient identity and admissions',
    href: '/admissions',
    icon: UsersRound,
    tone: 'active',
    deliverable: 'Trusted patient and encounter registry',
    why: 'Billing, claims, ERP sync, stock deduction, and audit all depend on the same patient identity and visit number.',
    scope: ['Patient master data', 'Hospital / national / insurance IDs', 'ADT events', 'Encounter and visit numbers']
  },
  {
    id: 'billing',
    number: 2,
    title: 'Billing and invoice lifecycle',
    href: '/billing-odoo',
    icon: CreditCard,
    tone: 'active',
    deliverable: 'Auditable billing workspace',
    why: 'The hospital needs a visible invoice state before payment, portal publication, or ERP automation.',
    scope: ['Service catalog', 'Tariff table', 'Medical act coding', 'Draft, validation, cancellation, payment']
  },
  {
    id: 'insurance',
    number: 3,
    title: 'TPA / insurance workflow',
    href: '/insurance',
    icon: ShieldCheck,
    tone: 'next',
    deliverable: 'Claim and reimbursement board',
    why: 'Claims need patient identity, encounter, invoice, and medical documents before submission can be reliable.',
    scope: ['Eligibility', 'Pre-authorization', 'Claim package', 'Denial, resubmission, reimbursement']
  },
  {
    id: 'erp',
    number: 4,
    title: 'Accounting / ERP sync',
    href: '/integrations',
    icon: PlugZap,
    tone: 'next',
    deliverable: 'Controlled Odoo / SAP / local ERP handoff',
    why: 'ERP integration must show sync ownership, failure reason, retry state, and reconciliation.',
    scope: ['Odoo first where used', 'SAP only where present', 'Sync logs', 'Retry queue and reconciliation']
  },
  {
    id: 'supply',
    number: 5,
    title: 'Stock, pharmacy, purchasing',
    href: '/stock-pharmacy',
    icon: PackageCheck,
    tone: 'later',
    deliverable: 'Supply chain tied to clinical events',
    why: 'Stock and purchasing become more accurate once they are connected to encounters, billing, and ERP accounting.',
    scope: ['Clinical stock deduction', 'Pharmacy dispensing', 'Purchase requests', 'Odoo purchase handoff']
  }
];

const phases: Phase[] = [
  {
    id: 'phase-0',
    title: 'Phase 0 - Due diligence',
    focus: 'Confirm the real hospital environment before promising automation.',
    href: '/facility-setup',
    exit: 'Approved workflow map, integration map, hosting decision, and go-live scope.',
    scope: ['Bed count', 'Departments', 'Current HIS/ERP', 'Billing process', 'TPA actors', 'Hosting constraints']
  },
  {
    id: 'phase-1',
    title: 'Phase 1 - Clinical foundation',
    focus: 'Make Medic.pub usable for day-to-day clinical work.',
    href: '/clinical-inbox',
    exit: 'Staff can find patients, manage documents, coordinate work, and trace sensitive activity.',
    scope: ['Patient profiles', 'Documents', 'Appointments', 'Clinical inbox', 'Roles', 'Audit trail']
  },
  {
    id: 'phase-2',
    title: 'Phase 2 - Billing visibility',
    focus: 'Make invoices understandable before ERP automation.',
    href: '/billing-odoo',
    exit: 'Billing users can see invoice state, portal bills, ERP references, and reconciliation gaps.',
    scope: ['Patient bills', 'Invoice state', 'Manual Odoo export/import', 'Billing reconciliation']
  },
  {
    id: 'phase-3',
    title: 'Phase 3 - Odoo / ERP integration',
    focus: 'Automate controlled handoff to finance or ERP.',
    href: '/integrations',
    exit: 'Odoo, SAP, or local ERP sync works with retries, ownership rules, and reconciliation reports.',
    scope: ['Patient/admission push', 'Invoice status import', 'Payment reference import', 'Failure handling']
  },
  {
    id: 'phase-4',
    title: 'Phase 4 - TPA / insurance',
    focus: 'Add claims after billing and documents are stable.',
    href: '/insurance',
    exit: 'Claims can be prepared, submitted, tracked, rejected, corrected, resubmitted, and reimbursed.',
    scope: ['Eligibility', 'Pre-authorization', 'Claim package', 'Rejection/resubmission', 'Reimbursement']
  },
  {
    id: 'phase-5',
    title: 'Phase 5 - Full operations',
    focus: 'Expand into hospital operations and multi-department workflows.',
    href: '/operations',
    exit: 'Operations connect to care delivery, purchasing/accounting, facilities, and department workflows.',
    scope: ['Stock/pharmacy', 'Purchasing', 'HR/payroll', 'Multi-facility', 'Blood bank', 'PACS/radiology']
  }
];

const ownershipRows = [
  ['Patient identity', 'Medic.pub', 'Odoo/SAP receives only the billing identity snapshot.'],
  ['Admissions / encounters', 'Medic.pub first', 'ERP receives admission or billing events after validation.'],
  ['Clinical records', 'Medic.pub', 'Clinical evidence stays in the patient record and documents workflow.'],
  ['Invoices', 'Odoo / ERP final ledger', 'Medic.pub shows invoice state, patient bill, and reconciliation.'],
  ['Claims / TPA packets', 'Medic.pub + payer', 'Claim package links invoice, documents, payer response, and reimbursement.'],
  ['Purchases and payroll', 'Odoo / ERP', 'Medic.pub can request or reflect operational state where needed.']
];

const readinessSignals = [
  { label: 'Identity foundation', value: 'Phase 1', icon: UsersRound },
  { label: 'Billing visibility', value: 'Phase 2', icon: CreditCard },
  { label: 'ERP handoff', value: 'Phase 3', icon: PlugZap },
  { label: 'TPA claims', value: 'Phase 4', icon: ShieldCheck }
];

const toneClass = (tone: PriorityTone) => {
  if (tone === 'active') return 'border-primary/35 bg-primary/5';
  if (tone === 'next') return 'border-amber-200 bg-amber-50/65';
  return 'border-border bg-card';
};

const toneBadge = (tone: PriorityTone) => {
  if (tone === 'active') return <Badge variant='green'>Active foundation</Badge>;
  if (tone === 'next') return <Badge variant='yellow'>Next integration</Badge>;
  return <Badge variant='outline'>Later expansion</Badge>;
};

export const HospitalImplementationRoadmap = ({ mode = 'full' }: { mode?: RoadmapMode }) => {
  const compact = mode === 'compact';

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {!compact && (
        <div className='flex flex-col gap-4 md:flex-row md:items-start md:justify-between'>
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <H2>Hospital implementation roadmap</H2>
              <Badge variant='outline'>Algeria deployment</Badge>
            </div>
            <p className='mt-2 max-w-3xl text-sm leading-6 text-muted-foreground'>
              A practical rollout path for Algerian hospital deployment: patient identity first, then billing visibility,
              then Odoo/ERP and TPA integrations, then full hospital operations.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='outline' size='sm'>
              <Link href='/facility-setup'>
                <Building2 className='size-4' />
                Discovery setup
              </Link>
            </Button>
            <Button asChild size='sm'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Billing workspace
              </Link>
            </Button>
          </div>
        </div>
      )}

      <div className='grid gap-3 md:grid-cols-4'>
        {readinessSignals.map((signal) => {
          const Icon = signal.icon;

          return (
            <div key={signal.label} className='rounded-lg border border-border bg-card p-4 shadow-sm'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='text-sm font-medium text-muted-foreground'>{signal.label}</div>
                  <div className='mt-2 text-xl font-semibold'>{signal.value}</div>
                </div>
                <span className='inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted/35 text-primary'>
                  <Icon aria-hidden='true' className='size-4' />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='flex flex-col gap-2 border-b border-border p-4 md:flex-row md:items-center md:justify-between'>
          <div>
            <div className='font-semibold'>Five implementation priorities</div>
            <p className='mt-1 text-sm text-muted-foreground'>
              Each priority links to the Medic.pub workspace that should own the operational workflow.
            </p>
          </div>
          <MedicStatusBadge icon={CheckCircle2}>{priorities.length} priorities</MedicStatusBadge>
        </div>
        <div className='grid gap-3 p-4 lg:grid-cols-5'>
          {priorities.map((priority) => {
            const Icon = priority.icon;

            return (
              <Link
                key={priority.id}
                href={priority.href}
                className={`group flex min-h-[260px] flex-col rounded-lg border p-4 transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${toneClass(
                  priority.tone
                )}`}
              >
                <div className='flex items-start justify-between gap-3'>
                  <span className='inline-flex size-9 items-center justify-center rounded-lg bg-background text-primary ring-1 ring-border'>
                    <Icon aria-hidden='true' className='size-4' />
                  </span>
                  <span className='text-xs font-semibold tabular-nums text-muted-foreground'>
                    P{priority.number}
                  </span>
                </div>
                <div className='mt-4 text-sm font-semibold leading-5'>{priority.title}</div>
                <p className='mt-2 line-clamp-3 text-xs leading-5 text-muted-foreground'>{priority.deliverable}</p>
                <div className='mt-3'>{toneBadge(priority.tone)}</div>
                <ul className='mt-4 space-y-2 text-xs text-muted-foreground'>
                  {priority.scope.map((item) => (
                    <li key={item} className='flex gap-2'>
                      <CheckCircle2 aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-primary' />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className='mt-auto flex items-center gap-1 pt-4 text-xs font-medium text-primary'>
                  Open workspace
                  <ArrowRight aria-hidden='true' className='size-3.5 transition-transform group-hover:translate-x-0.5' />
                </div>
              </Link>
            );
          })}
        </div>
      </MedicPanel>

      {!compact && (
        <>
          <MedicPanel className='overflow-hidden'>
            <div className='border-b border-border p-4'>
              <div className='font-semibold'>Recommended implementation phases</div>
              <p className='mt-1 text-sm text-muted-foreground'>
                The rollout avoids over-automation: prove adoption, make billing visible, then integrate.
              </p>
            </div>
            <div className='divide-y divide-border'>
              {phases.map((phase, index) => (
                <Link
                  href={phase.href}
                  key={phase.id}
                  className='grid gap-4 p-4 transition-colors hover:bg-muted/35 md:grid-cols-[150px_minmax(0,1fr)_minmax(260px,0.8fr)]'
                >
                  <div className='flex items-center gap-3'>
                    <span className='inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted/35 text-sm font-semibold tabular-nums'>
                      {index}
                    </span>
                    <Badge variant={index <= 2 ? 'green' : index <= 4 ? 'yellow' : 'outline'}>
                      {index <= 2 ? 'Build first' : index <= 4 ? 'Integrate next' : 'Expand later'}
                    </Badge>
                  </div>
                  <div className='min-w-0'>
                    <div className='font-semibold'>{phase.title}</div>
                    <p className='mt-1 text-sm leading-6 text-muted-foreground'>{phase.focus}</p>
                    <div className='mt-3 flex flex-wrap gap-2'>
                      {phase.scope.map((item) => (
                        <Badge key={item} variant='outline'>
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className='rounded-lg border border-border bg-background p-3 text-sm text-muted-foreground'>
                    <div className='mb-1 flex items-center gap-2 text-xs font-semibold uppercase text-foreground'>
                      <FileCheck2 aria-hidden='true' className='size-3.5 text-primary' />
                      Exit criteria
                    </div>
                    {phase.exit}
                  </div>
                </Link>
              ))}
            </div>
          </MedicPanel>

          <div className='grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]'>
            <MedicPanel className='overflow-hidden'>
              <div className='border-b border-border p-4 font-semibold'>Data ownership map</div>
              <div className='divide-y divide-border'>
                {ownershipRows.map(([recordType, owner, note]) => (
                  <div key={recordType} className='grid gap-2 p-4 text-sm md:grid-cols-[170px_180px_1fr]'>
                    <span className='font-medium'>{recordType}</span>
                    <Badge variant='outline' className='w-fit'>
                      {owner}
                    </Badge>
                    <span className='text-muted-foreground'>{note}</span>
                  </div>
                ))}
              </div>
            </MedicPanel>

            <MedicPanel className='p-4'>
              <div className='flex items-center gap-2 font-semibold'>
                <ClipboardList aria-hidden='true' className='size-4 text-primary' />
                Discovery blockers to close
              </div>
              <div className='mt-4 space-y-3 text-sm'>
                {[
                  'Current system: Odoo, SAP, local HIS, paper, Excel, or hybrid.',
                  'Whether Odoo is ERP only or also billing / HIS workflow.',
                  'TPA, insurer, mutual, employer, and public payer actors.',
                  'Required hosting jurisdiction for patient data.',
                  'French, Arabic, English, bilingual, trilingual, and RTL requirements.'
                ].map((item) => (
                  <div key={item} className='rounded-lg border border-border bg-muted/20 p-3'>
                    {item}
                  </div>
                ))}
              </div>
              <Button asChild className='mt-4 w-full' variant='outline'>
                <Link href='/facility-setup'>
                  Open facility setup
                  <ArrowRight className='size-4' />
                </Link>
              </Button>
            </MedicPanel>
          </div>
        </>
      )}

      {compact && (
        <div className='flex flex-wrap gap-2'>
          <Button asChild variant='outline' size='sm'>
            <Link href='/implementation-roadmap'>
              Full roadmap
              <ArrowRight className='size-4' />
            </Link>
          </Button>
          <Button asChild variant='outline' size='sm'>
            <Link href='/integrations'>
              ERP sync
              <PlugZap className='size-4' />
            </Link>
          </Button>
          <Button asChild variant='outline' size='sm'>
            <Link href='/purchasing'>
              Purchasing
              <ShoppingCart className='size-4' />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
};

