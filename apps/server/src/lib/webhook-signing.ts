import { createHmac, timingSafeEqual } from 'node:crypto';

export const signWebhookPayload = (secret: string, timestamp: string, payload: string) =>
  createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');

export const verifyWebhookSignature = (secret: string, timestamp: string, payload: string, signature: string) => {
  const expected = Buffer.from(signWebhookPayload(secret, timestamp, payload), 'hex');
  const received = Buffer.from(signature, 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
};
