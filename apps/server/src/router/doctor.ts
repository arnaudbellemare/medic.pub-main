import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq } from '@repo/database';
import { doctor, insertDoctorSchema, updateDoctorSchema } from '@repo/database';
import { z } from 'zod';

const createDoctorInputSchema = insertDoctorSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateDoctorInputSchema = updateDoctorSchema.omit({
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const create = o
  .use(profileMiddleware)
  .input(createDoctorInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.doctorAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to create doctors' });
    }

    const [newDoctor] = await db
      .insert(doctor)
      .values({
        ...input,
        profileId: context.profile.id
      })
      .returning();

    if (!newDoctor) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create doctor' });
    }

    // Tracker la création du médecin
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'DOCTOR',
      resourceId: newDoctor.id,
      changes: input
    });

    return newDoctor;
  });

const update = o
  .use(profileMiddleware)
  .input(updateDoctorInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.doctorAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to update doctors' });
    }

    const { id, ...updates } = input;

    const [updatedDoctor] = await db
      .update(doctor)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(doctor.id, id), eq(doctor.profileId, context.profile.id)))
      .returning();

    if (!updatedDoctor) {
      throw new ORPCError('NOT_FOUND', { message: 'Doctor not found' });
    }

    // Tracker la modification du médecin
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'DOCTOR',
      resourceId: id,
      changes: updates
    });

    return updatedDoctor;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.doctorAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to delete doctors' });
    }

    const [deletedDoctor] = await db
      .delete(doctor)
      .where(and(eq(doctor.id, input.id), eq(doctor.profileId, context.profile.id)))
      .returning();

    if (!deletedDoctor) {
      throw new ORPCError('NOT_FOUND', { message: 'Doctor not found' });
    }

    // Tracker la suppression du médecin
    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'DOCTOR',
      resourceId: input.id
    });

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.doctorAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get doctors' });
    }

    const foundDoctor = await db.query.doctor.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundDoctor) {
      throw new ORPCError('NOT_FOUND', { message: 'Doctor not found' });
    }

    // Tracker l'accès au médecin
    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'DOCTOR',
      resourceId: input.id
    });

    return foundDoctor;
  });

const getAll = o.use(profileMiddleware).handler(async ({ context }) => {
  if (context.member.doctorAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get doctors' });
  }

  const doctors = await db.query.doctor.findMany({
    where(fields, operators) {
      return operators.eq(fields.profileId, context.profile.id);
    },
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });

  return doctors;
});

export const doctorRouter = {
  create,
  update,
  destroy,
  getById,
  getAll
};
