'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useClinicalSessions } from '../clinical-session/use-clinical-sessions';
import { useDeviceReviewQueue } from '../device/use-device-review-queue';
import { useDocuments } from '../document/use-documents';
import { useCurrentMember } from '../member/use-current-member';
import { useCreatePreConsultationBrief } from '../review-item/use-create-pre-consultation-brief';
import { usePrioritizeInbox } from '../review-item/use-prioritize-inbox';
import { useReviewAiSuggestion } from '../review-item/use-review-ai-suggestion';
import { useSummarizeDocument } from '../review-item/use-summarize-document';
import { useStockItems } from '../stock/use-stock-items';
import {
  MedicDisclosure,
  MedicExpandableToolbar,
  MedicMetric,
  MedicPanel,
  MedicSidePanel,
  MedicStatusBadge,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { cn } from '@repo/ui/lib/utils';
import { format } from 'date-fns';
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
import { useEffect, useMemo, useState } from 'react';

type BadgeVariant = BadgeProps['variant'];

type InboxKind = 'clinical' | 'device' | 'document' | 'stock' | 'scheduling';
type InboxPriority = 'high' | 'medium' | 'low';

type ClinicalInboxItem = {
  id: string;
  resourceId: string;
  kind: InboxKind;
  title: string;
  detail: string;
  source: string;
  decision: string;
  auditHint: string;
  href: string;
  status: string;
  priority: InboxPriority;
  createdAt?: string | null;
};

const filters: { value: InboxKind | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'clinical', label: 'Clinical' },
  { value: 'device', label: 'Devices' },
  { value: 'document', label: 'Documents' },
  { value: 'stock', label: 'Stock' },
  { value: 'scheduling', label: 'Scheduling' }
];

const priorityWeight: Record<InboxPriority, number> = {
  high: 3,
  medium: 2,
  low: 1
};

const priorityVariant: Record<InboxPriority, BadgeVariant> = {
  high: 'yellow',
  medium: 'secondary',
  low: 'outline'
};

