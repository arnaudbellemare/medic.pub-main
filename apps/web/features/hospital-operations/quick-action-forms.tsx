'use client';

import {
  useCreateErpSyncEvent,
  useCreateHospitalAdmission,
  useCreateHospitalInvoice,
  useCreateInsuranceClaim,
  useCreatePurchaseRequest,
  useUpdateErpSyncEvent,
  useUpdateHospitalAdmission,
  useUpdateHospitalInvoice,
  useUpdateInsuranceClaim,
  useUpdatePurchaseRequest
} from './use-hospital-operations';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select';
import { Textarea } from '@repo/ui/components/textarea';
import type {
  ErpSyncEvent,
  HospitalAdmission,
  HospitalInvoice,
  InsuranceClaim,
  PurchaseRequest
} from '@repo/database/schema';
import {
  ArrowRight,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  PackageCheck,
  PlugZap,
  Save,
  ShieldCheck,
  UserRoundCheck
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';

const admissionStatuses: HospitalAdmission['status'][] = [
  'PRE_ADMISSION',
  'ADMITTED',
  'TRANSFER_PENDING',
  'DISCHARGE_REVIEW',
  'DISCHARGED',
  'CANCELLED'
];

const identityStatuses: HospitalAdmission['identityStatus'][] = ['VERIFIED', 'NEEDS_ID_CHECK', 'MISSING_INSURANCE'];

const invoiceStatuses: HospitalInvoice['status'][] = [
  'DRAFT',
  'VALIDATED',
  'PAYMENT_PENDING',
  'PARTIALLY_PAID',
  'PAID',
  'ERP_SYNCED',
  'CANCELLED'
];

const claimStatuses: InsuranceClaim['status'][] = [
  'ELIGIBILITY',
  'PRE_AUTHORIZATION',
  'PACKAGE_MISSING',
  'READY_TO_SUBMIT',
  'SUBMITTED',
  'REJECTED',
  'RESUBMITTED',
  'REIMBURSED',
  'CLOSED'
];

const erpSystems: ErpSyncEvent['system'][] = ['ODOO', 'SAP', 'LOCAL_HIS', 'DHIS2', 'PACS', 'LAB', 'OTHER'];
const syncDirections: ErpSyncEvent['direction'][] = ['PUSH', 'PULL', 'MANUAL_EXPORT', 'MANUAL_IMPORT'];
const syncKinds: ErpSyncEvent['kind'][] = [
  'PATIENT_ADMISSION_PUSH',
  'INVOICE_STATUS_IMPORT',
  'PAYMENT_REFERENCE_IMPORT',
  'PURCHASE_ORDER_HANDOFF',
  'STOCK_RECONCILIATION',
  'CLAIM_STATUS_IMPORT',
  'PACS_METADATA_PUSH',
  'OTHER'
];
const syncStatuses: ErpSyncEvent['status'][] = ['PENDING', 'SUCCESS', 'FAILED', 'RETRYING', 'SKIPPED', 'RECONCILED'];

const purchaseStatuses: PurchaseRequest['status'][] = [
  'DRAFT',
  'REQUESTED',
  'APPROVED',
  'SENT_TO_ODOO',
  'RECEIVING',
  'RECEIVED',
  'RECONCILED',
  'CANCELLED',
  'BLOCKED'
];

const compactLabel = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const generateSuffix = () => String(Date.now()).slice(-6);

const moneyToCents = (value: string) => Math.round((Number(value) || 0) * 100);

const Field = ({
  id,
  label,
  children
}: {
  id: string;
  label: string;
  children: ReactNode;
}) => (
  <div className='space-y-1.5'>
    <Label htmlFor={id} className='text-xs text-muted-foreground'>
      {label}
    </Label>
    {children}
  </div>
);

const TextField = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) => (
  <Field id={id} label={label}>
    <Input
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      type={type}
      required={required}
    />
  </Field>
);

