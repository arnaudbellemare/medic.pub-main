import { auth } from './lib/auth';
import { createContext } from './lib/context';
import createApp from './lib/create-app';
import { trackFailedRequest } from './lib/history-tracker';
import { getTrustedOrigins } from './lib/http-origins';
import { observeDuration, observeEvent } from './lib/observability';
import { getServiceReadiness } from './lib/readiness';
import env from './env';
import { rateLimitMiddleware } from './middlewares/rate-limit-middleware';
import { appRouter } from './router';
import { serveStatic } from '@hono/node-server/serve-static';
import { RPCHandler } from '@orpc/server/fetch';
import { cors } from 'hono/cors';

const app = createApp();
const handler = new RPCHandler(appRouter);

app.use(
  '*',
  async (c, next) => {
    const startedAt = Date.now();

    try {
      await next();
      observeDuration('api.request', startedAt, {
        method: c.req.method,
        path: c.req.path,
        status: c.res.status
      });
    } catch (error) {
      observeEvent(
        'api.error',
        {
          method: c.req.method,
          path: c.req.path,
          error: error instanceof Error ? error.message : 'unknown'
        },
        'error'
      );
      throw error;
    }
  }
);

app.use(
  '*',
  cors({
    origin: getTrustedOrigins(),
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    exposeHeaders: ['Content-Length'],
    maxAge: 600,
    credentials: true
  })
);

app.get('/health', (c) =>
  c.json({
    ok: true,
    service: 'medicpub-api',
    timestamp: new Date().toISOString()
  })
);

app.get('/ready', async (c) => {
  const readiness = await getServiceReadiness();
  return c.json(
    {
      ...readiness,
      service: 'medicpub-api',
      timestamp: new Date().toISOString()
    },
    readiness.ok ? 200 : 503
  );
});

app.use(
  '/api/v1/*',
  rateLimitMiddleware({
    namespace: 'api',
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS
  })
);

app.use(
  '/auth/*',
  rateLimitMiddleware({
    namespace: 'auth',
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
    maxRequests: env.AUTH_RATE_LIMIT_MAX_REQUESTS
  })
);

app.use(
  '/static/*',
  serveStatic({
    root: './src/'
  })
);

app.on(['POST', 'GET', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'], '/auth/*', async (c) => {
  return await auth.handler(c.req.raw);
});

app.doc('/doc', {
  openapi: '3.0.0',
  info: {
    version: '0.0.1',
    title: 'Medic.pub API'
  }
});

app.use('/api/v1/*', async (c, next) => {
  const context = await createContext({ context: c });
  const { matched, response } = await handler.handle(c.req.raw, {
    prefix: '/api/v1',
    context: context
  });

  if (matched) {
    if (response.status >= 400) {
      await trackFailedRequest({
        context,
        request: c.req.raw,
        status: response.status
      });
    }

    return c.newResponse(response.body, response);
  }
  await next();
});

export default app;
