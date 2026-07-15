import { resolveSelectedClinicContext } from '../lib/clinic-context';
import { o } from '../lib/orpc';
import { ORPCError } from '@orpc/server';

export const clinicContextMiddleware = o.middleware(async ({ context, next }) => {
  if (!context.session?.user) throw new ORPCError('UNAUTHORIZED', { message: 'Authentication required.' });

  const selection = await resolveSelectedClinicContext(context.session.user.id);
  if (!selection.current) {
    throw new ORPCError('FORBIDDEN', { message: 'No authorized clinic context is available.' });
  }

  return next({
    context: {
      ...context,
      tenant: {
        organizationId: selection.current.organizationId,
        clinicId: selection.current.clinicId
      },
      clinicContext: selection.current
    }
  });
});
