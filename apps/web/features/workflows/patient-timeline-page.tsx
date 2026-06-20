'use client';

import { useAppointments } from '../appointment/use-appointments';
import { useClinicalSessions } from '../clinical-session/use-clinical-sessions';
import { useDeviceImports } from '../device/use-device-imports';
import { useDocuments } from '../document/use-documents';
import { useHistories } from '../history/use-histories';
import { useProfileDiagnoses } from '../profile-diagnosis/use-profile-diagnoses';
import {
  MedicClinicalDetail,
  MedicPanel,
  MedicStatusBadge,
  MedicWorklistRow
} from '@/components/medic-design-system';
import { Button } from '@repo/ui/components/button';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { H2 } from '@repo/ui/components/typography';
import { format } from 'date-fns';
import { Activity, Calendar, ClipboardCheck, ExternalLink, FileText, History, RadioTower, ShieldCheck, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type TimelineItem = {
  id: string;
  date: string | null | undefined;
  title: string;
  detail: string;
  type: string;
  category: 'clinical' | 'audit';
  href?: string;
  source: string;
  decision: string;
  evidence: string;
};

type TimelineView = 'clinical' | 'audit' | 'all';

const timestampValue = (date?: string | null) => {
  if (!date) return 0;
  const value = new Date(date).getTime();
  return Number.isNaN(value) ? 0 : value;
};

const formatTimelineDate = (date?: string | null) => {
  const value = timestampValue(date);
  return value ? format(new Date(value), 'dd/MM/yyyy HH:mm') : '-';
};

export const PatientTimelinePage = () => {
  const documentsQuery = useDocuments();
  const appointmentsQuery = useAppointments();
  const diagnosesQuery = useProfileDiagnoses();
  const sessionsQuery = useClinicalSessions();
  const deviceImportsQuery = useDeviceImports();
  const historiesQuery = useHistories();
  const [view, setView] = useState<TimelineView>('clinical');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const isLoading =
    documentsQuery.isFetching ||
    appointmentsQuery.isFetching ||
    diagnosesQuery.isFetching ||
    sessionsQuery.isFetching ||
    deviceImportsQuery.isFetching ||
    historiesQuery.isFetching;

  const items: TimelineItem[] = [
    ...(documentsQuery.data ?? []).map((document) => ({
      id: document.id,
      date: document.timestamp ?? document.createdAt,
      title: document.title,
      detail: document.description || document.type,
      type: 'Document',
      category: 'clinical' as const,
      href: `/documents/${document.id}`,
      source: document.path || document.type,
      decision: 'Available in patient documents',
      evidence: document.description || document.title
    })),
    ...(appointmentsQuery.data ?? []).map((appointment) => ({
      id: appointment.id,
      date: appointment.startDate ?? appointment.createdAt,
      title: appointment.title,
      detail: `${appointment.type} · ${appointment.status}`,
      type: 'Appointment',
      category: 'clinical' as const,
      href: `/medical-data/appointments/${appointment.id}`,
      source: appointment.location || 'Clinic schedule',
      decision: appointment.status,
      evidence: appointment.notes || appointment.description || appointment.type
    })),
    ...(diagnosesQuery.data ?? []).map((diagnosis) => ({
      id: diagnosis.id,
      date: diagnosis.createdAt,
      title: diagnosis.diagnosis?.name ?? 'Diagnosis',
      detail: `${diagnosis.status} · ${diagnosis.severity}`,
      type: 'Diagnosis',
      category: 'clinical' as const,
      href: `/medical-data/diagnosis/${diagnosis.id}`,
      source: diagnosis.diagnosedBy || diagnosis.diagnosis?.codingSystem || 'Clinical problem list',
      decision: diagnosis.status ?? 'Recorded',
      evidence: diagnosis.personalSymptoms || diagnosis.treatment || diagnosis.notes || diagnosis.severity || 'No details provided'
    })),
    ...(sessionsQuery.data ?? []).map((session) => ({
      id: session.id,
      date: session.createdAt,
      title: session.title,
      detail: `${session.specialty} · ${session.status}`,
      type: 'Consultation',
      category: 'clinical' as const,
      href: '/medical-data/consultations',
      source: session.linkedDocumentId ? 'Linked clinical document' : 'Clinical session',
      decision: session.status,
      evidence: session.assessment || session.reasonForVisit || session.treatmentPlan || 'Session has no written summary yet'
    })),
    ...(deviceImportsQuery.data ?? []).map((deviceImport) => ({
      id: deviceImport.id,
      date: deviceImport.receivedAt ?? deviceImport.createdAt,
      title: deviceImport.sourceFilename ?? 'Device import',
      detail: `${deviceImport.sourceProtocol} · ${deviceImport.status}`,
      type: 'Device',
      category: 'clinical' as const,
      href: '/medical-data/device-imports',
      source: deviceImport.sourceFilename ?? deviceImport.sourceProtocol,
      decision: deviceImport.status,
      evidence:
        deviceImport.errorMessage ||
        deviceImport.patientIdentifier ||
        (deviceImport.importedDocumentId ? 'Raw export linked to patient document' : 'Raw export needs source document review')
    })),
    ...(historiesQuery.data ?? []).slice(0, 20).map((history) => ({
      id: history.id,
      date: history.timestamp,
      title: `${history.action} ${history.resourceType}`,
      detail: history.success ? 'Completed' : (history.failureReason ?? 'Failed'),
      type: 'Audit',
      category: 'audit' as const,
      source: history.ip || history.userAgent || 'Access history',
      decision: history.success ? 'Allowed' : 'Failed',
      evidence: history.failureReason ?? `${history.resourceType} ${history.resourceId ?? ''}`.trim()
    }))
  ].sort((a, b) => timestampValue(b.date) - timestampValue(a.date));

  const filteredItems = items.filter((item) => view === 'all' || item.category === view);
  const selectedItem = filteredItems.find((item) => item.id === selectedId) ?? filteredItems[0] ?? null;
  const clinicalCount = items.filter((item) => item.category === 'clinical').length;
  const auditCount = items.filter((item) => item.category === 'audit').length;

  const iconFor = (type: string) => {
    if (type === 'Document') return <FileText className='h-4 w-4' />;
    if (type === 'Appointment') return <Calendar className='h-4 w-4' />;
    if (type === 'Diagnosis') return <Activity className='h-4 w-4' />;
    if (type === 'Consultation') return <Stethoscope className='h-4 w-4' />;
    if (type === 'Audit') return <History className='h-4 w-4' />;
    return <ClipboardCheck className='h-4 w-4' />;
  };

  if (isLoading) {
    return (
      <div className='flex h-full items-center justify-center'>
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <div>
          <H2>Patient timeline</H2>
          <p className='mt-2 text-sm text-muted-foreground'>
            Clinical events are separated from audit events so the care story stays readable.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button asChild variant='secondary'>
            <Link href='/medical-data/consultations'>New consultation</Link>
          </Button>
          <Button asChild variant='outline'>
            <Link href='/medical-data/device-imports'>Review imports</Link>
          </Button>
        </div>
      </div>

      <div className='flex flex-wrap gap-2'>
        {[
          { key: 'clinical' as const, label: 'Clinical', count: clinicalCount },
          { key: 'audit' as const, label: 'Audit', count: auditCount },
          { key: 'all' as const, label: 'All', count: items.length }
        ].map((item) => (
          <Button
            key={item.key}
            type='button'
            size='sm'
            variant={view === item.key ? 'default' : 'outline'}
            aria-pressed={view === item.key}
            onClick={() => setView(item.key)}
          >
            {item.label}
            <span className='tabular-nums opacity-70'>{item.count}</span>
          </Button>
        ))}
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]'>
        <MedicPanel className='overflow-hidden'>
          <div className='border-b border-border p-4'>
            <div className='flex items-center justify-between gap-3'>
              <div className='font-medium'>Evidence timeline</div>
              <MedicStatusBadge>{filteredItems.length} events</MedicStatusBadge>
            </div>
          </div>
          {filteredItems.length === 0 ? (
            <div className='p-8 text-sm text-muted-foreground'>
              <div>No timeline events yet. Start by adding a document, import, appointment, or consultation.</div>
              <div className='mt-4 flex flex-wrap gap-2'>
                <Button asChild size='sm' variant='outline'>
                  <Link href='/documents/create'>Upload document</Link>
                </Button>
                <Button asChild size='sm' variant='outline'>
                  <Link href='/medical-data/consultations'>Open consultations</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div>
              {filteredItems.map((item) => (
                <MedicWorklistRow
                  key={`${item.type}-${item.id}`}
                  selected={selectedItem?.id === item.id}
                  onClick={() => setSelectedId(item.id)}
                  className='grid gap-3 p-3 md:grid-cols-[126px_minmax(0,1fr)_84px] md:items-center'
                >
                  <div className='text-xs tabular-nums text-muted-foreground md:text-sm'>{formatTimelineDate(item.date)}</div>
                  <div className='min-w-0'>
                    <div className='flex min-w-0 items-center gap-2'>
                      <span className='flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground'>
                        {iconFor(item.type)}
                      </span>
                      <div className='min-w-0'>
                        <div className='flex min-w-0 items-center gap-2'>
                          <span className='truncate font-medium'>{item.title}</span>
                          <MedicStatusBadge className='hidden shrink-0 sm:inline-flex'>{item.type}</MedicStatusBadge>
                        </div>
                        <p className='mt-0.5 truncate text-sm text-muted-foreground'>{item.detail}</p>
                      </div>
                    </div>
                  </div>
                  {item.href && (
                    <span className='flex items-center justify-start gap-1 text-sm font-medium text-primary md:justify-end'>
                      Inspect
                      <ExternalLink className='size-3.5' />
                    </span>
                  )}
                </MedicWorklistRow>
              ))}
            </div>
          )}
        </MedicPanel>

        <aside className='space-y-4'>
          <MedicPanel className='p-4'>
            <div className='flex items-center gap-2 text-base font-semibold'>
              <ShieldCheck className='size-4' />
              Event evidence
            </div>
            {selectedItem ? (
              <div className='mt-4 space-y-4'>
                <div>
                  <div className='text-lg font-semibold leading-tight text-balance'>{selectedItem.title}</div>
                  <div className='mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
                    <span>{formatTimelineDate(selectedItem.date)}</span>
                    <MedicStatusBadge>{selectedItem.type}</MedicStatusBadge>
                  </div>
                </div>

                <MedicClinicalDetail label='Source artifact' value={selectedItem.source} />
                <MedicClinicalDetail label='Clinical or access decision' value={selectedItem.decision} />
                <MedicClinicalDetail label='Evidence summary' value={selectedItem.evidence} />

                <div className='rounded-lg border border-border bg-muted/25 p-3 text-sm'>
                  <div className='flex items-center gap-2 font-medium'>
                    <RadioTower className='size-4 text-primary' />
                    Audit link
                  </div>
                  <p className='mt-1 text-muted-foreground'>
                    This event should remain connected to the source file, actor, timestamp, and resulting clinical action.
                  </p>
                </div>

                {selectedItem.href && (
                  <Button asChild className='w-full justify-start'>
                    <Link href={selectedItem.href}>
                      <ExternalLink className='size-4' />
                      Open source
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <p className='mt-4 text-sm text-muted-foreground'>Select a timeline event to inspect its evidence.</p>
            )}
          </MedicPanel>
        </aside>
      </div>
    </div>
  );
};
