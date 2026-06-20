import { observeEvent } from '../lib/observability';
import { criticalWorkerQueues, workerJobSchema, type WorkerJob } from './job-contracts';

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
  WEARABLE_SYNC: async () => {
    observeEvent('worker.job.started', { kind: 'WEARABLE_SYNC', mode: 'scaffold' });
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
    profileId: job.profileId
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
    observeEvent(
      'worker.job.failed',
      {
        jobId: job.id,
        kind: job.kind,
        queue: queueConfig.queue,
        durationMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'unknown'
      },
      'error'
    );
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
};

void startWorker();