const SelectField = <T extends string>({
  id,
  label,
  value,
  onChange,
  options
}: {
  id: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: T[];
}) => (
  <Field id={id} label={label}>
    <Select value={value} onValueChange={(nextValue) => onChange(nextValue as T)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {compactLabel(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </Field>
);

const FormPanel = ({
  title,
  description,
  icon: Icon,
  children
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();

  return (
    <section className='rounded-lg border border-border bg-muted/10'>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={panelId}
        className='flex w-full items-start justify-between gap-3 rounded-lg p-4 text-left transition-colors hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
        onClick={() => setOpen((current) => !current)}
      >
        <span className='flex min-w-0 items-start gap-3'>
          <span className='inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary'>
            <Icon aria-hidden='true' className='size-4' />
          </span>
          <span className='min-w-0'>
            <span id={titleId} className='block text-sm font-semibold'>
              {title}
            </span>
            <span className='mt-1 block text-sm leading-5 text-muted-foreground'>{description}</span>
          </span>
        </span>
        <ChevronDown
          aria-hidden='true'
          className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div id={panelId} aria-labelledby={titleId} className='border-t border-border p-4'>
          {children}
        </div>
      ) : null}
    </section>
  );
};

export const AdmissionQuickActions = ({
  selectedAdmissionId,
  selectedStatus,
  selectedIdentityStatus,
  selectedNextAction
}: {
  selectedAdmissionId?: string;
  selectedStatus?: HospitalAdmission['status'];
  selectedIdentityStatus?: HospitalAdmission['identityStatus'];
  selectedNextAction?: string;
}) => {
  const createAdmission = useCreateHospitalAdmission();
  const updateAdmission = useUpdateHospitalAdmission();
  const [hospitalId, setHospitalId] = useState(`MPH-${generateSuffix()}`);
  const [encounterNumber, setEncounterNumber] = useState(`ENC-2026-${generateSuffix()}`);
  const [visitNumber, setVisitNumber] = useState(`VIS-${generateSuffix()}`);
  const [nationalId, setNationalId] = useState('');
  const [insuranceId, setInsuranceId] = useState('');
  const [unit, setUnit] = useState('Admissions');
  const [bed, setBed] = useState('');
  const [status, setStatus] = useState<HospitalAdmission['status']>('ADMITTED');
  const [identityStatus, setIdentityStatus] = useState<HospitalAdmission['identityStatus']>('VERIFIED');
  const [nextAction, setNextAction] = useState('Complete nursing handoff and billing readiness check.');
  const [editStatus, setEditStatus] = useState<HospitalAdmission['status']>(selectedStatus ?? 'ADMITTED');
  const [editIdentityStatus, setEditIdentityStatus] = useState<HospitalAdmission['identityStatus']>(
    selectedIdentityStatus ?? 'VERIFIED'
  );
  const [editNextAction, setEditNextAction] = useState(selectedNextAction ?? '');

  useEffect(() => {
    setEditStatus(selectedStatus ?? 'ADMITTED');
    setEditIdentityStatus(selectedIdentityStatus ?? 'VERIFIED');
    setEditNextAction(selectedNextAction ?? '');
  }, [selectedIdentityStatus, selectedNextAction, selectedStatus]);

  const resetIdentifiers = () => {
    setHospitalId(`MPH-${generateSuffix()}`);
    setEncounterNumber(`ENC-2026-${generateSuffix()}`);
    setVisitNumber(`VIS-${generateSuffix()}`);
  };

  return (
    <div className='space-y-3'>
      <FormPanel
        icon={UserRoundCheck}
        title='Create ADT encounter'
        description='Creates a patient-flow record for the active patient context.'
      >
        <form
          className='grid gap-3'
          aria-busy={createAdmission.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            createAdmission.mutate(
              {
                hospitalId,
                nationalId: nationalId || null,
                insuranceId: insuranceId || null,
                encounterNumber,
                visitNumber,
                status,
                identityStatus,
                unit,
                bed: bed || null,
                source: 'Staff quick action',
                admittedAt: new Date().toISOString(),
                dischargedAt: null,
                nextAction,
                notes: ''
              },
              {
                onSuccess: resetIdentifiers
              }
            );
          }}
        >
          <div className='grid gap-3 sm:grid-cols-2'>
            <TextField id='adt-hospital-id' label='Hospital ID' value={hospitalId} onChange={setHospitalId} required />
            <TextField id='adt-encounter' label='Encounter no.' value={encounterNumber} onChange={setEncounterNumber} required />
            <TextField id='adt-visit' label='Visit no.' value={visitNumber} onChange={setVisitNumber} required />
            <TextField id='adt-insurance' label='Insurance ID' value={insuranceId} onChange={setInsuranceId} />
            <TextField id='adt-national' label='National ID' value={nationalId} onChange={setNationalId} />
            <TextField id='adt-bed' label='Bed' value={bed} onChange={setBed} placeholder='2E-204' />
            <TextField id='adt-unit' label='Unit' value={unit} onChange={setUnit} required />
            <SelectField id='adt-status' label='Status' value={status} onChange={setStatus} options={admissionStatuses} />
            <SelectField
              id='adt-identity'
              label='Identity'
              value={identityStatus}
              onChange={setIdentityStatus}
              options={identityStatuses}
            />
          </div>
          <Field id='adt-next-action' label='Next action'>
            <Textarea id='adt-next-action' value={nextAction} onChange={(event) => setNextAction(event.target.value)} />
          </Field>
          <Button type='submit' disabled={createAdmission.isPending}>
            <ClipboardCheck className='size-4' />
            {createAdmission.isPending ? 'Creating...' : 'Create encounter'}
          </Button>
          {createAdmission.isPending ? (
            <div role='status' className='text-sm text-muted-foreground'>
              Creating admission record...
            </div>
          ) : null}
        </form>
      </FormPanel>

      {selectedAdmissionId ? (
        <FormPanel icon={Save} title='Update selected encounter' description='Changes the selected live admission record.'>
          <form
            className='grid gap-3'
            aria-busy={updateAdmission.isPending}
            onSubmit={(event) => {
              event.preventDefault();
              updateAdmission.mutate({
                id: selectedAdmissionId,
                status: editStatus,
                identityStatus: editIdentityStatus,
                nextAction: editNextAction
              });
            }}
          >
            <div className='grid gap-3 sm:grid-cols-2'>
              <SelectField id='adt-edit-status' label='Status' value={editStatus} onChange={setEditStatus} options={admissionStatuses} />
              <SelectField
                id='adt-edit-identity'
                label='Identity'
                value={editIdentityStatus}
                onChange={setEditIdentityStatus}
                options={identityStatuses}
              />
            </div>
            <Field id='adt-edit-next-action' label='Next action'>
              <Textarea
                id='adt-edit-next-action'
                value={editNextAction}
                onChange={(event) => setEditNextAction(event.target.value)}
              />
            </Field>
            <Button type='submit' variant='outline' disabled={updateAdmission.isPending}>
              <Save className='size-4' />
              {updateAdmission.isPending ? 'Updating...' : 'Update encounter'}
            </Button>
            {updateAdmission.isPending ? (
              <div role='status' className='text-sm text-muted-foreground'>
                Updating selected encounter...
              </div>
            ) : null}
          </form>
        </FormPanel>
      ) : null}
    </div>
  );
};

export const InvoiceQuickActions = ({ selectedInvoice }: { selectedInvoice?: HospitalInvoice }) => {
  const createInvoice = useCreateHospitalInvoice();
  const updateInvoice = useUpdateHospitalInvoice();
  const [invoiceNumber, setInvoiceNumber] = useState(`F-2026-${generateSuffix()}`);
  const [description, setDescription] = useState('Consultation and hospital services');
  const [medicalActCode, setMedicalActCode] = useState('');
  const [amount, setAmount] = useState('18000');
  const [patientShare, setPatientShare] = useState('4500');
  const [payerShare, setPayerShare] = useState('13500');
  const [status, setStatus] = useState<HospitalInvoice['status']>('DRAFT');
  const [visibleInPortal, setVisibleInPortal] = useState(true);
  const [editStatus, setEditStatus] = useState<HospitalInvoice['status']>(selectedInvoice?.status ?? 'DRAFT');

  useEffect(() => {
    setEditStatus(selectedInvoice?.status ?? 'DRAFT');
  }, [selectedInvoice?.status]);

  return (
    <FormPanel icon={CreditCard} title='Invoice actions' description='Create a bill and update invoice lifecycle status.'>
      <form
        className='grid gap-3'
        aria-busy={createInvoice.isPending}
        onSubmit={(event) => {
          event.preventDefault();
          createInvoice.mutate(
            {
              admissionId: null,
              invoiceNumber,
              serviceCatalogVersion: 'quick-action',
              medicalActCode: medicalActCode || null,
              description,
              amountCents: moneyToCents(amount),
              patientShareCents: moneyToCents(patientShare),
              payerShareCents: moneyToCents(payerShare),
              currency: 'DZD',
              status,
              odooInvoiceRef: null,
              erpInvoiceRef: null,
              visibleInPortal,
              issuedAt: new Date().toISOString(),
              validatedAt: null,
              cancelledAt: null,
              paidAt: null,
              notes: ''
            },
            {
              onSuccess: () => setInvoiceNumber(`F-2026-${generateSuffix()}`)
            }
          );
        }}
      >
        <div className='grid gap-3 sm:grid-cols-2'>
          <TextField id='inv-number' label='Invoice no.' value={invoiceNumber} onChange={setInvoiceNumber} required />
          <SelectField id='inv-status' label='Status' value={status} onChange={setStatus} options={invoiceStatuses} />
          <TextField id='inv-act' label='Act code' value={medicalActCode} onChange={setMedicalActCode} placeholder='ACT-CONSULT' />
          <TextField id='inv-amount' label='Amount DZD' value={amount} onChange={setAmount} type='number' required />
          <TextField id='inv-patient' label='Patient share' value={patientShare} onChange={setPatientShare} type='number' />
          <TextField id='inv-payer' label='Payer share' value={payerShare} onChange={setPayerShare} type='number' />
        </div>
        <Field id='inv-description' label='Description'>
          <Textarea id='inv-description' value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            checked={visibleInPortal}
            onChange={(event) => setVisibleInPortal(event.target.checked)}
            className='size-4 rounded border-border'
          />
          Visible in patient portal
        </label>
        <Button type='submit' disabled={createInvoice.isPending}>
          <CreditCard className='size-4' />
          {createInvoice.isPending ? 'Creating...' : 'Create invoice'}
        </Button>
        {createInvoice.isPending ? (
          <div role='status' className='text-sm text-muted-foreground'>
            Creating invoice...
          </div>
        ) : null}
      </form>

      {selectedInvoice ? (
        <form
          className='mt-4 grid gap-3 border-t border-border pt-4'
          aria-busy={updateInvoice.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            updateInvoice.mutate({
              id: selectedInvoice.id,
              status: editStatus,
              validatedAt: editStatus === 'VALIDATED' ? new Date().toISOString() : selectedInvoice.validatedAt,
              paidAt: editStatus === 'PAID' ? new Date().toISOString() : selectedInvoice.paidAt
            });
          }}
        >
          <SelectField id='inv-edit-status' label='Update selected invoice' value={editStatus} onChange={setEditStatus} options={invoiceStatuses} />
          <Button type='submit' variant='outline' disabled={updateInvoice.isPending}>
            <Save className='size-4' />
            {updateInvoice.isPending ? 'Updating...' : 'Update invoice'}
          </Button>
          {updateInvoice.isPending ? (
            <div role='status' className='text-sm text-muted-foreground'>
              Updating selected invoice...
            </div>
          ) : null}
        </form>
      ) : null}
    </FormPanel>
  );
};