const kindIcon = {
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

const formatInboxDate = (date?: string | null) => {
  if (!date) return 'No date';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? 'No date' : format(parsedDate, 'dd/MM/yyyy HH:mm');
};

const isFutureDate = (date?: string | null) => {
  if (!date) return false;
  const parsedDate = new Date(date);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.getTime() >= Date.now();
};

const daysUntil = (date?: string | null) => {
  if (!date) return Number.POSITIVE_INFINITY;
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return Number.POSITIVE_INFINITY;
  return Math.ceil((parsedDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
};

export const ClinicalInboxPage = () => {
  const currentMemberQuery = useCurrentMember();
  const deviceQueueQuery = useDeviceReviewQueue();
  const sessionsQuery = useClinicalSessions();
  const documentsQuery = useDocuments();
  const appointmentsQuery = useAppointments();
  const stockItemsQuery = useStockItems();
  const prioritizeInboxMutation = usePrioritizeInbox();
  const summarizeDocumentMutation = useSummarizeDocument();
  const preConsultationBriefMutation = useCreatePreConsultationBrief();
  const reviewAiSuggestionMutation = useReviewAiSuggestion();
  const [selectedKind, setSelectedKind] = useState<InboxKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [aiReviewOpen, setAiReviewOpen] = useState(false);

  const role = currentMemberQuery.data?.clinicRole ?? 'PATIENT';

  const items = useMemo<ClinicalInboxItem[]>(() => {
    const canSeeClinical = currentMemberQuery.data?.diagnosisAccessLevel !== 'NONE';
    const canSeeDocuments = currentMemberQuery.data?.documentAccessLevel !== 'NONE';
    const canSeeAppointments = currentMemberQuery.data?.appointmentAccessLevel !== 'NONE';
    const canSeeProfile = currentMemberQuery.data?.profileAccessLevel !== 'NONE';
    const canSeeStock = ['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(role);

    const deviceItems: ClinicalInboxItem[] = canSeeProfile
      ? (deviceQueueQuery.data ?? []).map((deviceImport) => ({
          id: `device-${deviceImport.id}`,
          resourceId: deviceImport.id,
          kind: 'device',
          title: deviceImport.sourceFilename ?? 'Unnamed device import',
          detail: `Patient identifier ${deviceImport.patientIdentifier ?? 'missing'} from ${deviceImport.sourceProtocol}`,
          source: deviceImport.importedDocumentId ? 'Raw file linked' : 'Raw file needed',
          decision: 'Match patient, mark duplicate, approve, or reject.',
          auditHint: 'Keep source export, reviewer, and final decision together.',
          href: '/medical-data/device-imports',
          status: deviceImport.status,
          priority: 'high',
          createdAt: deviceImport.receivedAt ?? deviceImport.createdAt
        }))
      : [];

    const clinicalItems: ClinicalInboxItem[] = canSeeClinical
      ? (sessionsQuery.data ?? [])
          .filter((session) => session.status !== 'SIGNED')
          .map((session) => ({
            id: `session-${session.id}`,
            resourceId: session.id,
            kind: 'clinical',
            title: session.title,
            detail: session.reasonForVisit ?? 'Clinical session needs completion',
            source: session.linkedDocumentId ? 'Linked document available' : 'No source document linked',
            decision: session.status === 'NEEDS_REVIEW' ? 'Review and sign clinical note.' : 'Continue session workflow.',
            auditHint: 'Timeline should show clinician, source, assessment, and signature state.',
            href: '/medical-data/consultations',
            status: session.status,
            priority: session.status === 'NEEDS_REVIEW' ? 'high' : 'medium',
            createdAt: session.updatedAt ?? session.createdAt
          }))
      : [];

    const documentItems: ClinicalInboxItem[] = canSeeDocuments
      ? (documentsQuery.data ?? [])
          .filter((document) => ['LAB_RESULT', 'PRESCRIPTION', 'OTHER'].includes(document.type))
          .slice(0, 6)
          .map((document) => ({
            id: `document-${document.id}`,
            resourceId: document.id,
            kind: 'document',
            title: document.title,
            detail: document.description ?? `${document.type} document needs clinical visibility`,
            source: document.path,
            decision: 'Confirm timeline placement and portal visibility.',
            auditHint: 'Evidence trail should preserve file key, uploader, and access events.',
            href: `/documents/${document.id}`,
            status: document.type,
            priority: document.type === 'LAB_RESULT' ? 'medium' : 'low',
            createdAt: document.timestamp ?? document.createdAt
          }))
      : [];

    const stockItems: ClinicalInboxItem[] = canSeeStock
      ? (stockItemsQuery.data ?? [])
          .filter((item) => item.quantityOnHand <= item.reorderPoint || daysUntil(item.expiryDate) <= 90)
          .map((item) => {
            const expiringSoon = daysUntil(item.expiryDate) <= 90;
            const lowStock = item.quantityOnHand <= item.reorderPoint;

            return {
              id: `stock-${item.id}`,
              resourceId: item.id,
              kind: 'stock',
              title: item.name,
              detail: `${item.quantityOnHand} ${item.unit} on hand at ${item.location}`,
              source: item.sku || item.category,
              decision: lowStock ? 'Reorder or receive stock before care is blocked.' : 'Check expiry and rotate stock.',
              auditHint: 'Operational event can be linked to future procedures or medication use.',
              href: '/stock-pharmacy',
              status: lowStock ? 'Reorder now' : 'Expiry check',
              priority: lowStock ? 'high' : expiringSoon ? 'medium' : 'low',
              createdAt: item.expiryDate ?? item.updatedAt
            } satisfies ClinicalInboxItem;
          })
      : [];

    const appointmentItems: ClinicalInboxItem[] = canSeeAppointments
      ? (appointmentsQuery.data ?? [])
          .filter((appointment) => isFutureDate(appointment.startDate ?? appointment.createdAt))
          .map((appointment) => ({
            id: `appointment-${appointment.id}`,
            resourceId: appointment.id,
            kind: 'scheduling',
            title: appointment.title,
            detail: appointment.description ?? appointment.location ?? 'Upcoming visit needs preparation',
            source: appointment.location ?? 'Clinic schedule',
            decision: 'Prepare documents, imports, and consultation context before visit.',
            auditHint: 'Appointment context should connect to prep work and resulting consultation.',
            href: `/medical-data/appointments/${appointment.id}`,
            status: appointment.status,
            priority: 'low',
            createdAt: appointment.startDate ?? appointment.createdAt
          }))
      : [];

    return [...deviceItems, ...clinicalItems, ...stockItems, ...documentItems, ...appointmentItems].sort((a, b) => {
      const priorityDelta = priorityWeight[b.priority] - priorityWeight[a.priority];
      if (priorityDelta !== 0) return priorityDelta;
      return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();
    });
  }, [
    appointmentsQuery.data,
    currentMemberQuery.data,
    deviceQueueQuery.data,
    documentsQuery.data,
    role,
    sessionsQuery.data,
    stockItemsQuery.data
  ]);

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
  }, [items, query, selectedKind]);

  const selectedItem = filteredItems.find((item) => item.id === selectedItemId) ?? filteredItems[0] ?? null;
  const filterCounts = useMemo(
    () =>
      new Map<InboxKind | 'all', number>([
        ['all', items.length],
        ['clinical', items.filter((item) => item.kind === 'clinical').length],
        ['device', items.filter((item) => item.kind === 'device').length],
        ['document', items.filter((item) => item.kind === 'document').length],
        ['stock', items.filter((item) => item.kind === 'stock').length],
        ['scheduling', items.filter((item) => item.kind === 'scheduling').length]
      ]),
    [items]
  );

  const highPriority = items.filter((item) => item.priority === 'high').length;
  const clinicalCount = items.filter((item) => item.kind === 'clinical' || item.kind === 'device').length;
  const operationsCount = items.filter((item) => item.kind === 'stock' || item.kind === 'scheduling').length;
  const loading =
    currentMemberQuery.isFetching ||
    deviceQueueQuery.isFetching ||
    sessionsQuery.isFetching ||
    documentsQuery.isFetching ||
    appointmentsQuery.isFetching ||
    stockItemsQuery.isFetching;

  useEffect(() => {
    if (summarizeDocumentMutation.data || prioritizeInboxMutation.data || preConsultationBriefMutation.data) {
      setAiReviewOpen(true);
    }
  }, [preConsultationBriefMutation.data, prioritizeInboxMutation.data, summarizeDocumentMutation.data]);

  if (loading && items.length === 0) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  if (currentMemberQuery.data?.clinicRole === 'PATIENT') {
    return (
      <section className='rounded-lg border border-border bg-card p-6 shadow-sm'>
        <div className='max-w-2xl'>
          <div className='text-lg font-semibold'>Clinical inbox is reserved for clinic staff</div>
          <p className='mt-2 text-sm text-muted-foreground'>
            Patient, family, and medical assistant users can manage shared documents, appointments, invoices, and helper
            access from the patient dashboard.
          </p>
          <Button asChild className='mt-4'>
            <Link href='/portal'>Open patient dashboard</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <H2>Clinical inbox</H2>
          <p className='mt-2 max-w-3xl text-sm text-pretty text-muted-foreground'>
            One queue for unresolved clinical work: imports, unsigned notes, patient documents, upcoming visits, and
            stock issues that can block care.
          </p>
        </div>
      </div>

      <MedicExpandableToolbar
        title='Inbox actions'
        summary={<span>{filters.find((filter) => filter.value === selectedKind)?.label ?? 'All'} queue</span>}
        actions={
          <>
            <Button
              type='button'
              variant='secondary'
              size='sm'
              disabled={prioritizeInboxMutation.isPending || items.length === 0}
              onClick={() => prioritizeInboxMutation.mutate({ locale: 'en' })}
            >
              <Sparkles className='size-4' />
              {prioritizeInboxMutation.isPending ? 'Prioritizing...' : 'AI prioritize'}
            </Button>
            <Button asChild size='sm'>
              <Link href='/medical-data/device-imports'>
                <RadioTower className='size-4' />
                Review imports
              </Link>
            </Button>
            <Button asChild variant='outline' size='sm'>
              <Link href='/medical-data/timeline'>
                <ClipboardList className='size-4' />
                Timeline
              </Link>
            </Button>
          </>
        }
      >
        <MedicDisclosure title='How this queue is meant to work'>
          Pick the unresolved item, inspect its source and evidence trail in the right pane, then complete the next action.
          AI suggestions are stored as review-only suggestions until a professional accepts or rejects them.
        </MedicDisclosure>
      </MedicExpandableToolbar>

      <div className='grid gap-3 md:grid-cols-4'>
        <MedicMetric icon={Inbox} label='Open inbox items' value={items.length} />
        <MedicMetric
          icon={AlertTriangle}
          label='High priority'
          value={highPriority}
          variant={highPriority > 0 ? 'yellow' : 'green'}
        />
        <MedicMetric icon={Stethoscope} label='Clinical work' value={clinicalCount} />
        <MedicMetric icon={PackageSearch} label='Operations work' value={operationsCount} />
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[620px] xl:grid-cols-[230px_minmax(0,1fr)_390px]'>
          <aside className='border-b border-border bg-muted/10 p-3 xl:border-b-0 xl:border-r'>
            <div className='mb-3 px-2 text-xs font-semibold uppercase text-muted-foreground'>Queues</div>
            <div className='space-y-1'>
              {filters.map((filter) => {
                const active = selectedKind === filter.value;
                const count = filterCounts.get(filter.value) ?? 0;

                return (
                  <button
                    key={filter.value}
                    type='button'
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                      active ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70'
                    )}
                    onClick={() => {
                      setSelectedKind(filter.value);
                      setSelectedItemId(null);
                      summarizeDocumentMutation.reset();
                      preConsultationBriefMutation.reset();
                      reviewAiSuggestionMutation.reset();
                    }}
                  >
                    <span className='font-medium'>{filter.label}</span>
                    <span className='text-xs tabular-nums'>{count}</span>
                  </button>
                );
              })}
            </div>

            <div className='mt-5 border-t border-border pt-4'>
              <div className='mb-2 px-2 text-xs font-semibold uppercase text-muted-foreground'>Search</div>
              <div className='flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2'>
                <Search className='size-4 shrink-0 text-muted-foreground' />
                <input
                  aria-label='Search clinical inbox'
                  className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
                  placeholder='Source, status, decision'
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedItemId(null);
                    summarizeDocumentMutation.reset();
                    preConsultationBriefMutation.reset();
                    reviewAiSuggestionMutation.reset();
                  }}
                />
              </div>
            </div>

            <div className='mt-5 rounded-lg border border-border bg-card p-3 text-sm'>
              <div className='font-medium'>Role</div>
              <div className='mt-1 text-muted-foreground'>{role.toLowerCase().replace('_', ' ')}</div>
            </div>
          </aside>

          <section className='border-b border-border xl:border-b-0 xl:border-r'>
            <div className='flex flex-col gap-2 border-b border-border p-4 md:flex-row md:items-center md:justify-between'>
              <div>
                <div className='font-medium'>Needs action</div>
                <div className='mt-1 text-sm text-muted-foreground'>Urgency first, then latest source activity.</div>
              </div>
              <Badge variant={filteredItems.length > 0 ? 'secondary' : 'green'} className='w-fit tabular-nums'>
                {filteredItems.length} visible
              </Badge>
            </div>

            {filteredItems.length === 0 ? (
              <div className='space-y-3 p-6'>
                <div className='flex size-10 items-center justify-center rounded-lg border border-border bg-muted/30'>
                  <CheckCircle2 className='size-5 text-green-600' />
                </div>
                <div>
                  <div className='font-medium'>No matching inbox work</div>
                  <p className='mt-1 max-w-xl text-sm text-pretty text-muted-foreground'>
                    When a lab file, unsigned note, appointment prep task, or stock alert needs attention, it will appear
                    here with the source and next decision.
                  </p>
                </div>
                <Button asChild variant='outline' size='sm'>
                  <Link href='/medical-data/device-imports'>Open device review</Link>
                </Button>
              </div>
            ) : (
              <div>
                {filteredItems.map((item) => {
                  const Icon = kindIcon[item.kind];

                  return (
                    <MedicWorklistRow
                      key={item.id}
                      selected={selectedItem?.id === item.id}
                      onClick={() => {
                        setSelectedItemId(item.id);
                        summarizeDocumentMutation.reset();
                        preConsultationBriefMutation.reset();
                        reviewAiSuggestionMutation.reset();
                      }}
                      className='grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_130px]'
                    >
                      <div className='min-w-0'>
                        <div className='flex min-w-0 items-center gap-2'>
                          <Icon className='size-4 shrink-0 text-primary' />
                          <span className='truncate font-medium'>{item.title}</span>
                        </div>
                        <p className='mt-1 truncate text-sm text-muted-foreground'>{item.detail}</p>
                        <div className='mt-2 flex flex-wrap gap-1.5'>
                          <MedicStatusBadge variant={priorityVariant[item.priority]}>{item.priority}</MedicStatusBadge>
                          <MedicStatusBadge>{item.status}</MedicStatusBadge>
                          <MedicStatusBadge>{kindLabel[item.kind]}</MedicStatusBadge>
                        </div>
                      </div>
                      <div className='text-sm text-muted-foreground md:text-right'>
                        <div className='tabular-nums'>{formatInboxDate(item.createdAt)}</div>
                      </div>
                    </MedicWorklistRow>
                  );
                })}
              </div>
            )}
          </section>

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
                  <p className='mt-1 text-sm text-muted-foreground'>Review the source, decision, evidence trail, and next action.</p>
                </div>

                <div>
                  <div className='text-lg font-semibold leading-tight text-balance'>{selectedItem.title}</div>
                  <div className='mt-2 flex flex-wrap gap-2'>
                    <Badge variant={priorityVariant[selectedItem.priority]}>{selectedItem.priority}</Badge>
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
                    {selectedItem.kind === 'document' || selectedItem.kind === 'device' ? 'Source file preview' : 'Task preview'}
                  </div>
                  <p className='mt-2 break-words text-muted-foreground'>{selectedItem.source}</p>
                  <p className='mt-3 text-xs text-muted-foreground'>
                    {selectedItem.kind === 'document' || selectedItem.kind === 'device'
                      ? 'Open the workflow to inspect the signed file, raw export, OCR, or parsed values.'
                      : 'Open the workflow to complete the operational step and preserve the audit trail.'}
                  </p>
                </div>

                <div className='space-y-3'>
                  <DetailBlock label='Patient/event detail' value={selectedItem.detail} />
                  <DetailBlock label='Next decision' value={selectedItem.decision} />
                  <DetailBlock label='Evidence trail' value={selectedItem.auditHint} />
                  <DetailBlock label='Received or due' value={formatInboxDate(selectedItem.createdAt)} />
                </div>

                <div className='grid gap-2'>
                  {selectedItem.kind === 'document' ? (
                    <Button
                      type='button'
                      variant='secondary'
                      className='w-full justify-start'
                      disabled={summarizeDocumentMutation.isPending}
                      onClick={() =>
                        summarizeDocumentMutation.mutate({
                          documentId: selectedItem.resourceId,
                          locale: 'en'
                        })
                      }
                    >
                      <Sparkles className='size-4' />
                      {summarizeDocumentMutation.isPending ? 'Summarizing document...' : 'AI summarize for review'}
                    </Button>
                  ) : null}
                  {selectedItem.kind === 'scheduling' ? (
                    <Button
                      type='button'
                      variant='secondary'
                      className='w-full justify-start'
                      disabled={preConsultationBriefMutation.isPending}
                      onClick={() =>
                        preConsultationBriefMutation.mutate({
                          appointmentId: selectedItem.resourceId,
                          locale: 'en'
                        })
                      }
                    >
                      <Sparkles className='size-4' />
                      {preConsultationBriefMutation.isPending ? 'Preparing brief...' : 'AI prepare appointment brief'}
                    </Button>
                  ) : null}
                  <Button asChild className='w-full justify-start'>
                    <Link href={selectedItem.href}>
                      <UserRoundCheck className='size-4' />
                      {actionLabel[selectedItem.kind]}
                    </Link>
                  </Button>
                  <Button asChild variant='outline' className='w-full justify-start'>
                    <Link href='/medical-data/timeline'>
                      <ExternalLink className='size-4' />
                      Open evidence timeline
                    </Link>
                  </Button>
                </div>

                {summarizeDocumentMutation.error && selectedItem.kind === 'document' ? (
                  <div className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'>
                    {summarizeDocumentMutation.error.message}
                  </div>
                ) : null}

                {preConsultationBriefMutation.error && selectedItem.kind === 'scheduling' ? (
                  <div className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'>
                    {preConsultationBriefMutation.error.message}
                  </div>
                ) : null}

                {reviewAiSuggestionMutation.error && (selectedItem.kind === 'document' || selectedItem.kind === 'scheduling') ? (
                  <div className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'>
                    {reviewAiSuggestionMutation.error.message}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className='flex h-full items-center justify-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>
                Select a queue item to inspect its source, evidence, and next action.
              </div>
            )}
          </aside>
        </div>
      </MedicPanel>

      {prioritizeInboxMutation.error ? (
        <div className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'>
          {prioritizeInboxMutation.error.message}
        </div>
      ) : null}

      <MedicPanel className='p-4'>
        <div className='grid gap-3 text-sm md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center'>
          <span>
            <span className='font-medium'>Clinical Inbox OS</span>
            <span className='block text-muted-foreground'>Collect unresolved work from every module.</span>
          </span>
          <span className='hidden text-muted-foreground md:block'>-&gt;</span>
          <span>
            <span className='font-medium'>Evidence timeline</span>
            <span className='block text-muted-foreground'>Keep source, decision, clinician, and audit context linked.</span>
          </span>
          <span className='hidden text-muted-foreground md:block'>-&gt;</span>
          <span>
            <span className='font-medium'>Operations autopilot</span>
            <span className='block text-muted-foreground'>Turn clinical events into stock, portal, and review tasks.</span>
          </span>
        </div>
      </MedicPanel>

      <MedicSidePanel
        open={aiReviewOpen && Boolean(summarizeDocumentMutation.data || prioritizeInboxMutation.data || preConsultationBriefMutation.data)}
        onOpenChange={setAiReviewOpen}
        title={
          summarizeDocumentMutation.data
            ? 'AI document summary'
            : preConsultationBriefMutation.data
              ? 'AI appointment brief'
              : 'AI queue priority'
        }
        description='Review the AI suggestion, evidence context, and approval state before using it clinically.'
        footer={
          <AiReviewActions
            suggestionId={
              summarizeDocumentMutation.data?.suggestion?.id ??
              preConsultationBriefMutation.data?.suggestion?.id ??
              prioritizeInboxMutation.data?.suggestion?.id
            }
            isPending={reviewAiSuggestionMutation.isPending}
            onAccept={() => {
              const suggestionId =
                summarizeDocumentMutation.data?.suggestion?.id ??
                preConsultationBriefMutation.data?.suggestion?.id ??
                prioritizeInboxMutation.data?.suggestion?.id;
              if (!suggestionId) return;
              reviewAiSuggestionMutation.mutate({
                suggestionId,
                decision: 'ACCEPTED',
                reason: summarizeDocumentMutation.data
                  ? 'Accepted from Clinical Inbox document review.'
                  : preConsultationBriefMutation.data
                    ? 'Accepted from Clinical Inbox appointment preparation review.'
                  : 'Accepted from Clinical Inbox prioritization review.'
              });
            }}
            onReject={() => {
              const suggestionId =
                summarizeDocumentMutation.data?.suggestion?.id ??
                preConsultationBriefMutation.data?.suggestion?.id ??
                prioritizeInboxMutation.data?.suggestion?.id;
              if (!suggestionId) return;
              reviewAiSuggestionMutation.mutate({
                suggestionId,
                decision: 'REJECTED',
                reason: summarizeDocumentMutation.data
                  ? 'Rejected from Clinical Inbox document review.'
                  : preConsultationBriefMutation.data
                    ? 'Rejected from Clinical Inbox appointment preparation review.'
                  : 'Rejected from Clinical Inbox prioritization review.'
              });
            }}
          />
        }
      >
        <AiReviewBody
          documentSummary={summarizeDocumentMutation.data}
          preConsultationBrief={preConsultationBriefMutation.data}
          queuePriority={prioritizeInboxMutation.data}
          reviewResult={reviewAiSuggestionMutation.data}
        />
      </MedicSidePanel>
    </div>
  );
};

