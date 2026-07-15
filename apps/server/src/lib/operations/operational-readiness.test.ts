import { describe, expect, it } from 'vitest';
import { evaluateOperationalReadiness, type ReadinessMetrics } from './operational-readiness';

const empty: ReadinessMetrics = {
  overdueWorkflowSteps: 0, overdueWorkflowTasks: 0, webhookBacklog: 0, webhookDeadLetters: 0,
  failedAgentRequests24h: 0, tenantPolicyDenials24h: 0, expiredContextSnapshots: 0,
  retryingOperationalJobs: 0, deadLetterOperationalJobs: 0
};

describe('operational readiness', () => {
  it('is ready only when every monitored queue and failure signal is clear', () => {
    expect(evaluateOperationalReadiness(empty).status).toBe('READY');
    expect(evaluateOperationalReadiness({ ...empty, webhookBacklog: 2 }).status).toBe('DEGRADED');
  });

  it('treats dead letters as a critical release signal', () => {
    const result = evaluateOperationalReadiness({ ...empty, deadLetterOperationalJobs: 1 });
    expect(result.status).toBe('CRITICAL');
    expect(result.signals.find((signal) => signal.key === 'deadLetterOperationalJobs')?.status).toBe('CRITICAL');
  });
});
