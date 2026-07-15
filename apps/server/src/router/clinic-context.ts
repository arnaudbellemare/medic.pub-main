import { resolveSelectedClinicContext } from '../lib/clinic-context';
import { o } from '../lib/orpc';
import { authMiddleware } from '../middlewares/auth-middleware';
import { ORPCError } from '@orpc/server';
import { db, history, userClinicContext } from '@repo/database';
import { z } from 'zod';

const list = o.use(authMiddleware).handler(async ({ context }) => {
  return resolveSelectedClinicContext(context.session.user.id);
});

const select = o
  .use(authMiddleware)
  .input(
    z.object({
      organizationId: z.string().uuid(),
      clinicId: z.string().uuid(),
      locationId: z.string().uuid().nullable().optional()
    })
  )
  .handler(async ({ input, context }) => {
    const selection = await resolveSelectedClinicContext(context.session.user.id);
    const authorized = selection.contexts.find(
      (candidate) =>
        candidate.organizationId === input.organizationId &&
        candidate.clinicId === input.clinicId
    );
    if (!authorized) {
      throw new ORPCError('FORBIDDEN', { message: 'The selected clinic is not assigned to this user.' });
    }
    if (input.locationId && !authorized.locations.some((location) => location.id === input.locationId)) {
      throw new ORPCError('FORBIDDEN', { message: 'The selected location is not assigned to this user.' });
    }

    const now = new Date().toISOString();
    const [saved] = await db
      .insert(userClinicContext)
      .values({
        userId: context.session.user.id,
        organizationId: input.organizationId,
        clinicId: input.clinicId,
        locationId: input.locationId ?? null,
        selectedAt: now
      })
      .onConflictDoUpdate({
        target: userClinicContext.userId,
        set: {
          organizationId: input.organizationId,
          clinicId: input.clinicId,
          locationId: input.locationId ?? null,
          selectedAt: now,
          updatedAt: now,
          deletedAt: null
        }
      })
      .returning();

    await db.insert(history).values({
      userId: context.session.user.id,
      action: 'OTHER',
      resourceType: 'OTHER',
      accessSource: 'WEB_APP',
      organizationId: input.organizationId,
      clinicId: input.clinicId,
      description: `Selected clinic context ${input.clinicId}${input.locationId ? ` at location ${input.locationId}` : ''}`,
      changes: { clinicContextSelected: true, locationId: input.locationId ?? null },
      success: true
    });

    return { ...authorized, locationId: saved?.locationId ?? null };
  });

export const clinicContextRouter = { list, select };
