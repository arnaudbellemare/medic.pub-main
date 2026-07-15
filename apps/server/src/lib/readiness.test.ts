import { evaluateReadiness } from './readiness';
import { describe, expect, it } from 'vitest';

describe('service readiness', () => {
  it('is ready only when every dependency responds', async () => {
    const result = await evaluateReadiness([
      { name: 'database', run: async () => undefined },
      { name: 'objectStorage', run: async () => undefined }
    ]);

    expect(result).toEqual({
      ok: true,
      checks: [
        { name: 'database', ok: true },
        { name: 'objectStorage', ok: true }
      ]
    });
  });

  it('fails closed without exposing dependency errors', async () => {
    const result = await evaluateReadiness([
      { name: 'database', run: async () => undefined },
      { name: 'objectStorage', run: async () => Promise.reject(new Error('secret endpoint details')) }
    ]);

    expect(result.ok).toBe(false);
    expect(result.checks).toContainEqual({ name: 'objectStorage', ok: false });
    expect(JSON.stringify(result)).not.toContain('secret endpoint details');
  });
});
