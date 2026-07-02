'use client';

import { useCurrentMember } from '../member/use-current-member';
import { useDeleteDocument } from './use-delete-document';
import { useDocumentTypeOptions } from './use-document-type-options';
import { DeleteConfirmationDialog } from '@/components/delete-confirmation-dialog';
import {
  MedicClinicalDetail,
  MedicExpandableToolbar,
  MedicSidePanel,
  MedicStatusBadge
} from '@/components/medic-design-system';
import { useDocuments } from '@/features/document/use-documents';
import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc, queryClient } from '@/lib/orpc';
import { useI18n } from '@/locales/client';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/solid';
import { PlusIcon } from '@heroicons/react/24/solid';
import type { Document } from '@repo/database/schema';
import { Button } from '@repo/ui/components/button';
import { FileSystemBlock } from '@repo/ui/components/blocks/file-system-block';
import type { FileSystemItem } from '@repo/ui/components/file-system';
import { H3 } from '@repo/ui/components/typography';
import { ClipboardCheck, FileText, Filter, FlaskConical, Pill } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

const reviewTypes = new Set(['LAB_RESULT', 'PRESCRIPTION', 'OTHER', 'REFERRALS']);
const clinicalTypes = new Set([
  'DISCHARGE_SUMMARY',
  'MEDICAL_HISTORY',
  'PROGRESS_NOTES',
  'DIAGNOSES',
  'OPERATIVE_REPORTS',
  'ADMISSION_NOTES',
  'CLINICAL_NOTES',
  'ALLERGIES',
  'FAMILY_HISTORY',
  'TREATMENT_HISTORY'
]);
const medicationTypes = new Set(['PRESCRIPTION', 'MEDICATION_RECORDS']);
const adminTypes = new Set([
  'INSURANCE',
  'CONSENT_FORMS',
  'FINANCIAL_INFORMATION',
  'IDENTIFICATION_INFORMATION',
  'PATIENT_EOBS',
  'REFERRALS',
  'ADMINISTRATIVE_RECORDS',
  'PATIENT_INFORMATION_FORM',
  'ADVANCE_DIRECTIVES'
]);

const getDocumentFolderId = (type: string) => {
  if (type === 'LAB_RESULT') return 'laboratoires-diagnostics';
  if (medicationTypes.has(type)) return 'medication';
  if (adminTypes.has(type)) return 'administratif';
  if (clinicalTypes.has(type)) return 'dossier-clinique';
  return 'dossier-clinique';
};

const getFileName = (path?: string | null) => {
  if (!path) return null;
  return path.split('/').filter(Boolean).at(-1) ?? path;
};

const getFileExtension = (path?: string | null) => {
  const fileName = getFileName(path);
  const extension = fileName?.split('.').at(-1);
  return extension && extension !== fileName ? extension.toUpperCase() : null;
};