export const ClaimQuickActions = ({ selectedClaim }: { selectedClaim?: InsuranceClaim }) => {
  const createClaim = useCreateInsuranceClaim();
  const updateClaim = useUpdateInsuranceClaim();
  const [claimNumber, setClaimNumber] = useState(`CLM-2026-${generateSuffix()}`);
  const [payerName, setPayerName] = useState('CNAS / private complement');
  const [tpaActor, setTpaActor] = useState('TPA desk');
  const [requestedAmount, setRequestedAmount] = useState('48000');
  const [status, setStatus] = useState<InsuranceClaim['status']>('PACKAGE_MISSING');
  const [packageState, setPackageState] = useState('Procedure note and invoice evidence required.');
  const [nextAction, setNextAction] = useState('Attach missing claim documents and submit packet.');
  const [editStatus, setEditStatus] = useState<InsuranceClaim['status']>(selectedClaim?.status ?? 'ELIGIBILITY');
  const [rejectionReason, setRejectionReason] = useState(selectedClaim?.rejectionReason ?? '');

  useEffect(() => {
    setEditStatus(selectedClaim?.status ?? 'ELIGIBILITY');
    setRejectionReason(selectedClaim?.rejectionReason ?? '');
  }, [selectedClaim?.rejectionReason, selectedClaim?.status]);

  return (
    <FormPanel icon={ShieldCheck} title='Claim actions' description='Create claim packets and move payer responses forward.'>
      <form
        className='grid gap-3'
        aria-busy={createClaim.isPending}
        onSubmit={(event) => {
          event.preventDefault();
          createClaim.mutate(
            {
              invoiceId: null,
              claimNumber,
              payerName,
              tpaActor,
              status,
              eligibilityStatus: 'Eligible',
              preAuthorizationRef: null,
              packageState,
              submissionStatus: status === 'SUBMITTED' ? 'Submitted' : 'Not submitted',
              rejectionReason: '',
              resubmissionCount: 0,
              reimbursementStatus: 'Not started',
              requestedAmountCents: moneyToCents(requestedAmount),
              reimbursedAmountCents: 0,
              currency: 'DZD',
              submittedAt: status === 'SUBMITTED' ? new Date().toISOString() : null,
              reimbursedAt: null,
              nextAction,
              metadata: {}
            },
            {
              onSuccess: () => setClaimNumber(`CLM-2026-${generateSuffix()}`)
            }
          );
        }}
      >
        <div className='grid gap-3 sm:grid-cols-2'>
          <TextField id='claim-number' label='Claim no.' value={claimNumber} onChange={setClaimNumber} required />
          <SelectField id='claim-status' label='Status' value={status} onChange={setStatus} options={claimStatuses} />
          <TextField id='claim-payer' label='Payer' value={payerName} onChange={setPayerName} required />
          <TextField id='claim-tpa' label='TPA actor' value={tpaActor} onChange={setTpaActor} />
          <TextField id='claim-amount' label='Requested DZD' value={requestedAmount} onChange={setRequestedAmount} type='number' />
        </div>
        <Field id='claim-package' label='Package state'>
          <Textarea id='claim-package' value={packageState} onChange={(event) => setPackageState(event.target.value)} />
        </Field>
        <Field id='claim-next-action' label='Next action'>
          <Textarea id='claim-next-action' value={nextAction} onChange={(event) => setNextAction(event.target.value)} />
        </Field>
        <Button type='submit' disabled={createClaim.isPending}>
          <ShieldCheck className='size-4' />
          {createClaim.isPending ? 'Creating...' : 'Create claim'}
        </Button>
        {createClaim.isPending ? (
          <div role='status' className='text-sm text-muted-foreground'>
            Creating claim packet...
          </div>
        ) : null}
      </form>

      {selectedClaim ? (
        <form
          className='mt-4 grid gap-3 border-t border-border pt-4'
          aria-busy={updateClaim.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            updateClaim.mutate({
              id: selectedClaim.id,
              status: editStatus,
              rejectionReason,
              submissionStatus: editStatus === 'SUBMITTED' ? 'Submitted' : selectedClaim.submissionStatus,
              reimbursementStatus: editStatus === 'REIMBURSED' ? 'Reimbursed' : selectedClaim.reimbursementStatus,
              submittedAt: editStatus === 'SUBMITTED' ? new Date().toISOString() : selectedClaim.submittedAt,
              reimbursedAt: editStatus === 'REIMBURSED' ? new Date().toISOString() : selectedClaim.reimbursedAt
            });
          }}
        >
          <SelectField id='claim-edit-status' label='Update selected claim' value={editStatus} onChange={setEditStatus} options={claimStatuses} />
          <Field id='claim-rejection' label='Rejection reason'>
            <Textarea id='claim-rejection' value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} />
          </Field>
          <Button type='submit' variant='outline' disabled={updateClaim.isPending}>
            <Save className='size-4' />
            {updateClaim.isPending ? 'Updating...' : 'Update claim'}
          </Button>
          {updateClaim.isPending ? (
            <div role='status' className='text-sm text-muted-foreground'>
              Updating selected claim...
            </div>
          ) : null}
        </form>
      ) : null}
    </FormPanel>
  );
};

