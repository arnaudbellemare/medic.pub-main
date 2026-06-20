import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq } from '@repo/database';
import { insertProfileDiagnosisSchema, profileDiagnosis, updateProfileDiagnosisSchema } from '@repo/database';
import { z } from 'zod';

const createProfileDiagnosisInputSchema = insertProfileDiagnosisSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateProfileDiagnosisInputSchema = updateProfileDiagnosisSchema.omit({
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const create = o
  .use(profileMiddleware)
  .input(createProfileDiagnosisInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.diagnosisAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to create profileDiagnosiss' });
    }

    const [newProfileDiagnosis] = await db
      .insert(profileDiagnosis)
      .values({
        ...input,
        profileId: context.profile.id
      })
      .returning();

    if (!newProfileDiagnosis) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create profile diagnosis' });
    }

    // Tracker la création du diagnostic
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'DIAGNOSIS',
      resourceId: newProfileDiagnosis.id,
      changes: input
    });

    return newProfileDiagnosis;
  });

const update = o
  .use(profileMiddleware)
  .input(updateProfileDiagnosisInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.diagnosisAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to update profileDiagnosiss' });
    }

    const { id, ...updates } = input;

    const [updatedProfileDiagnosis] = await db
      .update(profileDiagnosis)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(profileDiagnosis.id, id), eq(profileDiagnosis.profileId, context.profile.id)))
      .returning();

    if (!updatedProfileDiagnosis) {
      throw new ORPCError('NOT_FOUND', { message: 'Profile diagnosis not found' });
    }

    // Tracker la modification du diagnostic
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'DIAGNOSIS',
      resourceId: id,
      changes: updates
    });

    return updatedProfileDiagnosis;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.diagnosisAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to delete profileDiagnosiss' });
    }

    const [deletedProfileDiagnosis] = await db
      .delete(profileDiagnosis)
      .where(and(eq(profileDiagnosis.id, input.id), eq(profileDiagnosis.profileId, context.profile.id)))
      .returning();

    if (!deletedProfileDiagnosis) {
      throw new ORPCError('NOT_FOUND', { message: 'Profile diagnosis not found' });
    }

    // Tracker la suppression du diagnostic
    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'DIAGNOSIS',
      resourceId: input.id
    });

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.diagnosisAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get profileDiagnosiss' });
    }

    const foundProfileDiagnosis = await db.query.profileDiagnosis.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundProfileDiagnosis) {
      throw new ORPCError('NOT_FOUND', { message: 'ProfileDiagnosis not found' });
    }

    // Tracker l'accès au diagnostic
    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'DIAGNOSIS',
      resourceId: input.id
    });

    return foundProfileDiagnosis;
  });

const getAll = o.use(profileMiddleware).handler(async ({ context }) => {
  if (context.member.diagnosisAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get profileDiagnosiss' });
  }

  const profileDiagnosiss = await db.query.profileDiagnosis.findMany({
    where(fields, operators) {
      return operators.eq(fields.profileId, context.profile.id);
    },
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });

  if (profileDiagnosiss.length === 0) {
    return [];
  }

  const diagnoses = await db.query.diagnosis.findMany({
    where(fields, operators) {
      return operators.inArray(
        fields.id,
        profileDiagnosiss.map((pd) => pd.diagnosisId)
      );
    }
  });

  return profileDiagnosiss.map((pd) => ({
    ...pd,
    diagnosis: diagnoses.find((d) => d.id === pd.diagnosisId) || null
  }));
});

export const profileDiagnosisRouter = {
  create,
  update,
  destroy,
  getById,
  getAll
};
