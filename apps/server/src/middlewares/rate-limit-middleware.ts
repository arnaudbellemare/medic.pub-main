import type { Context, Next } from 'hono';
import env from '../env';

type RateLimitOptions = {
  windowMs: number;
  maxRequests: number;
  namespace?: string;
};

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

type RateLimitStore = {
  increment: (key: string, windowMs: number, maxRequests: number) => Promise<RateLimitResult>;
};

const buckets = new Map<string, RateLimitRecord>();

const getClientKey = (context: Context) => {
  if (env.TRUST_PROXY_HEADERS !== 'true') {
    return 'direct';
  }

  const forwarded = context.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = context.req.header('x-real-ip');
  return forwarded || realIp || 'unknown';
};

const memoryStore: RateLimitStore = {
  async increment(key, windowMs, maxRequests) {
    const now = Date.now();
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      const resetAt = now + windowMs;
      buckets.set(key, { count: 1, resetAt });
      return { allowed: true, remaining: Math.max(0, maxRequests - 1), resetAt };
    }

    current.count += 1;

    return {
      allowed: current.count <= maxRequests,
      remaining: Math.max(0, maxRequests - current.count),
      resetAt: current.resetAt
    };
  }
};

const createRedisRestStore = (): RateLimitStore => ({
  async increment(key, windowMs, maxRequests) {
    const response = await fetch(`${env.REDIS_REST_URL}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.REDIS_REST_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([
        ['INCR', key],
        ['PEXPIRE', key, String(windowMs), 'NX'],
        ['PTTL', key]
      ])
    });

    if (!response.ok) {
      throw new Error(`Redis rate limit request failed with status ${response.status}`);
    }

    const results = (await response.json()) as Array<{ result?: number | string }>;
    const count = Number(results[0]?.result ?? 1);
    const ttl = Number(results[2]?.result ?? windowMs);
    const resetAt = Date.now() + (ttl > 0 ? ttl : windowMs);

    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAt
    };
  }
});

const store = env.RATE_LIMIT_STORE === 'redis' ? createRedisRestStore() : memoryStore;

export const rateLimitMiddleware =
  ({ windowMs, maxRequests, namespace = 'global' }: RateLimitOptions) =>
  async (context: Context, next: Next) => {
    const key = `rate-limit:${namespace}:${getClientKey(context)}`;

    try {
      const result = await store.increment(key, windowMs, maxRequests);
      context.header('RateLimit-Limit', String(maxRequests));
      context.header('RateLimit-Remaining', String(result.remaining));
      context.header('RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)));

      if (!result.allowed) {
        return context.json({ error: 'Too many requests' }, 429);
      }
    } catch (error) {
      if (env.NODE_ENV === 'production') {
        return context.json({ error: 'Rate limit unavailable' }, 503);
      }

      console.warn('Rate limit store failed; allowing request in non-production.', error);
    }

    await next();
  };
