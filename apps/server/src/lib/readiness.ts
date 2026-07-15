import { checkObjectStorageReadiness } from './s3';
import { db, sql } from '@repo/database';

export type ReadinessCheck = {
  name: 'database' | 'objectStorage';
  ok: boolean;
};

const withTimeout = async (operation: Promise<unknown>, timeoutMs: number) => {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      operation,
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Readiness check timed out')), timeoutMs);
      })
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
};

export const evaluateReadiness = async (
  checks: Array<{ name: ReadinessCheck['name']; run: () => Promise<unknown> }>,
  timeoutMs = 3_000
) => {
  const results = await Promise.all(
    checks.map(async ({ name, run }): Promise<ReadinessCheck> => {
      try {
        await withTimeout(run(), timeoutMs);
        return { name, ok: true };
      } catch {
        return { name, ok: false };
      }
    })
  );

  return { ok: results.every((check) => check.ok), checks: results };
};

export const getServiceReadiness = () =>
  evaluateReadiness([
    { name: 'database', run: () => db.execute(sql`select 1`) },
    { name: 'objectStorage', run: checkObjectStorageReadiness }
  ]);
