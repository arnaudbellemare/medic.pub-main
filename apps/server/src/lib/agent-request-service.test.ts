import { hashManifest } from './agent-request-service';
import { describe, expect, it } from 'vitest';

describe('agent request manifests', () => {
  it('produces stable hashes independent of object key order', () => {
    expect(hashManifest({ patient: 'p1', facts: { b: 2, a: 1 } })).toBe(
      hashManifest({ facts: { a: 1, b: 2 }, patient: 'p1' })
    );
    expect(hashManifest({ patient: 'p2' })).not.toBe(hashManifest({ patient: 'p1' }));
  });
});
