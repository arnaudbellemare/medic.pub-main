import { describe, expect, it, vi } from 'vitest';
import { getFailureDisposition, retryDelayMs, workerJobSchema } from './job-contracts';

describe('worker retry contract', () => {
  it('parses operational jobs with bounded retry metadata', () => {
    const job = workerJobSchema.parse({
      id: '4eb4fd99-35e4-4a94-bd73-4d9250ae786d', kind: 'WEBHOOK_DELIVERY', payload: {}
    });
    expect(job.attempt).toBe(1);
    expect(getFailureDisposition(job).status).toBe('RETRYING');
  });

  it('dead-letters exhausted and non-retryable failures', () => {
    const exhausted = workerJobSchema.parse({
      id: '4eb4fd99-35e4-4a94-bd73-4d9250ae786d', kind: 'PATIENT_CONTEXT_REFRESH',
      payload: {}, attempt: 3, maxAttempts: 3
    });
    expect(getFailureDisposition(exhausted).status).toBe('DEAD_LETTER');
    expect(getFailureDisposition({ ...exhausted, attempt: 1 }, false).status).toBe('DEAD_LETTER');
  });

  it('caps exponential backoff', () => {
    vi.useFakeTimers();
    expect(retryDelayMs(1)).toBe(5_000);
    expect(retryDelayMs(99)).toBe(900_000);
    vi.useRealTimers();
  });
});