export const SyncEventQuickActions = ({ selectedEvent }: { selectedEvent?: ErpSyncEvent }) => {
  const createEvent = useCreateErpSyncEvent();
  const updateEvent = useUpdateErpSyncEvent();
  const [title, setTitle] = useState('Odoo invoice status import');
  const [system, setSystem] = useState<ErpSyncEvent['system']>('ODOO');
  const [direction, setDirection] = useState<ErpSyncEvent['direction']>('PULL');
  const [kind, setKind] = useState<ErpSyncEvent['kind']>('INVOICE_STATUS_IMPORT');
  const [status, setStatus] = useState<ErpSyncEvent['status']>('PENDING');
  const [externalReference, setExternalReference] = useState('');
  const [failureReason, setFailureReason] = useState('');
  const [reconciliationNote, setReconciliationNote] = useState('Waiting for ERP confirmation.');
  const [editStatus, setEditStatus] = useState<ErpSyncEvent['status']>(selectedEvent?.status ?? 'PENDING');
  const [editFailureReason, setEditFailureReason] = useState(selectedEvent?.failureReason ?? '');

  useEffect(() => {
    setEditStatus(selectedEvent?.status ?? 'PENDING');
    setEditFailureReason(selectedEvent?.failureReason ?? '');
  }, [selectedEvent?.failureReason, selectedEvent?.status]);

  return (
    <FormPanel icon={PlugZap} title='Integration actions' description='Create sync log entries and replay or close failed handoffs.'>
      <form
        className='grid gap-3'
        aria-busy={createEvent.isPending}
        onSubmit={(event) => {
          event.preventDefault();
          createEvent.mutate({
            system,
            direction,
            kind,
            status,
            aggregateType: 'manualWorkflow',
            aggregateId: null,
            externalReference: externalReference || null,
            title,
            ownerRole: 'ADMIN',
            failureReason,
            retryCount: status === 'RETRYING' ? 1 : 0,
            nextRetryAt: null,
            reconciliationNote,
            payload: {}
          });
        }}
      >
        <div className='grid gap-3 sm:grid-cols-2'>
          <TextField id='sync-title' label='Title' value={title} onChange={setTitle} required />
          <TextField id='sync-ref' label='External ref' value={externalReference} onChange={setExternalReference} />
          <SelectField id='sync-system' label='System' value={system} onChange={setSystem} options={erpSystems} />
          <SelectField id='sync-direction' label='Direction' value={direction} onChange={setDirection} options={syncDirections} />
          <SelectField id='sync-kind' label='Kind' value={kind} onChange={setKind} options={syncKinds} />
          <SelectField id='sync-status' label='Status' value={status} onChange={setStatus} options={syncStatuses} />
        </div>
        <Field id='sync-failure' label='Failure reason'>
          <Textarea id='sync-failure' value={failureReason} onChange={(event) => setFailureReason(event.target.value)} />
        </Field>
        <Field id='sync-reconcile' label='Reconciliation note'>
          <Textarea id='sync-reconcile' value={reconciliationNote} onChange={(event) => setReconciliationNote(event.target.value)} />
        </Field>
        <Button type='submit' disabled={createEvent.isPending}>
          <PlugZap className='size-4' />
          {createEvent.isPending ? 'Creating...' : 'Create sync event'}
        </Button>
        {createEvent.isPending ? (
          <div role='status' className='text-sm text-muted-foreground'>
            Creating sync event...
          </div>
        ) : null}
      </form>

      {selectedEvent ? (
        <form
          className='mt-4 grid gap-3 border-t border-border pt-4'
          aria-busy={updateEvent.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            updateEvent.mutate({
              id: selectedEvent.id,
              status: editStatus,
              failureReason: editFailureReason,
              retryCount: editStatus === 'RETRYING' ? selectedEvent.retryCount + 1 : selectedEvent.retryCount
            });
          }}
        >
          <SelectField id='sync-edit-status' label='Update selected sync' value={editStatus} onChange={setEditStatus} options={syncStatuses} />
          <Field id='sync-edit-failure' label='Failure reason'>
            <Textarea id='sync-edit-failure' value={editFailureReason} onChange={(event) => setEditFailureReason(event.target.value)} />
          </Field>
          <Button type='submit' variant='outline' disabled={updateEvent.isPending}>
            <ArrowRight className='size-4' />
            {updateEvent.isPending ? 'Updating...' : 'Update sync'}
          </Button>
          {updateEvent.isPending ? (
            <div role='status' className='text-sm text-muted-foreground'>
              Updating selected sync event...
            </div>
          ) : null}
        </form>
      ) : null}
    </FormPanel>
  );
};

