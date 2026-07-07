'use client';

import { useDocuments } from '../document/use-documents';
import { ClaimQuickActions } from '../hospital-operations/quick-action-forms';
import { useInsuranceClaims } from '../hospital-operations/use-hospital-operations';
import { useCurrentMember } from '../member/use-current-member';
import { ProfileAvatar } from '../profile/profile-avatar';
import { useCurrentProfile } from '../profile/use-current-profile';
import { MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge, type BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  FileClock,
  FileText,
  RefreshCcw,
  Search,
  ShieldCheck,
  UserRoundCheck
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type ClaimLane = 'all' | 'eligibility' | 'preauth' | 'documents' | 'submitted' | 'exceptions' | 'reimbursement';
type ClaimStatus = 'Eligibility' | 'Pre-authorization' | 'Package missing' | 'Submitted' | 'Rejected' | 'Reimbursed';

type ClaimCase = {
  id: string;
  patient: string;
  invoice: string;
  payer: string;
  tpaActor: string;
  amount: string;
  status: ClaimStatus;
  lane: Exclude<ClaimLane, 'all'>;
  eligibility: string;
  preAuthorization: string;
  packageState: string;
  submissionStatus: string;
  rejectionReason: string;
  reimbursementStatus: string;
  nextAction: string;
  documents: string[];
};

const claimCases = (patientName: string, documentTitles: string[]): ClaimCase[] => [
  {
    id: 'claim-surgery-3842',
    patient: patientName,
    invoice: 'F-2026-3842',
    payer: 'CNAS / private complement',
    tpaActor: 'TPA desk',
    amount: '480K DA',
    status: 'Package missing',
    lane: 'documents',
    eligibility: 'Eligible',
    preAuthorization: 'Required before final submission',
    packageState: 'Procedure note and anesthesia report missing',
    submissionStatus: 'Not submitted',
    rejectionReason: '-',
    reimbursementStatus: 'Not started',
    nextAction: 'Attach required medical documents and lock the claim packet.',
    documents: documentTitles.slice(0, 3)
  },
  {
    id: 'claim-dialysis-2210',
    patient: patientName,
    invoice: 'F-2026-2210',
    payer: 'Employer health plan',
    tpaActor: 'Mutual / employer administrator',
    amount: '96K DA',
    status: 'Submitted',
    lane: 'submitted',
    eligibility: 'Eligible through employer plan',
    preAuthorization: 'Standing authorization active',
    packageState: 'Complete',
    submissionStatus: 'Submitted, awaiting payer response',
    rejectionReason: '-',
    reimbursementStatus: 'Pending response',
    nextAction: 'Monitor payer response and import reimbursement reference when received.',
    documents: documentTitles.slice(0, 2)
  },
  {
    id: 'claim-mri-9102',
    patient: patientName,
    invoice: 'F-2026-9102',
    payer: 'Private insurer',
    tpaActor: 'Insurance portal',
    amount: '62K DA',
    status: 'Rejected',
    lane: 'exceptions',
    eligibility: 'Eligible',
    preAuthorization: 'Missing reference',
    packageState: 'Imaging report attached',
    submissionStatus: 'Rejected by payer',
    rejectionReason: 'Prior authorization reference absent',
    reimbursementStatus: 'Resubmission required',
    nextAction: 'Add authorization reference and resubmit appeal packet.',
    documents: documentTitles.slice(0, 1)
  },
  {
    id: 'claim-consult-1044',
    patient: patientName,
    invoice: 'F-2026-1044',
    payer: 'Patient direct + insurer share',
    tpaActor: 'Billing office',
    amount: '18K DA',
    status: 'Reimbursed',
    lane: 'reimbursement',
    eligibility: 'Eligible',
    preAuthorization: 'Not required',
    packageState: 'Complete',
    submissionStatus: 'Accepted',
    rejectionReason: '-',
    reimbursementStatus: 'Reimbursed, patient balance updated',
    nextAction: 'Publish receipt and reimbursement reference to the patient bill.',
    documents: documentTitles.slice(0, 2)
  }
];

const claimStatusLabel = (status: string): ClaimStatus => {
  if (status === 'PRE_AUTHORIZATION') return 'Pre-authorization';
  if (status === 'PACKAGE_MISSING') return 'Package missing';
  if (status === 'SUBMITTED' || status === 'READY_TO_SUBMIT' || status === 'RESUBMITTED') return 'Submitted';
  if (status === 'REJECTED') return 'Rejected';
  if (status === 'REIMBURSED' || status === 'CLOSED') return 'Reimbursed';
  return 'Eligibility';
};

const claimLane = (status: string): Exclude<ClaimLane, 'all'> => {
  if (status === 'PRE_AUTHORIZATION') return 'preauth';
  if (status === 'PACKAGE_MISSING') return 'documents';
  if (status === 'SUBMITTED' || status === 'READY_TO_SUBMIT' || status === 'RESUBMITTED') return 'submitted';
  if (status === 'REJECTED') return 'exceptions';
  if (status === 'REIMBURSED' || status === 'CLOSED') return 'reimbursement';
  return 'eligibility';
};

const formatClaimAmount = (amountCents: number, currency: string) =>
  new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(amountCents / 100);

const mapInsuranceClaim = (
  claim: {
    id: string;
    claimNumber: string;
    payerName: string;
    tpaActor: string;
    requestedAmountCents: number;
    currency: string;
    status: string;
    eligibilityStatus: string;
    preAuthorizationRef: string | null;
    packageState: string;
    submissionStatus: string;
    rejectionReason: string;
    reimbursementStatus: string;
    nextAction: string;
  },
  patientName: string,
  documentTitles: string[]
): ClaimCase => ({
  id: claim.id,
  patient: patientName,
  invoice: claim.claimNumber,
  payer: claim.payerName,
  tpaActor: claim.tpaActor,
  amount: formatClaimAmount(claim.requestedAmountCents, claim.currency),
  status: claimStatusLabel(claim.status),
  lane: claimLane(claim.status),
  eligibility: claim.eligibilityStatus,
  preAuthorization: claim.preAuthorizationRef ?? 'Not required or not captured',
  packageState: claim.packageState,
  submissionStatus: claim.submissionStatus,
  rejectionReason: claim.rejectionReason || '-',
  reimbursementStatus: claim.reimbursementStatus,
  nextAction: claim.nextAction,
  documents: documentTitles.slice(0, 3)
});

const lanes: Array<{ value: ClaimLane; label: string; icon: LucideIcon }> = [
  { value: 'all', label: 'All claims', icon: ClipboardCheck },
  { value: 'eligibility', label: 'Eligibility', icon: ShieldCheck },
  { value: 'preauth', label: 'Pre-auth', icon: FileClock },
  { value: 'documents', label: 'Claim package', icon: FileText },
  { value: 'submitted', label: 'Submitted', icon: ArrowRight },
  { value: 'exceptions', label: 'Exceptions', icon: AlertTriangle },
  { value: 'reimbursement', label: 'Reimbursement', icon: CircleDollarSign }
];

const statusVariant = (status: ClaimStatus): BadgeProps['variant'] => {
  if (status === 'Reimbursed') return 'green';
  if (status === 'Rejected') return 'red';
  if (status === 'Package missing' || status === 'Pre-authorization') return 'yellow';
  if (status === 'Submitted') return 'blue';
  return 'outline';
};

export const InsuranceWorkflowPage = () => {
  const currentProfileQuery = useCurrentProfile();
  const currentMemberQuery = useCurrentMember();
  const documentsQuery = useDocuments();
  const insuranceClaimsQuery = useInsuranceClaims();
  const [lane, setLane] = useState<ClaimLane>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('claim-surgery-3842');

  const currentProfile = currentProfileQuery.data;
  const patientName = currentProfile ? `${currentProfile.firstName} ${currentProfile.lastName}`.trim() : 'Current patient';
  const documentTitles = (documentsQuery.data ?? []).map((document) => document.title).filter(Boolean);
  const claims = useMemo(() => {
    const fallbackDocuments = documentTitles.length ? documentTitles : ['Clinical note', 'Lab result', 'Invoice PDF'];
    const liveClaims = (insuranceClaimsQuery.data ?? []).map((claim) =>
      mapInsuranceClaim(claim, patientName || 'Current patient', fallbackDocuments)
    );

    return liveClaims.length ? liveClaims : claimCases(patientName || 'Current patient', fallbackDocuments);
  }, [documentTitles, insuranceClaimsQuery.data, patientName]);
  const filteredClaims = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return claims.filter((claim) => {
      const matchesLane = lane === 'all' || claim.lane === lane;
      const searchable = [
        claim.patient,
        claim.invoice,
        claim.payer,
        claim.tpaActor,
        claim.amount,
        claim.status,
        claim.nextAction,
        claim.rejectionReason
      ]
        .join(' ')
        .toLowerCase();

      return matchesLane && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [claims, lane, query]);

  const selectedClaim = filteredClaims.find((claim) => claim.id === selectedId) ?? filteredClaims[0] ?? claims[0];
  const canUseInsurance = Boolean(
    currentMemberQuery.data?.clinicRole &&
      ['ADMIN', 'FINANCE', 'RECEPTIONIST', 'DOCTOR', 'NURSE'].includes(currentMemberQuery.data.clinicRole)
  );

  const missingPackages = claims.filter((claim) => claim.status === 'Package missing');
  const rejected = claims.filter((claim) => claim.status === 'Rejected');
  const reimbursed = claims.filter((claim) => claim.status === 'Reimbursed');
  const selectedClaimRecord = (insuranceClaimsQuery.data ?? []).find((claim) => claim.id === selectedClaim?.id);

  if (currentProfileQuery.isFetching || currentMemberQuery.isFetching || documentsQuery.isFetching || insuranceClaimsQuery.isFetching) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!canUseInsurance) {
    return (
      <MedicPanel className='p-6'>
        <div className='max-w-2xl'>
          <div className='text-lg font-semibold'>Insurance workflow is reserved for clinic staff</div>
          <p className='mt-2 text-sm text-muted-foreground'>
            Patients can review their bills, receipts, and reimbursement state from the portal.
          </p>
          <Button asChild className='mt-4'>
            <Link href='/portal/bills'>Open patient bills</Link>
          </Button>
        </div>
      </MedicPanel>
    );
  }

  return (
    <div className='mx-auto flex w-full max-w-[1760px] flex-col gap-5 pb-10'>
      <section className='rounded-lg border border-border bg-card p-4 shadow-sm md:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
          <div>
            <div className='mb-2 flex flex-wrap items-center gap-2'>
              <H2>TPA and insurance reimbursement</H2>
              <Badge variant='outline'>Claims workflow</Badge>
            </div>
            <p className='max-w-3xl text-sm leading-6 text-muted-foreground'>
              Eligibility, pre-authorization, claim packet documents, submission state, rejection reason, resubmission,
              reimbursement reference, and patient balance handoff.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button asChild variant='outline' size='sm'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Billing workspace
              </Link>
            </Button>
            <Button asChild size='sm'>
              <Link href='/portal/bills'>
                <CircleDollarSign className='size-4' />
                Patient bills
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className='grid gap-3 md:grid-cols-4'>
        <Metric icon={ClipboardCheck} label='Active claims' value={claims.length} detail='Open reimbursement cases' />
        <Metric
          icon={FileText}
          label='Missing packages'
          value={missingPackages.length}
          detail='Documents required'
          variant={missingPackages.length ? 'yellow' : 'green'}
        />
        <Metric
          icon={AlertTriangle}
          label='Rejected'
          value={rejected.length}
          detail='Resubmission needed'
          variant={rejected.length ? 'red' : 'green'}
        />
        <Metric icon={CircleDollarSign} label='Reimbursed' value={reimbursed.length} detail='Closed-loop claims' variant='green' />
      </div>

      <ClaimQuickActions selectedClaim={selectedClaimRecord} />

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[720px] xl:grid-cols-[260px_minmax(0,1fr)_430px]'>
          <aside className='border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='px-2 text-xs font-semibold uppercase text-muted-foreground'>Claim lanes</div>
            <div className='mt-3 space-y-1'>
              {lanes.map((option) => {
                const Icon = option.icon;
                const active = lane === option.value;
                const count =
                  option.value === 'all' ? claims.length : claims.filter((claim) => claim.lane === option.value).length;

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
              <label htmlFor='claim-search' className='px-2 text-xs font-semibold uppercase text-muted-foreground'>
                Search
              </label>
              <div className='relative mt-2'>
                <Search
                  aria-hidden='true'
                  className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
                />
                <Input
                  id='claim-search'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedId('');
                  }}
                  placeholder='Invoice, payer, reason'
                  className='pl-9'
                />
              </div>
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-3 text-sm'>
              <div className='flex items-center gap-2 font-medium'>
                <ShieldCheck aria-hidden='true' className='size-4 text-primary' />
                Claim dependency
              </div>
              <p className='mt-2 text-muted-foreground'>
                Claims should reference the patient, encounter, invoice, documents, payer response, and reimbursement ID.
              </p>
            </div>
          </aside>

          <section className='min-w-0 border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <div className='text-base font-semibold'>Claim worklist</div>
                <div className='mt-1 text-sm text-muted-foreground'>{filteredClaims.length} visible claim cases.</div>
              </div>
              <MedicStatusBadge icon={RefreshCcw}>{rejected.length} resubmission</MedicStatusBadge>
            </div>

            {filteredClaims.map((claim) => (
              <MedicWorklistRow
                key={claim.id}
                selected={selectedClaim?.id === claim.id}
                onClick={() => setSelectedId(claim.id)}
                className='p-4'
              >
                <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='font-semibold'>{claim.invoice}</span>
                      <Badge variant={statusVariant(claim.status)}>{claim.status}</Badge>
                    </div>
                    <p className='mt-1 text-sm text-muted-foreground'>
                      {claim.payer} · {claim.tpaActor} · {claim.amount}
                    </p>
                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>{claim.nextAction}</p>
                  </div>
                  <div className='flex flex-wrap gap-2 md:justify-end'>
                    <Badge variant={claim.packageState === 'Complete' ? 'green' : 'yellow'}>{claim.packageState}</Badge>
                    <Badge variant='outline'>{claim.reimbursementStatus}</Badge>
                  </div>
                </div>
              </MedicWorklistRow>
            ))}
          </section>

          <aside className='bg-card'>
            {selectedClaim ? (
              <ClaimDetail claim={selectedClaim} patientName={patientName} patient={currentProfile ?? null} />
            ) : (
              <div className='p-5 text-sm text-muted-foreground'>Select a claim to review reimbursement state.</div>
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

const ClaimDetail = ({
  claim,
  patient,
  patientName
}: {
  claim: ClaimCase;
  patient: Awaited<ReturnType<typeof useCurrentProfile>>['data'] | null;
  patientName: string;
}) => {
  const steps = [
    { label: 'Coverage eligibility', value: claim.eligibility, done: claim.eligibility.includes('Eligible') },
    { label: 'Pre-authorization', value: claim.preAuthorization, done: !claim.preAuthorization.includes('Missing') },
    { label: 'Claim package', value: claim.packageState, done: claim.packageState === 'Complete' },
    { label: 'Submission status', value: claim.submissionStatus, done: claim.status === 'Submitted' || claim.status === 'Reimbursed' },
    { label: 'Rejection reason', value: claim.rejectionReason, done: claim.rejectionReason === '-' },
    { label: 'Reimbursement status', value: claim.reimbursementStatus, done: claim.status === 'Reimbursed' }
  ];

  return (
    <div className='flex h-full flex-col'>
      <div className='border-b border-border p-5'>
        <div className='flex items-start gap-3'>
          {patient ? <ProfileAvatar profile={patient} size='lg' /> : <UserRoundCheck className='mt-1 size-9 text-primary' />}
          <div className='min-w-0'>
            <div className='text-lg font-semibold'>{patientName}</div>
            <p className='mt-1 text-sm text-muted-foreground'>
              {claim.invoice} · {claim.amount}
            </p>
          </div>
        </div>
        <div className='mt-4 flex flex-wrap gap-2'>
          <Badge variant={statusVariant(claim.status)}>{claim.status}</Badge>
          <Badge variant='outline'>{claim.payer}</Badge>
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto p-5'>
        <section>
          <div className='text-sm font-semibold'>Claim control points</div>
          <div className='mt-3 space-y-2'>
            {steps.map((step) => (
              <div key={step.label} className='flex gap-3 rounded-lg border border-border bg-background p-3 text-sm'>
                {step.done ? (
                  <CheckCircle2 aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-primary' />
                ) : (
                  <AlertTriangle aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-amber-600' />
                )}
                <div className='min-w-0'>
                  <div className='font-medium'>{step.label}</div>
                  <div className='mt-1 text-muted-foreground'>{step.value}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className='mt-5'>
          <div className='text-sm font-semibold'>Attached claim documents</div>
          <div className='mt-3 space-y-2'>
            {claim.documents.length > 0 ? (
              claim.documents.map((document) => (
                <div key={document} className='flex items-center gap-2 rounded-lg border border-border bg-muted/15 p-3 text-sm'>
                  <FileText aria-hidden='true' className='size-4 text-primary' />
                  <span className='min-w-0 truncate'>{document}</span>
                </div>
              ))
            ) : (
              <div className='rounded-lg border border-border bg-muted/15 p-3 text-sm text-muted-foreground'>
                No documents attached.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className='border-t border-border bg-muted/15 p-5'>
        <div className='grid gap-2'>
          <Button asChild>
            <Link href='/documents'>
              <FileText className='size-4' />
              Open documents
            </Link>
          </Button>
          <div className='grid grid-cols-2 gap-2'>
            <Button asChild variant='outline'>
              <Link href='/billing-odoo'>
                <CreditCard className='size-4' />
                Invoice
              </Link>
            </Button>
            <Button asChild variant='outline'>
              <Link href='/portal/bills'>
                <CircleDollarSign className='size-4' />
                Portal bill
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
