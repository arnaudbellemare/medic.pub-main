import { getOperationalReadiness } from '../lib/operations/operational-readiness';
import { o } from '../lib/orpc';
import { requireTenantScope } from '../lib/tenant-scope';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';

const readiness = o.use(profileMiddleware).handler(async ({ context }) => {
  if (context.member.clinicRole !== 'ADMIN') {
    throw new ORPCError('FORBIDDEN', { message: 'Clinic administrator access is required.' });
  }
  return getOperationalReadiness(requireTenantScope(context.tenant));
});

export const operationsRouter = { readiness };
