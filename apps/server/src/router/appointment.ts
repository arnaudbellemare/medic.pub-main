import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq } from '@repo/database';
import { appointment, insertAppointmentSchema, updateAppointmentSchema } from '@repo/database';
import { z } from 'zod';

const createAppointmentInputSchema = insertAppointmentSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateAppointmentInputSchema = updateAppointmentSchema.omit({
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const create = o
  .use(profileMiddleware)
  .input(createAppointmentInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.appointmentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to create appointments' });
    }

    const [newAppointment] = await db
      .insert(appointment)
      .values({
        ...input,
        profileId: context.profile.id
      })
      .returning();

    if (!newAppointment) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create appointment' });
    }

    // Tracker la création du rendez-vous
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'APPOINTMENT',
      resourceId: newAppointment.id,
      changes: input
    });

    return newAppointment;
  });

const update = o
  .use(profileMiddleware)
  .input(updateAppointmentInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.appointmentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to update appointments' });
    }

    const { id, ...updates } = input;

    const [updatedAppointment] = await db
      .update(appointment)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(appointment.id, id), eq(appointment.profileId, context.profile.id)))
      .returning();

    if (!updatedAppointment) {
      throw new ORPCError('NOT_FOUND', { message: 'Appointment not found' });
    }

    // Tracker la modification du rendez-vous
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'APPOINTMENT',
      resourceId: id,
      changes: updates
    });

    return updatedAppointment;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.appointmentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to delete appointments' });
    }

    const [deletedAppointment] = await db
      .delete(appointment)
      .where(and(eq(appointment.id, input.id), eq(appointment.profileId, context.profile.id)))
      .returning();

    if (!deletedAppointment) {
      throw new ORPCError('NOT_FOUND', { message: 'Appointment not found' });
    }

    // Tracker la suppression du rendez-vous
    await trackAccess({
      context: context,
      action: 'DELETE',
      resourceType: 'APPOINTMENT',
      resourceId: input.id
    });

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.appointmentAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get appointments' });
    }

    const foundAppointment = await db.query.appointment.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundAppointment) {
      throw new ORPCError('NOT_FOUND', { message: 'Appointment not found' });
    }

    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'APPOINTMENT',
      resourceId: input.id
    });

    return foundAppointment;
  });

const getAll = o.use(profileMiddleware).handler(async ({ context }) => {
  if (context.member.appointmentAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get appointments' });
  }

  const appointments = await db.query.appointment.findMany({
    where(fields, operators) {
      return operators.eq(fields.profileId, context.profile.id);
    },
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });

  return appointments;
});

export const appointmentRouter = {
  create,
  update,
  destroy,
  getById,
  getAll
};