const getContentType = (path?: string | null) => {
  const extension = getFileExtension(path)?.toLowerCase();

  if (extension === 'pdf') return 'application/pdf';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'heic') return 'image/heic';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'csv') return 'text/csv';
  if (extension === 'xml') return 'application/xml';
  if (extension === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (extension === 'xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (extension === 'dcm') return 'application/dicom';
  if (extension === 'hl7') return 'text/hl7';
  return undefined;
};

const getContentTypeLabel = (contentType?: string) => {
  if (!contentType) return null;
  if (contentType === 'application/pdf') return 'PDF';
  if (contentType.startsWith('image/')) return 'Image';
  if (contentType === 'text/csv') return 'CSV';
  if (contentType === 'application/xml') return 'XML';
  if (contentType.includes('wordprocessingml')) return 'DOCX';
  if (contentType.includes('spreadsheetml')) return 'XLSX';
  if (contentType === 'application/dicom') return 'DICOM';
  if (contentType === 'text/hl7') return 'HL7';
  return contentType;
};

type DocumentSourceView = 'ALL' | 'CLINIC_UPLOAD' | 'PATIENT_UPLOAD' | 'DEVICE_IMPORT';

const getDocumentSource = (document: Document): Exclude<DocumentSourceView, 'ALL'> => {
  if ('source' in document && document.source) {
    return document.source === 'SYSTEM_ARCHIVE' ? 'CLINIC_UPLOAD' : document.source;
  }

  if (document.path.startsWith('patient/') || document.path.includes('/patient-')) {
    return 'PATIENT_UPLOAD';
  }

  if (document.path.startsWith('device/') || document.path.includes('device-import')) {
    return 'DEVICE_IMPORT';
  }

  return 'CLINIC_UPLOAD';
};

export const DocumentListPage = () => {
  const t = useI18n();
  const documentsQuery = useDocuments();
  const deleteDocumentMutation = useDeleteDocument();
  const currentMemberQuery = useCurrentMember();
  const typeOptions = useDocumentTypeOptions();
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [sourceView, setSourceView] = useState<DocumentSourceView>('ALL');
  const isDemo = isDemoSessionActive();

  const sortedDocuments = useMemo(
    () =>
      (documentsQuery.data ?? [])
        .slice()
        .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()),
    [documentsQuery.data]
  );

  const sourceCounts = useMemo(
    () =>
      sortedDocuments.reduce(
        (counts, document) => {
          const source = getDocumentSource(document);
          counts.ALL += 1;
          counts[source] += 1;
          return counts;
        },
        {
          ALL: 0,
          CLINIC_UPLOAD: 0,
          PATIENT_UPLOAD: 0,
          DEVICE_IMPORT: 0
        } satisfies Record<DocumentSourceView, number>
      ),
    [sortedDocuments]
  );

  const visibleDocuments = useMemo(
    () =>
      sourceView === 'ALL'
        ? sortedDocuments
        : sortedDocuments.filter((document) => getDocumentSource(document) === sourceView),
    [sortedDocuments, sourceView]
  );

  const documentsById = useMemo(() => new Map(visibleDocuments.map((document) => [document.id, document])), [visibleDocuments]);

  const documentPathToId = useMemo(
    (): Map<string, string> =>
      new Map<string, string>(
        visibleDocuments.map((document) => {
          const folder = getDocumentFolderId(document.type);
          const fileName = getFileName(document.path) ?? `${document.title}.pdf`;
          return [`${folder}/${fileName}`, document.id] as const;
        })
      ),
    [visibleDocuments]
  );

  const selectedDocument = selectedPath ? documentsById.get(documentPathToId.get(selectedPath) ?? '') : undefined;
  const isPatientRole = currentMemberQuery.data?.clinicRole === 'PATIENT';
  const canWriteDocuments = currentMemberQuery.data?.documentAccessLevel === 'WRITE';
  const canModifySelectedDocument =
    Boolean(selectedDocument) &&
    canWriteDocuments &&
    (!isPatientRole || getDocumentSource(selectedDocument!) === 'PATIENT_UPLOAD');

  const items = useMemo<FileSystemItem[]>(
    () => [
      {
        kind: 'folder',
        path: 'dossier-clinique/',
        name: t('document.workspace.folders.clinical'),
        hasChildren: true
      },
      {
        kind: 'folder',
        path: 'laboratoires-diagnostics/',
        name: t('document.workspace.folders.labs'),
        hasChildren: true
      },
      {
        kind: 'folder',
        path: 'medication/',
        name: t('document.workspace.folders.medication'),
        hasChildren: true
      },
      {
        kind: 'folder',
        path: 'administratif/',
        name: t('document.workspace.folders.admin'),
        hasChildren: true
      },
      ...visibleDocuments.map((document) => {
        const folder = getDocumentFolderId(document.type);
        const fileName = getFileName(document.path) ?? `${document.title}.pdf`;
        const contentType = getContentType(document.path);
        const contentTypeLabel = getContentTypeLabel(contentType);
        const typeLabel = typeOptions.find((option) => option.value === document.type)?.label ?? document.type;
        const source = getDocumentSource(document);

        return {
          kind: 'file',
          path: `${folder}/${fileName}`,
          key: document.path,
          name: document.title,
          contentType,
          createdAt: document.createdAt ?? undefined,
          updatedAt: document.updatedAt ?? undefined,
          metadata: {
            type: typeLabel,
            source:
              source === 'PATIENT_UPLOAD'
                ? t('document.workspace.sources.patient')
                : source === 'DEVICE_IMPORT'
                  ? t('document.workspace.sources.device')
                  : t('document.workspace.sources.clinic'),
            ...(contentTypeLabel ? { format: contentTypeLabel } : {}),
            status: reviewTypes.has(document.type)
              ? t('document.workspace.status.needsReview')
              : t('document.workspace.status.filed')
          }
        } satisfies FileSystemItem;
      })
    ],
    [visibleDocuments, t, typeOptions]
  );

  const sourceViews = useMemo(
    () => [
      {
        key: 'ALL' as const,
        label: t('document.workspace.sourceViews.all'),
        count: sourceCounts.ALL
      },
      {
        key: 'CLINIC_UPLOAD' as const,
        label: t('document.workspace.sourceViews.clinic'),
        count: sourceCounts.CLINIC_UPLOAD
      },
      {
        key: 'PATIENT_UPLOAD' as const,
        label:
          currentMemberQuery.data?.clinicRole === 'PATIENT'
            ? t('document.workspace.sourceViews.myUploads')
            : t('document.workspace.sourceViews.patient'),
        count: sourceCounts.PATIENT_UPLOAD
      },
      {
        key: 'DEVICE_IMPORT' as const,
        label: t('document.workspace.sourceViews.device'),
        count: sourceCounts.DEVICE_IMPORT
      }
    ],
    [currentMemberQuery.data?.clinicRole, sourceCounts, t]
  );

  const getFileUrl = useCallback(
    async (file: Extract<FileSystemItem, { kind: 'file' }>) => {
      const key = file.key ?? file.path;

      if (isDemo && (key.startsWith('demo-') || key.startsWith('demo/'))) {
        return `/${key.replace('demo/', 'demo-')}`;
      }

      try {
        const result = await queryClient.fetchQuery(
          orpc.file.getOne.queryOptions({
            input: { key }
          })
        );

        return result.url;
      } catch (error) {
        toast.error('Unable to open this file. Check access permissions or storage configuration.');
        throw error;
      }
    },
    [isDemo]
  );

  return (
    <>
      <div className='mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div>
          <H3>{t('document.title')}</H3>
          <p className='mt-2 max-w-3xl text-sm text-muted-foreground'>{t('document.workspace.subtitle')}</p>
        </div>
        <div className='flex flex-wrap gap-2'>
          {selectedDocument ? (
            <Button type='button' variant='outline' onClick={() => setDetailOpen(true)}>
              <FileText className='h-4 w-4' />
              Review selected
            </Button>
          ) : null}
          {canWriteDocuments ? (
            <Button asChild>
              <Link href='/documents/create'>
                <PlusIcon className='h-4 w-4' />
                {t('document.addButton')}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <DocumentOcrSnapshot />

      <MedicExpandableToolbar
        className='mb-3'
        title='Document filters'
        summary={<span>{sourceViews.find((view) => view.key === sourceView)?.label} view</span>}
        actions={<MedicStatusBadge icon={Filter}>{visibleDocuments.length} files</MedicStatusBadge>}
      >
        <div className='flex flex-wrap items-center gap-1'>
          {sourceViews.map((view) => {
            const active = sourceView === view.key;

            return (
              <button
                key={view.key}
                type='button'
                aria-pressed={active}
                className={`flex min-h-9 items-center gap-2 rounded-md px-3 text-sm transition-colors ${
                  active ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:bg-card/70 hover:text-foreground'
                }`}
                onClick={() => {
                  setSourceView(view.key);
                  setSelectedPath(null);
                  setDetailOpen(false);
                }}
              >
                <span className='font-medium'>{view.label}</span>
                <span className='rounded bg-background px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground'>
                  {view.count}
                </span>
              </button>
            );
          })}
        </div>
      </MedicExpandableToolbar>

      <div className='mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground shadow-sm'>
        <span className='mr-1 font-medium text-foreground'>File type legend</span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='size-2 rounded-full bg-sky-500' />
          Clinical record
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='size-2 rounded-full bg-violet-500' />
          Lab / diagnosis
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='size-2 rounded-full bg-emerald-500' />
          Medication
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='size-2 rounded-full bg-amber-500' />
          Admin / insurance
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <span className='size-2 rounded-full bg-slate-400' />
          Other
        </span>
      </div>

      <FileSystemBlock
        items={items}
        title={t('document.title')}
        defaultView='icons'
        className='h-[720px]'
        onSelectionChange={(item) => {
          const path = item?.kind === 'file' ? item.path : null;
          setSelectedPath(path);
          setDetailOpen(Boolean(path));
        }}
        getFileUrl={getFileUrl}
        renderFilePreview={(file) => (
          <div className='flex h-full min-h-28 flex-col items-center justify-center rounded-md border border-dashed border-border bg-card p-4 text-center text-xs text-muted-foreground'>
            <FileText className='mb-2 size-6' />
            {file.metadata?.format ?? file.metadata?.type ?? file.contentType ?? file.name}
          </div>
        )}
      />
      <MedicSidePanel
        open={detailOpen && Boolean(selectedDocument)}
        onOpenChange={setDetailOpen}
        title={selectedDocument?.title ?? 'Document preview'}
        description='Review source, type, ownership, and available document actions.'
        footer={
          selectedDocument ? (
            <div className='grid gap-2'>
              {canModifySelectedDocument ? (
                <>
                  <Button asChild variant='secondary' className='w-full justify-start'>
                    <Link href={`/documents/${selectedDocument.id}`}>
                      <PencilIcon className='h-4 w-4' />
                      {t('document.list.actions.edit')}
                    </Link>
                  </Button>
                  <Button variant='outline' className='w-full justify-start' onClick={() => setDeleteTarget(selectedDocument)}>
                    <TrashIcon className='h-4 w-4 text-secondary' />
                    {t('document.list.actions.delete')}
                  </Button>
                </>
              ) : (
                <div className='rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground'>
                  This document is read-only for your current role or source ownership.
                </div>
              )}
            </div>
          ) : null
        }
      >
        {selectedDocument ? (
          <div className='space-y-4'>
            <div className='rounded-lg border border-dashed border-border bg-card p-5 text-center'>
              <FileText className='mx-auto size-8 text-muted-foreground' />
              <div className='mt-3 text-sm font-medium'>{getFileName(selectedDocument.path) ?? selectedDocument.title}</div>
              <div className='mt-1 text-xs text-muted-foreground'>
                {getContentTypeLabel(getContentType(selectedDocument.path)) ?? selectedDocument.type}
              </div>
            </div>
            <div className='flex flex-wrap gap-2'>
              <MedicStatusBadge>
                {typeOptions.find((option) => option.value === selectedDocument.type)?.label ?? selectedDocument.type}
              </MedicStatusBadge>
              <MedicStatusBadge>
                {sourceViews.find((view) => view.key === getDocumentSource(selectedDocument))?.label ?? getDocumentSource(selectedDocument)}
              </MedicStatusBadge>
            </div>
            <MedicClinicalDetail label='Description' value={selectedDocument.description} />
            <MedicClinicalDetail label='Storage key' value={selectedDocument.path} />
            <MedicClinicalDetail label='Created' value={selectedDocument.createdAt ? new Date(selectedDocument.createdAt).toLocaleString() : '-'} />
            <MedicClinicalDetail label='Status' value={reviewTypes.has(selectedDocument.type) ? t('document.workspace.status.needsReview') : t('document.workspace.status.filed')} />
          </div>
        ) : null}
      </MedicSidePanel>
      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        title={t('document.confirmDelete')}
        description='This removes the document entry for the current patient profile. Confirm only if the file was added by mistake or should no longer be available.'
        confirmLabel={t('document.list.actions.delete')}
        isPending={deleteDocumentMutation.isPending}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget?.id) return;
          deleteDocumentMutation.mutate({ id: deleteTarget.id });
          setDeleteTarget(null);
        }}
      />
    </>
  );
};

