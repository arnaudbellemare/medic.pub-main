import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { authMiddleware } from '../middlewares/auth-middleware';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, clinic, db, eq, isNull, or, organizationMember } from '@repo/database';
import { insertProfileSchema, member, profile, updateProfileSchema, user } from '@repo/database';
import { z } from 'zod';

const createProfileInputSchema = insertProfileSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
}).extend({
  organizationId: z.string().uuid().optional(),
  clinicId: z.string().uuid().optional()
});

const updateProfileInputSchema = updateProfileSchema.omit({
  organizationId: true,
  clinicId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const getAll = o.use(authMiddleware).handler(async ({ context }) => {
  const memberList = await db.query.member.findMany({
    where(fields, operators) {
      return operators.eq(fields.userId, context.session.user.id);
    },
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });

  if (memberList.length === 0) {
    return [];
  }

  const profilesList = await db.query.profile.findMany({
    where(fields, operators) {
      return operators.and(
        operators.inArray(
          fields.id,
          memberList.map((m) => m.profileId)
        ),
        operators.isNull(fields.deletedAt)
      );
    },
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });

  return profilesList;
});

const create = o
  .use(authMiddleware)
  .input(createProfileInputSchema)
  .handler(async ({ input, context }) => {
    const clinicAccess = await db
      .select({ clinicId: clinic.id, organizationId: clinic.organizationId })
      .from(clinic)
      .innerJoin(
        organizationMember,
        and(
          eq(organizationMember.organizationId, clinic.organizationId),
          eq(organizationMember.userId, context.session.user.id),
          isNull(organizationMember.deletedAt),
          or(isNull(organizationMember.clinicId), eq(organizationMember.clinicId, clinic.id))
        )
      )
      .where(
        and(
          input.clinicId ? eq(clinic.id, input.clinicId) : undefined,
          input.organizationId ? eq(clinic.organizationId, input.organizationId) : undefined
        )
      )
      .limit(2);

    if (clinicAccess.length !== 1) {
      throw new ORPCError('FORBIDDEN', {
        message: clinicAccess.length === 0
          ? 'You are not authorized to create patients in a clinic.'
          : 'Select one clinic before creating a patient.'
      });
    }

    const selectedClinic = clinicAccess[0]!;
    const { organizationId: _organizationId, clinicId: _clinicId, ...profileInput } = input;
    const [inserted] = await db.insert(profile).values({ ...profileInput, ...selectedClinic }).returning();

    if (!inserted) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Error while creating profile' });
    }

    await db.insert(member).values({
      profileId: inserted.id,
      organizationId: inserted.organizationId,
      clinicId: inserted.clinicId,
      userId: context.session.user.id,
      clinicRole: 'ADMIN',
      documentAccessLevel: 'WRITE',
      doctorAccessLevel: 'WRITE',
      diagnosisAccessLevel: 'WRITE',
      appointmentAccessLevel: 'WRITE',
      profileAccessLevel: 'WRITE',
      historyAccessLevel: 'WRITE',
      memberAccessLevel: 'WRITE',
      relationType: 'OWNER'
    });

    await db
      .update(user)
      .set({
        selectedProfileId: inserted.id
      })
      .where(eq(user.id, context.session.user.id));

    // Tracker la création du profil
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'PROFILE',
      resourceId: inserted.id,
      changes: input
    });

    return inserted;
  });

const getCurrentProfile = o.use(authMiddleware).handler(async ({ context }) => {
  if (!context.session.user.selectedProfileId) {
    throw new ORPCError('BAD_REQUEST', { message: 'No profile selected' });
  }

  const profileResult = await db.query.profile.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.id, context.session.user.selectedProfileId || ''),
        operators.isNull(fields.deletedAt)
      );
    }
  });

  if (!profileResult) {
    throw new ORPCError('NOT_FOUND', { message: 'Profile not found' });
  }
  return profileResult;
});

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (input.id !== context.profile.id) {
      throw new ORPCError('FORBIDDEN', { message: 'Access denied to this profile' });
    }

    const profileResult = await db.query.profile.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, context.profile.id), operators.isNull(fields.deletedAt));
      }
    });

    if (!profileResult) {
      throw new ORPCError('NOT_FOUND', { message: 'Profile not found' });
    }

    // Tracker l'accès au profil
    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'PROFILE',
      resourceId: input.id
    });

    return profileResult;
  });

const update = o
  .use(profileMiddleware)
  .input(updateProfileInputSchema.extend({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    if (context.member.profileAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to update profiles' });
    }

    const { id, ...updates } = input;

    if (Object.keys(updates).length === 0) {
      throw new ORPCError('BAD_REQUEST', { message: 'No updates provided' });
    }

    if (id !== context.profile.id) {
      throw new ORPCError('FORBIDDEN', { message: 'Access denied to this profile' });
    }

    const [updatedProfile] = await db
      .update(profile)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(profile.id, context.profile.id), isNull(profile.deletedAt)))
      .returning();

    if (!updatedProfile) {
      throw new ORPCError('NOT_FOUND', { message: 'Profile not found' });
    }

    // Tracker la modification du profil
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'PROFILE',
      resourceId: id,
      changes: updates
    });

    return updatedProfile;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.profileAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to delete profiles' });
    }

    if (input.id !== context.profile.id) {
      throw new ORPCError('FORBIDDEN', { message: 'Access denied to this profile' });
    }

    const [deletedProfile] = await db
      .update(profile)
      .set({ deletedAt: new Date().toISOString() })
      .where(and(eq(profile.id, context.profile.id), isNull(profile.deletedAt)))
      .returning();

    if (!deletedProfile) {
      throw new ORPCError('NOT_FOUND', { message: 'Profile not found' });
    }

    await db.update(user).set({ selectedProfileId: null }).where(eq(user.selectedProfileId, input.id));

    // Tracker la suppression du profil
    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'PROFILE',
      resourceId: input.id
    });

    return { success: true };
  });

const select = o
  .use(authMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    const memberData = await db.query.member.findFirst({
      where(fields, operators) {
        return operators.and(
          operators.eq(fields.userId, context.session.user.id),
          operators.eq(fields.profileId, input.id)
        );
      }
    });

    if (!memberData) {
      throw new ORPCError('FORBIDDEN', { message: 'Access denied to this profile' });
    }

    const profileResult = await db.query.profile.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.isNull(fields.deletedAt));
      }
    });

    if (!profileResult) {
      throw new ORPCError('NOT_FOUND', { message: 'Profile not found' });
    }

    await db.update(user).set({ selectedProfileId: input.id }).where(eq(user.id, context.session.user.id));

    return profileResult;
  });

export const profileRouter = {
  getAll,
  create,
  getCurrentProfile,
  getById,
  update,
  destroy,
  select
};
