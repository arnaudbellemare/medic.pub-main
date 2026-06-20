import { z } from 'zod';

export const workerJobKindSchema = z.enum([
  'AI_DOCUMENT_SUMMARY',
  'AUDIT_EXPORT_ARCHIVE',
  'DEVICE_IMPORT_PARSE',
  'MALWARE_SCAN_CALLBACK',
  'NOTIFICATION_DELIVERY',
  'OCR_DOCUMENT',
  'WEARABLE_SYNC'
]);

export const workerJobSchema = z.object({
  id: z.string().uuid(),
  kind: workerJobKindSchema,
  profileId: z.string().uuid().optional(),
  organizationId: z.string().uuid().optional().nullable(),
  clinicId: z.string().uuid().optional().nullable(),
  requestedBy: z.string().optional().nullable(),
  payload: z.record(z.string(), z.unknown()).default({}),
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
  WEARABLE_SYNC: { queue: 'wearables', maxRuntimeMs: 300_000, retryLimit: 3 }
};