const DetailBlock = ({ label, value }: { label: string; value: string }) => (
  <div className='rounded-lg border border-border bg-card p-3 text-sm'>
    <div className='text-xs font-medium uppercase text-muted-foreground'>{label}</div>
    <div className='mt-1 text-pretty'>{value}</div>
  </div>
);

const AiReviewActions = ({
  suggestionId,
  isPending,
  onAccept,
  onReject
}: {
  suggestionId?: string;
  isPending: boolean;
  onAccept: () => void;
  onReject: () => void;
}) => {
  if (!suggestionId) {
    return (
      <div className='rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground'>
        This AI response was not persisted as a reviewable suggestion.
      </div>
    );
  }

  return (
    <div className='grid gap-2 sm:grid-cols-2'>
      <Button type='button' disabled={isPending} onClick={onAccept}>
        <CheckCircle2 className='size-4' />
        Accept
      </Button>
      <Button type='button' variant='outline' disabled={isPending} onClick={onReject}>
        Reject
      </Button>
    </div>
  );
};

const AiReviewBody = ({
  documentSummary,
  preConsultationBrief,
  queuePriority,
  reviewResult
}: {
  documentSummary: ReturnType<typeof useSummarizeDocument>['data'];
  preConsultationBrief: ReturnType<typeof useCreatePreConsultationBrief>['data'];
  queuePriority: ReturnType<typeof usePrioritizeInbox>['data'];
  reviewResult: ReturnType<typeof useReviewAiSuggestion>['data'];
}) => {
  if (documentSummary) {
    return (
      <div className='space-y-4 text-sm'>
        <div className='rounded-lg border border-border bg-card p-4'>
          <div className='flex items-center gap-2 font-medium'>
            <Sparkles className='size-4 text-primary' />
            AI suggestion needs review
          </div>
          <p className='mt-2 text-pretty text-muted-foreground'>{documentSummary.output.summary}</p>
        </div>
        {documentSummary.output.keyFindings.length > 0 ? (
          <div className='rounded-lg border border-border bg-card p-4'>
            <div className='text-xs font-medium uppercase text-muted-foreground'>Key findings</div>
            <ul className='mt-2 list-disc space-y-1 pl-4 text-muted-foreground'>
              {documentSummary.output.keyFindings.slice(0, 6).map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <DetailBlock
          label='Suggestion status'
          value={documentSummary.suggestion?.status ?? 'NEEDS_REVIEW'}
        />
        <DetailBlock
          label='Evidence handling'
          value='Only accepted suggestions should become AI_OUTPUT evidence. The source document remains the clinical source of truth.'
        />
        <AiReviewSavedState reviewResult={reviewResult} />
      </div>
    );
  }

  if (preConsultationBrief) {
    const output = preConsultationBrief.output;
    const recentTimeline = Array.isArray(output.recentTimeline) ? output.recentTimeline : [];
    const openQuestions = Array.isArray(output.openQuestions) ? output.openQuestions : [];
    const safetySignals = Array.isArray(output.safetySignals) ? output.safetySignals : [];
    const missingInformation = Array.isArray(output.missingInformation) ? output.missingInformation : [];

    return (
      <div className='space-y-4 text-sm'>
        <div className='rounded-lg border border-border bg-card p-4'>
          <div className='flex items-center gap-2 font-medium'>
            <Sparkles className='size-4 text-primary' />
            Appointment brief needs review
          </div>
          <p className='mt-2 text-pretty text-muted-foreground'>
            {typeof output.brief === 'string' ? output.brief : preConsultationBrief.suggestion?.summary}
          </p>
        </div>
        <AiListBlock title='Recent context' items={recentTimeline} />
        <AiListBlock title='Questions for the visit' items={openQuestions} />
        <AiListBlock title='Safety signals' items={safetySignals} />
        <AiListBlock title='Missing information' items={missingInformation} />
        <DetailBlock
          label='Human review boundary'
          value='The brief can help preparation, but it does not create a diagnosis, treatment order, prescription, or final clinical decision.'
        />
        <AiReviewSavedState reviewResult={reviewResult} />
      </div>
    );
  }

  if (queuePriority) {
    return (
      <div className='space-y-4 text-sm'>
        <div className='rounded-lg border border-border bg-card p-4'>
          <div className='flex items-center gap-2 font-medium'>
            <Sparkles className='size-4 text-primary' />
            AI queue priority suggestion
          </div>
          <p className='mt-2 text-muted-foreground'>{queuePriority.suggestion?.summary}</p>
          <p className='mt-2'>{queuePriority.suggestion?.recommendation}</p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <Badge variant='outline'>Needs human review</Badge>
            <Badge variant='secondary'>
              {queuePriority.output.priority ? String(queuePriority.output.priority).toLowerCase() : 'priority suggested'}
            </Badge>
          </div>
        </div>
        <DetailBlock
          label='Workflow guardrail'
          value='This can reorder attention, but it does not complete clinical or operational work automatically.'
        />
        <AiReviewSavedState reviewResult={reviewResult} />
      </div>
    );
  }

  return <div className='text-sm text-muted-foreground'>No AI suggestion is ready for review yet.</div>;
};

const AiListBlock = ({ title, items }: { title: string; items: unknown[] }) =>
  items.length > 0 ? (
    <div className='rounded-lg border border-border bg-card p-4'>
      <div className='text-xs font-medium uppercase text-muted-foreground'>{title}</div>
      <ul className='mt-2 list-disc space-y-1 pl-4 text-muted-foreground'>
        {items.slice(0, 6).map((item, index) => (
          <li key={`${title}-${index}`}>{String(item)}</li>
        ))}
      </ul>
    </div>
  ) : null;

const AiReviewSavedState = ({ reviewResult }: { reviewResult: ReturnType<typeof useReviewAiSuggestion>['data'] }) =>
  reviewResult ? (
    <div className='rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground'>
      Review saved as {reviewResult.suggestion?.status?.toLowerCase()}.{' '}
      {reviewResult.outputEvidenceNode
        ? 'An AI output evidence node was created.'
        : 'No AI output evidence node was created.'}
    </div>
  ) : null;
