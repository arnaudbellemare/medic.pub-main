import {
  agentRequest,
  and,
  db,
  eq,
  inArray,
  lt,
  operationalJob,
  or,
  patientContextSnapshot,
  sql,
  webhookDelivery,
  webhookSubscription,
  workflowStepRun,
  workflowTask
} from '@repo/database';
import type { TenantScope } from '../tenant-scope';

export type ReadinessMetrics = {
  overdueWorkflowSteps: number;
  overdueWorkflowTasks: number;
  webhookBacklog: number;
  webhookDeadLetters: number;
  failedAgentRequests24h: number;
  tenantPolicyDenials24h: number;
  expiredContextSnapshots: number;
  retryingOperationalJobs: number;
  deadLetterOperationalJobs: number;
};

export type ReadinessSignal = { key: keyof ReadinessMetrics; value: number; status: 'OK' | 'WARN' | 'CRITICAL' };

const criticalWhenPositive = new Set<keyof ReadinessMetrics>([
  'webhookDeadLetters',
  'deadLetterOperationalJobs'
]);

export const evaluateOperationalReadiness = (metrics: ReadinessMetrics) => {
  const signals: ReadinessSignal[] = (Object.entries(metrics) as Array<[keyof ReadinessMetrics, number]>).map(
    ([key, value]) => ({
      key,
      value,
      status: value === 0 ? 'OK' : criticalWhenPositive.has(key) ? 'CRITICAL' : 'WARN'
    })
  );
  return {
    status: signals.some((signal) => signal.status === 'CRITICAL')
      ? 'CRITICAL' as const
      : signals.some((signal) => signal.status === 'WARN')
        ? 'DEGRADED' as const
        : 'READY' as const,
    checkedAt: new Date().toISOString(),
    metrics,
    signals
  };
};

const countValue = (rows: Array<{ count: number }>) => Number(rows[0]?.count ?? 0);

export const getOperationalReadiness = async (scope: TenantScope) => {
  const now = new Date().toISOString();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const scopeSubscription = sql`${webhookSubscription.organizationId} = ${scope.organizationId}
    AND (${webhookSubscription.clinicId} = ${scope.clinicId} OR ${webhookSubscription.clinicId} IS NULL)`;
  const scopeJob = and(
    eq(operationalJob.organizationId, scope.organizationId),
    or(eq(operationalJob.clinicId, scope.clinicId), sql`${operationalJob.clinicId} IS NULL`)
  );

  const [steps, tasks, webhookBacklog, webhookDead, failedAgents, policyDenials, expiredSnapshots, retryingJobs, deadJobs] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(workflowStepRun)
        .innerJoin(sql`workflow_run`, sql`workflow_run.id = ${workflowStepRun.workflowRunId}`)
        .where(sql`${workflowStepRun.status} IN ('READY', 'ACTIVE', 'WAITING', 'BLOCKED') AND
          ${workflowStepRun.dueAt} < ${now} AND workflow_run."organizationId" = ${scope.organizationId} AND
          workflow_run."clinicId" = ${scope.clinicId}`),
      db.select({ count: sql<number>`count(*)::int` }).from(workflowTask)
        .innerJoin(sql`workflow_run`, sql`workflow_run.id = ${workflowTask.workflowRunId}`)
        .where(sql`${workflowTask.status} IN ('OPEN', 'IN_PROGRESS', 'BLOCKED') AND
          ${workflowTask.dueAt} < ${now} AND workflow_run."organizationId" = ${scope.organizationId} AND
          workflow_run."clinicId" = ${scope.clinicId}`),
      db.select({ count: sql<number>`count(*)::int` }).from(webhookDelivery)
        .innerJoin(webhookSubscription, eq(webhookDelivery.subscriptionId, webhookSubscription.id))
        .where(and(inArray(webhookDelivery.status, ['PENDING', 'RETRYING']), scopeSubscription)),
      db.select({ count: sql<number>`count(*)::int` }).from(webhookDelivery)
        .innerJoin(webhookSubscription, eq(webhookDelivery.subscriptionId, webhookSubscription.id))
        .where(and(eq(webhookDelivery.status, 'DEAD_LETTER'), scopeSubscription)),
      db.select({ count: sql<number>`count(*)::int` }).from(agentRequest).where(and(
        eq(agentRequest.organizationId, scope.organizationId),
        or(eq(agentRequest.clinicId, scope.clinicId), sql`${agentRequest.clinicId} IS NULL`),
        eq(agentRequest.status, 'FAILED'),
        sql`${agentRequest.startedAt} >= ${dayAgo}`
      )),
      db.select({ count: sql<number>`count(*)::int` }).from(agentRequest).where(and(
        eq(agentRequest.organizationId, scope.organizationId),
        or(eq(agentRequest.clinicId, scope.clinicId), sql`${agentRequest.clinicId} IS NULL`),
        eq(agentRequest.status, 'REJECTED_BY_POLICY'),
        sql`${agentRequest.startedAt} >= ${dayAgo}`
      )),
      db.select({ count: sql<number>`count(*)::int` }).from(patientContextSnapshot).where(and(
        eq(patientContextSnapshot.organizationId, scope.organizationId),
        eq(patientContextSnapshot.clinicId, scope.clinicId),
        lt(patientContextSnapshot.expiresAt, now)
      )),
      db.select({ count: sql<number>`count(*)::int` }).from(operationalJob).where(and(
        scopeJob, eq(operationalJob.status, 'RETRYING')
      )),
      db.select({ count: sql<number>`count(*)::int` }).from(operationalJob).where(and(
        scopeJob, eq(operationalJob.status, 'DEAD_LETTER')
      ))
    ]);

  return evaluateOperationalReadiness({
    overdueWorkflowSteps: countValue(steps),
    overdueWorkflowTasks: countValue(tasks),
    webhookBacklog: countValue(webhookBacklog),
    webhookDeadLetters: countValue(webhookDead),
    failedAgentRequests24h: countValue(failedAgents),
    tenantPolicyDenials24h: countValue(policyDenials),
    expiredContextSnapshots: countValue(expiredSnapshots),
    retryingOperationalJobs: countValue(retryingJobs),
    deadLetterOperationalJobs: countValue(deadJobs)
  });
};
