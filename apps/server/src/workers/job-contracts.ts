import { z } from 'zod';

export const workerJobKindSchema = z.enum([
  'AI_DOCUMENT_SUMMARY',
  'AUDIT_EXPORT_ARCHIVE',
  'DEVICE_IMPORT_PARSE',
  'MALWARE_SCAN_CALLBACK',
  'NOTIFICATION_DELIVERY',
  'OCR_DOCUMENT',
  'PATIENT_CONTEXT_REFRESH',
  'WEARABLE_SYNC',
  'WEBHOOK_DELIVERY',
  'WORKFLOW_DUE_SCAN'
]);

export const workerJobSchema = z.object({
  id: z.string().uuid(),
  kind: workerJobKindSchema,
  profileId: z.string().uuid().optional(),
  organizationId: z.string().uuid().optional().nullable(),
  clinicId: z.string().uuid().optional().nullable(),
  requestedBy: z.string().optional().nullable(),
  payload: z.record(z.string(), z.unknown()).default({}),
  attempt: z.number().int().positive().default(1),
  maxAttempts: z.number().int().positive().optional(),
  traceId: z.string().min(8).max(160).optional(),
  createdAt: z.string().datetime().default(() => new Date().toISOString())
});

export type WorkerJobKind = z.infer<typeof workerJobKindSchema>;
export type WorkerJob = z.infer<typeof workerJobSchema>;

export const criticalWorkerQueues: Record<WorkerJobKind, { queue: string; maxRuntimeMs: number; retryLimit: number }> = {
  AI_DOCUMENT_SUMMARY: { queue: 'ai', maxRuntimeMs: 120_000, retryLimit: 2 },
  AUDIT_EXPORT_ARCHIVE: { queue: 'audit', maxRuntimeMs: 300_000, retryLimit: 3 },
  DEVICE_IMPORT_PARSE: { queue: 'device-imports', maxRuntimeMs: 180_000, retryLimit: 3 },
  MALWARE_SCAN_CALLBACK: { queue: 'uploads', maxRuntimeMs: 60_000, retryLimit: 5 },
  NOTIFICATION_DELIVERY: { queue: 'notifications', maxRuntimeMs: 60_000, retryLimit: 5 },
  OCR_DOCUMENT: { queue: 'documents', maxRuntimeMs: 300_000, retryLimit: 2 },
  PATIENT_CONTEXT_REFRESH: { queue: 'patient-context', maxRuntimeMs: 120_000, retryLimit: 3 },
  WEARABLE_SYNC: { queue: 'wearables', maxRuntimeMs: 300_000, retryLimit: 3 },
  WEBHOOK_DELIVERY: { queue: 'webhooks', maxRuntimeMs: 60_000, retryLimit: 5 },
  WORKFLOW_DUE_SCAN: { queue: 'workflow-timers', maxRuntimeMs: 120_000, retryLimit: 3 }
};

export const retryDelayMs = (attempt: number) => Math.min(15 * 60_000, 5_000 * 2 ** Math.max(0, attempt - 1));

export const getFailureDisposition = (job: WorkerJob, retryable = true) => {
  const configuredMax = job.maxAttempts ?? criticalWorkerQueues[job.kind].retryLimit + 1;
  const deadLetter = !retryable || job.attempt >= configuredMax;
  return {
    status: deadLetter ? 'DEAD_LETTER' as const : 'RETRYING' as const,
    nextAttemptAt: deadLetter ? null : new Date(Date.now() + retryDelayMs(job.attempt)).toISOString(),
    maxAttempts: configuredMax
  };
};
