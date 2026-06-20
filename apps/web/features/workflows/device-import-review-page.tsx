'use client';

import { useDeviceImports } from '../device/use-device-imports';
import { useDeviceReviewQueue } from '../device/use-device-review-queue';
import { useDevices } from '../device/use-devices';
import { useMarkDeviceImportReviewed } from '../device/use-mark-device-import-reviewed';
import { useCurrentProfile } from '../profile/use-current-profile';
import { MedicClinicalDetail, MedicPanel, MedicStatusBadge, MedicWorklistRow } from '@/components/medic-design-system';
import { Badge, BadgeProps } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import { LoadingSpinner } from '@repo/ui/components/loading-spinner';
import { Textarea } from '@repo/ui/components/textarea';
import { H2 } from '@repo/ui/components/typography';
import { format } from 'date-fns';
import {
  CheckCircle2,
  ClipboardCheck,
  CopyX,
  FileText,
  FileWarning,
  RadioTower,
  Stethoscope,
  UserRoundCheck,
  XCircle
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type BadgeVariant = BadgeProps['variant'];

const formatImportDate = (date?: string | null) => {
  if (!date) return '-';
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '-' : format(parsedDate, 'dd/MM/yyyy HH:mm');
};

export const DeviceImportReviewPage = () => {
  const profileQuery = useCurrentProfile();
  const devicesQuery = useDevices();
  const reviewQueueQuery = useDeviceReviewQueue();
  const importsQuery = useDeviceImports();
  const markReviewed = useMarkDeviceImportReviewed();
  const [reviewReasons, setReviewReasons] = useState<Record<string, string>>({});
  const [matchedImports, setMatchedImports] = useState<Record<string, boolean>>({});
  const [selectedImportId, setSelectedImportId] = useState<string | null>(null);

  const devicesById = new Map((devicesQuery.data ?? []).map((device) => [device.id, device]));
  const reviewQueue = reviewQueueQuery.data ?? [];
  const recentImports = importsQuery.data ?? [];
  const selectedImport = reviewQueue.find((deviceImport) => deviceImport.id === selectedImportId) ?? reviewQueue[0] ?? null;
  const selectedDevice = selectedImport ? devicesById.get(selectedImport.deviceId) : null;
  const selectedReviewReason = selectedImport ? (reviewReasons[selectedImport.id] ?? '') : '';
  const selectedIsMatched = selectedImport
    ? (matchedImports[selectedImport.id] ?? Boolean(selectedImport.matchedProfileId))
    : false;
  const selectedIsLinked = Boolean(selectedImport?.importedDocumentId);
  const selectedCanApprove = Boolean(selectedImport && selectedIsMatched && selectedIsLinked);
  const profileName = profileQuery.data
    ? `${profileQuery.data.firstName} ${profileQuery.data.lastName}`
    : 'current patient profile';

  const statusBadge = (status: string): BadgeVariant => {
    if (status === 'FAILED') return 'destructive';
    if (status === 'DUPLICATE') return 'yellow';
    if (status === 'IMPORTED' || status === 'MATCHED') return 'green';
    return 'outline';
  };

  const isLoading =
    profileQuery.isFetching || devicesQuery.isFetching || reviewQueueQuery.isFetching || importsQuery.isFetching;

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
          <H2>Device import review</H2>
          <p className='mt-2 text-sm text-muted-foreground'>
            Match raw device exports to the patient, mark duplicates, approve imports, or reject with a reason.
          </p>
        </div>
        <div className='flex gap-2'>
          <Badge variant='outline'>{devicesQuery.data?.length ?? 0} devices</Badge>
          <Badge variant={reviewQueue.length > 0 ? 'yellow' : 'green'}>{reviewQueue.length} needs review</Badge>
        </div>
      </div>

      <MedicPanel className='overflow-hidden'>
        <div className='grid min-h-[560px] 2xl:grid-cols-[minmax(0,1fr)_400px]'>
          <section className='border-b border-border 2xl:border-b-0 2xl:border-r'>
            <div className='flex flex-col gap-2 border-b border-border p-4 md:flex-row md:items-center md:justify-between'>
              <div className='font-medium'>Needs review</div>
              <div className='text-sm text-muted-foreground'>
                Match candidate: <span className='font-medium text-foreground'>{profileName}</span>
              </div>
            </div>
            {reviewQueue.length === 0 ? (
              <div className='p-6 text-sm text-muted-foreground'>
                <div>No pending imports. New PDF, CSV, XML, DICOM, or HL7 exports will appear here before they enter the patient timeline.</div>
                <div className='mt-4 flex flex-wrap gap-2'>
                  <Button asChild size='sm' variant='outline'>
                    <Link href='/documents/create'>Upload source file</Link>
                  </Button>
                  <Button asChild size='sm' variant='outline'>
                    <Link href='/medical-data/timeline'>Open timeline</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                {reviewQueue.map((deviceImport) => {
                  const device = devicesById.get(deviceImport.deviceId);
                  const isMatched = matchedImports[deviceImport.id] ?? Boolean(deviceImport.matchedProfileId);
                  const isLinked = Boolean(deviceImport.importedDocumentId);

                  return (
                    <MedicWorklistRow
                      key={deviceImport.id}
                      selected={selectedImport?.id === deviceImport.id}
                      onClick={() => setSelectedImportId(deviceImport.id)}
                      className='grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_160px] md:items-center'
                    >
                      <div className='min-w-0'>
                        <div className='flex min-w-0 items-center gap-2'>
                          <span className='flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-primary'>
                            <RadioTower className='size-4' />
                          </span>
                          <span className='truncate font-medium'>{deviceImport.sourceFilename ?? 'Unnamed import'}</span>
                          <MedicStatusBadge className='shrink-0'>{deviceImport.sourceProtocol}</MedicStatusBadge>
                        </div>
                        <div className='mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground'>
                          <span className='max-w-48 truncate'>Device: {device?.name ?? deviceImport.deviceId}</span>
                          <span className='truncate'>Patient ID: {deviceImport.patientIdentifier ?? '-'}</span>
                          <span className='tabular-nums'>Received: {formatImportDate(deviceImport.receivedAt)}</span>
                        </div>
                        {deviceImport.errorMessage && (
                          <p className='mt-2 flex items-center gap-2 text-sm text-red-600'>
                            <FileWarning className='h-4 w-4' />
                            {deviceImport.errorMessage}
                          </p>
                        )}
                      </div>
                      <div className='flex flex-wrap gap-2 md:justify-end'>
                        <MedicStatusBadge variant='yellow'>{deviceImport.status}</MedicStatusBadge>
                        <span className='inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/25 px-2 py-1 text-xs font-medium'>
                          {isMatched && <CheckCircle2 className='size-3.5 text-green-600' />}
                          {isMatched ? 'Matched' : 'Match needed'}
                        </span>
                        <span className='inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/25 px-2 py-1 text-xs font-medium'>
                          {isLinked && <CheckCircle2 className='size-3.5 text-green-600' />}
                          {isLinked ? 'Source linked' : 'Source needed'}
                        </span>
                      </div>
                    </MedicWorklistRow>
                  );
                })}
              </div>
            )}
          </section>

          <aside className='bg-muted/10 p-4'>
            {selectedImport ? (
              <div className='space-y-4'>
                <div>
                  <div className='flex items-center gap-2 text-base font-semibold'>
                    <FileText className='size-4' />
                    Source preview
                  </div>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    Inspect the raw export, confirm patient match, then approve or reject the import.
                  </p>
                </div>

                <div className='rounded-lg border border-dashed border-border bg-card p-4 text-sm'>
                  <div className='font-medium'>{selectedImport.sourceFilename ?? 'Unnamed source file'}</div>
                  <div className='mt-2 grid gap-2 text-muted-foreground'>
                    <span>Protocol: {selectedImport.sourceProtocol}</span>
                    <span>Patient identifier: {selectedImport.patientIdentifier ?? '-'}</span>
                    <span>Received: {formatImportDate(selectedImport.receivedAt)}</span>
                  </div>
                </div>

                <MedicClinicalDetail label='Device' value={selectedDevice?.name ?? selectedImport.deviceId} />
                <MedicClinicalDetail label='Matched patient' value={selectedIsMatched ? profileName : 'Not confirmed'} />
                <MedicClinicalDetail
                  label='Source document'
                  value={selectedImport.importedDocumentId ? 'Linked to document library' : 'Raw file not attached yet'}
                />

                <div className='grid gap-2 rounded-lg border border-border bg-card p-3 text-sm'>
                  <div className='flex items-center gap-2 font-medium'>
                    1. Match patient
                    {selectedIsMatched && <CheckCircle2 className='h-4 w-4 text-green-600' />}
                  </div>
                  <div className='flex items-center gap-2 font-medium'>
                    2. Link source
                    {selectedIsLinked && <CheckCircle2 className='h-4 w-4 text-green-600' />}
                  </div>
                  <div className='flex items-center gap-2 font-medium'>3. Approve import</div>
                </div>

                <div className='grid grid-cols-2 gap-2'>
                  <Button asChild variant='outline' size='sm'>
                    <Link href={selectedImport.importedDocumentId ? `/documents/${selectedImport.importedDocumentId}` : '/documents/create'}>
                      <FileText className='h-4 w-4' />
                      {selectedImport.importedDocumentId ? 'Open file' : 'Attach file'}
                    </Link>
                  </Button>
                  <Button asChild variant='outline' size='sm'>
                    <Link href='/medical-data/consultations'>
                      <Stethoscope className='h-4 w-4' />
                      Consultation
                    </Link>
                  </Button>
                </div>

                <Button
                  className='w-full justify-start'
                  disabled={markReviewed.isPending}
                  variant={selectedIsMatched ? 'secondary' : 'default'}
                  onClick={() => setMatchedImports((current) => ({ ...current, [selectedImport.id]: true }))}
                >
                  {selectedIsMatched ? <CheckCircle2 className='h-4 w-4' /> : <UserRoundCheck className='h-4 w-4' />}
                  {selectedIsMatched ? 'Patient matched' : 'Match to current patient'}
                </Button>
                <Button
                  className='w-full justify-start'
                  variant='secondary'
                  disabled={markReviewed.isPending || !selectedCanApprove}
                  onClick={() =>
                    markReviewed.mutate({
                      id: selectedImport.id,
                      status: 'IMPORTED',
                      matchedProfileId: profileQuery.data?.id,
                      importedDocumentId: selectedImport.importedDocumentId ?? undefined
                    })
                  }
                >
                  <ClipboardCheck className='h-4 w-4' />
                  Approve import
                </Button>
                <Button
                  className='w-full justify-start'
                  variant='outline'
                  disabled={markReviewed.isPending}
                  onClick={() =>
                    markReviewed.mutate({
                      id: selectedImport.id,
                      status: 'DUPLICATE',
                      errorMessage: selectedReviewReason || 'Marked duplicate during manual review'
                    })
                  }
                >
                  <CopyX className='h-4 w-4' />
                  Mark duplicate
                </Button>
                <Textarea
                  aria-label={`Review reason for ${selectedImport.sourceFilename ?? selectedImport.id}`}
                  className='min-h-20'
                  placeholder='Failure, duplicate, or review note'
                  value={selectedReviewReason}
                  onChange={(event) =>
                    setReviewReasons((current) => ({ ...current, [selectedImport.id]: event.target.value }))
                  }
                />
                <Button
                  className='w-full justify-start'
                  variant='outline'
                  disabled={markReviewed.isPending || !selectedReviewReason.trim()}
                  onClick={() =>
                    markReviewed.mutate({
                      id: selectedImport.id,
                      status: 'FAILED',
                      errorMessage: selectedReviewReason.trim()
                    })
                  }
                >
                  <XCircle className='h-4 w-4' />
                  Reject with reason
                </Button>
              </div>
            ) : (
              <div className='flex h-full items-center justify-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>
                Select an import to inspect its source, extracted identifiers, and review actions.
              </div>
            )}
          </aside>
        </div>
      </MedicPanel>

      <div className='grid gap-4 lg:grid-cols-2'>
        <Card className='rounded-lg shadow-none'>
          <CardHeader>
            <CardTitle className='text-base'>Registered devices</CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            {(devicesQuery.data ?? []).length > 0 ? (
              (devicesQuery.data ?? []).map((device) => (
                <div
                  key={device.id}
                  className='flex items-center justify-between rounded-lg border border-border bg-muted/25 p-3 text-sm'
                >
                  <div>
                    <div className='font-medium'>{device.name}</div>
                    <div className='text-muted-foreground'>
                      {[device.manufacturer, device.model, device.department].filter(Boolean).join(' · ') || 'No details'}
                    </div>
                  </div>
                  <Badge variant='outline'>{device.status}</Badge>
                </div>
              ))
            ) : (
              <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
                No devices registered yet. Add real device examples after collecting on-site export samples.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className='rounded-lg shadow-none'>
          <CardHeader>
            <CardTitle className='text-base'>Recent import outcomes</CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            {recentImports.length > 0 ? (
              recentImports.slice(0, 8).map((deviceImport) => (
                <div
                  key={deviceImport.id}
                  className='flex items-center justify-between rounded-lg border border-border bg-muted/25 p-3 text-sm'
                >
                  <div>
                    <div className='font-medium'>{deviceImport.sourceFilename ?? deviceImport.sourceProtocol}</div>
                    <div className='text-muted-foreground'>
                      {deviceImport.patientIdentifier ?? 'No patient identifier'}
                    </div>
                  </div>
                  <Badge variant={statusBadge(deviceImport.status)}>{deviceImport.status}</Badge>
                </div>
              ))
            ) : (
              <div className='rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground'>
                No import outcomes yet. Reviewed imports will appear here with match and approval status.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
