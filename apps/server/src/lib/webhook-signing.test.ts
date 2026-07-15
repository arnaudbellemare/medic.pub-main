import { signWebhookPayload, verifyWebhookSignature } from './webhook-signing';
import { describe, expect, it } from 'vitest';

describe('webhook signing', () => {
  it('signs timestamped payloads and rejects tampering', () => {
    const signature = signWebhookPayload('secret', '1720612800', '{"event":"workflow.completed"}');
    expect(verifyWebhookSignature('secret', '1720612800', '{"event":"workflow.completed"}', signature)).toBe(true);
    expect(verifyWebhookSignature('secret', '1720612800', '{"event":"workflow.blocked"}', signature)).toBe(false);
  });
});
