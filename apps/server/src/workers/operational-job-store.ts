import { clinic, db, eq, operationalJob, sql } from '@repo/database';
import { getFailureDisposition, workerJobSchema, type WorkerJob } from './job-contracts';

type ClaimedRow = Record<string, unknown>;

export const enqueueOperationalJob = async (input: {
  kind: 'WORKFLOW_DUE_SCAN' | 'WEBHOOK_DELIVERY' | 'PATIENT_CONTEXT_REFRESH';
  deduplicationKey: string;
  organizationId?: string;
  clinicId?: string;
  payload?: Record<string, unknown>;
  maxAttempts?: number;
  traceId?: string;
}) => {
  const [created] = await db.insert(operationalJob).values({
    kind: input.kind, deduplicationKey: input.deduplicationKey,
    organizationId: input.organizationId, clinicId: input.clinicId,
    payload: input.payload ?? {}, maxAttempts: input.maxAttempts ?? 5, traceId: input.traceId
  }).onConflictDoNothing().returning();
  return created ?? null;
};

export const enqueueWorkflowDueScans = async (at = new Date()) => {
  const activeClinics = await db.select({ id: clinic.id, organizationId: clinic.organizationId })
    .from(clinic).where(eq(clinic.status, 'ACTIVE'));
  const minuteBucket = at.toISOString().slice(0, 16);
  await Promise.all(activeClinics.filter((item) => item.organizationId).map((item) => enqueueOperationalJob({
    kind: 'WORKFLOW_DUE_SCAN', organizationId: item.organizationId!, clinicId: item.id,
    deduplicationKey: `${item.id}:${minuteBucket}`, payload: {}, maxAttempts: 3
  })));
  return activeClinics.length;
};

export const claimOperationalJob = async (): Promise<WorkerJob | null> => {
  const result = await db.execute(sql`
    WITH candidate AS (
      SELECT id FROM operational_job
      WHERE status IN ('PENDING', 'RETRYING') AND "availableAt" <= now() AND "deletedAt" IS NULL
      ORDER BY "availableAt", "createdAt"
      FOR UPDATE SKIP LOCKED LIMIT 1
    )
    UPDATE operational_job job SET
      status = 'RUNNING', "attemptCount" = job."attemptCount" + 1,
      "startedAt" = now(), "updatedAt" = now()
    FROM candidate WHERE job.id = candidate.id RETURNING job.*
  `);
  const row = result.rows[0] as ClaimedRow | undefined;
  if (!row) return null;
  const payload = typeof row.payload === 'object' && row.payload !== null ? row.payload as Record<string, unknown> : {};
  return workerJobSchema.parse({
    id: row.id,
    kind: row.kind,
    organizationId: row.organizationId,
    clinicId: row.clinicId,
    profileId: payload.profileId,
    requestedBy: payload.requestedBy,
    payload,
    attempt: row.attemptCount,
    maxAttempts: row.maxAttempts,
    traceId: row.traceId,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt
  });
};

export const completeOperationalJob = async (jobId: string) => {
  await db.update(operationalJob).set({
    status: 'COMPLETED', completedAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    lastFailureClass: null, lastFailureReason: null
  }).where(eq(operationalJob.id, jobId));
};

export const failOperationalJob = async (job: WorkerJob, error: unknown, retryable = true) => {
  const disposition = getFailureDisposition(job, retryable);
  const now = new Date().toISOString();
  await db.update(operationalJob).set({
    status: disposition.status,
    availableAt: disposition.nextAttemptAt ?? now,
    deadLetteredAt: disposition.status === 'DEAD_LETTER' ? now : null,
    lastFailureClass: error instanceof Error ? error.name : 'UnknownFailure',
    lastFailureReason: error instanceof Error ? error.message.slice(0, 2000) : 'Unknown worker failure',
    updatedAt: now
  }).where(eq(operationalJob.id, job.id));
  return disposition;
};
