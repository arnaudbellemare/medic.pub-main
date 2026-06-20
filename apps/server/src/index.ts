import app from './app';
import env from './env';
import { serve } from '@hono/node-server';

const port = env.SERVER_PORT;
// eslint-disable-next-line no-console
console.log(`Server is running on port http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
  hostname: '0.0.0.0'
});