export const PurchaseRequestQuickActions = ({ selectedRequest }: { selectedRequest?: PurchaseRequest }) => {
  const createRequest = useCreatePurchaseRequest();
  const updateRequest = useUpdatePurchaseRequest();
  const [requestNumber, setRequestNumber] = useState(`REQ-${generateSuffix()}`);
  const [itemName, setItemName] = useState('Heparin 5,000 IU');
  const [department, setDepartment] = useState('Dialysis / Pharmacy');
  const [supplier, setSupplier] = useState('Preferred supplier');
  const [quantity, setQuantity] = useState('120');
  const [unit, setUnit] = useState('vial');
  const [status, setStatus] = useState<PurchaseRequest['status']>('REQUESTED');
  const [urgency, setUrgency] = useState('36h stock-out risk');
  const [nextAction, setNextAction] = useState('Approve urgent request and push purchase order to Odoo.');
  const [editStatus, setEditStatus] = useState<PurchaseRequest['status']>(selectedRequest?.status ?? 'REQUESTED');

  useEffect(() => {
    setEditStatus(selectedRequest?.status ?? 'REQUESTED');
  }, [selectedRequest?.status]);

  const stockTrigger = useMemo(
    () => `${itemName} requested from ${department} because stock threshold or clinical usage changed.`,
    [department, itemName]
  );

  return (
    <FormPanel icon={PackageCheck} title='Purchasing actions' description='Create requisitions and update Odoo/receiving status.'>
      <form
        className='grid gap-3'
        aria-busy={createRequest.isPending}
        onSubmit={(event) => {
          event.preventDefault();
          createRequest.mutate(
            {
              stockItemId: null,
              requestNumber,
              itemName,
              department,
              supplier: supplier || null,
              quantity: Math.max(1, Number(quantity) || 1),
              unit,
              status,
              urgency,
              stockTrigger,
              requestState: 'Created from purchasing quick action.',
              odooState: status === 'SENT_TO_ODOO' ? 'Pushed to Odoo' : 'Not pushed',
              receivingState: 'Not received',
              reconciliationNote: 'Not reconciled',
              estimatedAmountCents: 0,
              currency: 'DZD',
              odooPurchaseOrderRef: null,
              neededBy: null,
              approvedAt: null,
              receivedAt: null,
              nextAction,
              notes: ''
            },
            {
              onSuccess: () => setRequestNumber(`REQ-${generateSuffix()}`)
            }
          );
        }}
      >
        <div className='grid gap-3 sm:grid-cols-2'>
          <TextField id='purchase-number' label='Request no.' value={requestNumber} onChange={setRequestNumber} required />
          <SelectField id='purchase-status' label='Status' value={status} onChange={setStatus} options={purchaseStatuses} />
          <TextField id='purchase-item' label='Item' value={itemName} onChange={setItemName} required />
          <TextField id='purchase-dept' label='Department' value={department} onChange={setDepartment} required />
          <TextField id='purchase-qty' label='Quantity' value={quantity} onChange={setQuantity} type='number' required />
          <TextField id='purchase-unit' label='Unit' value={unit} onChange={setUnit} required />
          <TextField id='purchase-supplier' label='Supplier' value={supplier} onChange={setSupplier} />
          <TextField id='purchase-urgency' label='Urgency' value={urgency} onChange={setUrgency} />
        </div>
        <Field id='purchase-next' label='Next action'>
          <Textarea id='purchase-next' value={nextAction} onChange={(event) => setNextAction(event.target.value)} />
        </Field>
        <Button type='submit' disabled={createRequest.isPending}>
          <PackageCheck className='size-4' />
          {createRequest.isPending ? 'Creating...' : 'Create request'}
        </Button>
        {createRequest.isPending ? (
          <div role='status' className='text-sm text-muted-foreground'>
            Creating purchase request...
          </div>
        ) : null}
      </form>

      {selectedRequest ? (
        <form
          className='mt-4 grid gap-3 border-t border-border pt-4'
          aria-busy={updateRequest.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            updateRequest.mutate({
              id: selectedRequest.id,
              status: editStatus,
              odooState: editStatus === 'SENT_TO_ODOO' ? 'Pushed to Odoo' : selectedRequest.odooState,
              receivingState: editStatus === 'RECEIVED' ? 'Received and lot scanned' : selectedRequest.receivingState,
              reconciliationNote:
                editStatus === 'RECONCILED' ? 'Medic.pub stock movement matches ERP accounting.' : selectedRequest.reconciliationNote
            });
          }}
        >
          <SelectField id='purchase-edit-status' label='Update selected request' value={editStatus} onChange={setEditStatus} options={purchaseStatuses} />
          <Button type='submit' variant='outline' disabled={updateRequest.isPending}>
            <Save className='size-4' />
            {updateRequest.isPending ? 'Updating...' : 'Update request'}
          </Button>
          {updateRequest.isPending ? (
            <div role='status' className='text-sm text-muted-foreground'>
              Updating selected request...
            </div>
          ) : null}
        </form>
      ) : null}
    </FormPanel>
  );
};
