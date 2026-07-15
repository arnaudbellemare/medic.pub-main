import { observeEvent } from '../lib/observability';
import { getOperationalReadiness } from '../lib/operations/operational-readiness';
import { getPatientContext } from '../lib/patient-context';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { db, patientContextSnapshot } from '@repo/database';
import { criticalWorkerQueues, getFailureDisposition, workerJobSchema, type WorkerJob } from './job-contracts';
import {
  claimOperationalJob, completeOperationalJob, enqueueWorkflowDueScans, failOperationalJob
} from './operational-job-store';

type WorkerHandler = (job: WorkerJob) => Promise<void>;

const handlers: Record<WorkerJob['kind'], WorkerHandler> = {
  AI_DOCUMENT_SUMMARY: async () => {
    observeEvent('worker.job.started', { kind: 'AI_DOCUMENT_SUMMARY', mode: 'scaffold' });
  },
  AUDIT_EXPORT_ARCHIVE: async () => {
    observeEvent('worker.job.started', { kind: 'AUDIT_EXPORT_ARCHIVE', mode: 'scaffold' });
  },
  DEVICE_IMPORT_PARSE: async () => {
    observeEvent('worker.job.started', { kind: 'DEVICE_IMPORT_PARSE', mode: 'scaffold' });
  },
  MALWARE_SCAN_CALLBACK: async () => {
    observeEvent('worker.job.started', { kind: 'MALWARE_SCAN_CALLBACK', mode: 'scaffold' });
  },
  NOTIFICATION_DELIVERY: async () => {
    observeEvent('worker.job.started', { kind: 'NOTIFICATION_DELIVERY', mode: 'scaffold' });
  },
  OCR_DOCUMENT: async () => {
    observeEvent('worker.job.started', { kind: 'OCR_DOCUMENT', mode: 'scaffold' });
  },
  PATIENT_CONTEXT_REFRESH: async (job) => {
    if (!job.organizationId || !job.clinicId || !job.profileId) {
      throw new NonRetryableWorkerError('Patient context refresh requires organization, clinic and profile scope.');
    }
    const snapshot = await getPatientContext({
      scope: { organizationId: job.organizationId, clinicId: job.clinicId }, profileId: job.profileId
    });
    const snapshotHash = createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
    await db.insert(patientContextSnapshot).values({
      organizationId: job.organizationId, clinicId: job.clinicId, profileId: job.profileId,
      anchorType: snapshot.anchor.type, anchorId: snapshot.anchor.id, asOf: snapshot.generatedAt,
      sourceWatermark: snapshot.sourceWatermark, snapshotHash, snapshot,
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString()
    }).onConflictDoNothing();
  },
  WEARABLE_SYNC: async () => {
    observeEvent('worker.job.started', { kind: 'WEARABLE_SYNC', mode: 'scaffold' });
  },
  WEBHOOK_DELIVERY: async () => {
    throw new NonRetryableWorkerError('Webhook transport is disabled until the approved secret resolver and egress adapter are configured.');
  },
  WORKFLOW_DUE_SCAN: async (job) => {
    if (!job.organizationId || !job.clinicId) {
      throw new NonRetryableWorkerError('Workflow due scan requires organization and clinic scope.');
    }
    const readiness = await getOperationalReadiness({ organizationId: job.organizationId, clinicId: job.clinicId });
    observeEvent('operational.readiness', {
      organizationId: job.organizationId, clinicId: job.clinicId, status: readiness.status,
      overdueWorkflowSteps: readiness.metrics.overdueWorkflowSteps,
      overdueWorkflowTasks: readiness.metrics.overdueWorkflowTasks
    }, readiness.status === 'CRITICAL' ? 'error' : readiness.status === 'DEGRADED' ? 'warn' : 'info');
  }
};

export const processWorkerJob = async (rawJob: unknown) => {
  const job = workerJobSchema.parse(rawJob);
  const queueConfig = criticalWorkerQueues[job.kind];
  const startedAt = Date.now();

  observeEvent('worker.job.started', {
    jobId: job.id,
    kind: job.kind,
      queue: queueConfig.queue,
      profileId: job.profileId,
      attempt: job.attempt,
      traceId: job.traceId
  });

  try {
    await handlers[job.kind](job);
    observeEvent('worker.job.completed', {
      jobId: job.id,
      kind: job.kind,
      queue: queueConfig.queue,
      durationMs: Date.now() - startedAt
    });
  } catch (error) {
    const disposition = getFailureDisposition(job, !(error instanceof NonRetryableWorkerError));
    observeEvent(
      'worker.job.failed',
      {
        jobId: job.id,
        kind: job.kind,
        queue: queueConfig.queue,
        durationMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'unknown',
        disposition: disposition.status,
        nextAttemptAt: disposition.nextAttemptAt,
        traceId: job.traceId
      },
      'error'
    );
    observeEvent(disposition.status === 'DEAD_LETTER' ? 'queue.dead_letter' : 'queue.retry_scheduled', {
      jobId: job.id,
      kind: job.kind,
      queue: queueConfig.queue,
      attempt: job.attempt,
      nextAttemptAt: disposition.nextAttemptAt,
      traceId: job.traceId
    }, disposition.status === 'DEAD_LETTER' ? 'error' : 'warn');
    throw error;
  }
};

export const startWorker = async () => {
  observeEvent('queue.backlog', {
    mode: 'scaffold',
    ai: 0,
    documents: 0,
    deviceImports: 0,
    wearables: 0,
    audit: 0,
    notifications: 0
  });
  let nextDueScanAt = 0;
  for (;;) {
    try {
      if (Date.now() >= nextDueScanAt) {
        const clinicsScheduled = await enqueueWorkflowDueScans();
        observeEvent('queue.backlog', { queue: 'workflow-timers', clinicsScheduled });
        nextDueScanAt = Date.now() + 60_000;
      }
      const processed = await processNextOperationalJob();
      if (!processed) await delay(5_000);
    } catch (error) {
      observeEvent('worker.job.failed', {
        kind: 'OPERATIONAL_DISPATCH', error: error instanceof Error ? error.message : 'unknown'
      }, 'error');
      await delay(5_000);
    }
  }
};

export const processNextOperationalJob = async () => {
  const job = await claimOperationalJob();
  if (!job) return false;
  try {
    await processWorkerJob(job);
    await completeOperationalJob(job.id);
  } catch (error) {
    await failOperationalJob(job, error, !(error instanceof NonRetryableWorkerError));
  }
  return true;
};

export class NonRetryableWorkerError extends Error {}

void startWorker();