const DocumentOcrSnapshot = () => (
  <section className='mb-4 rounded-lg border border-border bg-card p-4 shadow-sm'>
    <div className='rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-primary'>
      <div className='flex items-start gap-2'>
        <ClipboardCheck className='mt-0.5 size-4 shrink-0' />
        <span>
          Automatic OCR + AI reads and classifies documents as prescriptions, results, reports, or certificates, then
          pre-fills key data for medical-team validation.
        </span>
      </div>
    </div>
    <div className='mt-5 flex items-center gap-2'>
      <FileText className='size-4 text-primary' />
      <h2 className='font-semibold tracking-tight'>Recent documents</h2>
    </div>
    <div className='mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
      {[
        { title: 'Pulmonology report', date: '12/05/2025', icon: ClipboardCheck },
        { title: 'Blood panel', date: '12/05/2025', icon: FlaskConical },
        { title: 'Prescription', date: '12/05/2025', icon: Pill },
        { title: 'Chest X-ray', date: '05/03/2024', icon: FileText },
        { title: 'Certificate', date: '03/02/2025', icon: FileText },
        { title: 'Vaccination card', date: 'Imported (OCR)', icon: ClipboardCheck }
      ].map((document) => {
        const Icon = document.icon;
        return (
          <div key={document.title} className='rounded-lg border border-border bg-muted/15 p-4'>
            <Icon className='size-5 text-primary' />
            <div className='mt-4 font-semibold'>{document.title}</div>
            <div className='mt-1 text-sm text-muted-foreground'>{document.date}</div>
          </div>
        );
      })}
    </div>
  </section>
);
