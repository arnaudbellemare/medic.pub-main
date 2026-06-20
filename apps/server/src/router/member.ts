import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq } from '@repo/database';
import { accessLevelEnum, clinicRoleEnum, insertMemberSchema, member, relationTypeEnum } from '@repo/database';
import { z } from 'zod';

const updateMemberInputSchema = z.object({
  id: z.string().uuid(),
  clinicRole: z.enum(clinicRoleEnum.enumValues).optional(),
  documentAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  doctorAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  diagnosisAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  appointmentAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  profileAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  historyAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  memberAccessLevel: z.enum(accessLevelEnum.enumValues).optional(),
  relationType: z.enum(relationTypeEnum.enumValues).optional()
});

const createMemberInputSchema = insertMemberSchema.omit({
  id: true,
  profileId: true,
  organizationId: true,
  clinicId: true,
  invitationId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const assertNotLastAdmin = async (profileId: string, memberId: string) => {
  const targetMember = await db.query.member.findFirst({
    where: and(eq(member.id, memberId), eq(member.profileId, profileId))
  });

  if (!targetMember) {
    throw new ORPCError('NOT_FOUND', { message: 'Member not found' });
  }

  if (targetMember.clinicRole !== 'ADMIN') {
    return targetMember;
  }

  const adminMembers = await db.query.member.findMany({
    where: and(eq(member.profileId, profileId), eq(member.clinicRole, 'ADMIN'))
  });

  if (adminMembers.length <= 1) {
    throw new ORPCError('BAD_REQUEST', { message: 'Cannot remove the last admin from a profile' });
  }

  return targetMember;
};

const create = o
  .use(profileMiddleware)
  .input(createMemberInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.memberAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to create members' });
    }

    const existingMember = await db.query.member.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.userId, input.userId), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (existingMember) {
      throw new ORPCError('BAD_REQUEST', { message: 'Member already exists' });
    }

    const [newMember] = await db
      .insert(member)
      .values({
        ...input,
        organizationId: context.tenant.organizationId,
        clinicId: context.tenant.clinicId,
        profileId: context.profile.id
      })
      .returning();

    if (!newMember) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create member' });
    }

    // Tracker la création du member
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'MEMBER',
      resourceId: newMember.id,
      changes: input
    });

    return newMember;
  });

const update = o
  .use(profileMiddleware)
  .input(updateMemberInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.memberAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to update members' });
    }

    const { id, ...updates } = input;

    if (updates.clinicRole && updates.clinicRole !== 'ADMIN') {
      await assertNotLastAdmin(context.profile.id, id);
    }

    const [updatedMember] = await db
      .update(member)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(member.id, id), eq(member.profileId, context.profile.id)))
      .returning();

    if (!updatedMember) {
      throw new ORPCError('NOT_FOUND', { message: 'Member not found' });
    }

    // Tracker la modification du member
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'MEMBER',
      resourceId: id,
      changes: updates
    });

    return updatedMember;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    if (context.member.memberAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to delete members' });
    }

    await assertNotLastAdmin(context.profile.id, input.id);

    const [deletedMember] = await db
      .delete(member)
      .where(and(eq(member.id, input.id), eq(member.profileId, context.profile.id)))
      .returning();

    if (!deletedMember) {
      throw new ORPCError('NOT_FOUND', { message: 'Member not found' });
    }

    // Tracker la suppression du member
    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'MEMBER',
      resourceId: input.id
    });

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.memberAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get members' });
    }

    const foundMember = await db.query.member.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundMember) {
      throw new ORPCError('NOT_FOUND', { message: 'Member not found' });
    }

    // Tracker l'accès au member
    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'MEMBER',
      resourceId: input.id
    });

    return foundMember;
  });

const getAll = o.use(profileMiddleware).handler(async ({ context }) => {
  if (context.member.memberAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get members' });
  }

  const members = await db.query.member.findMany({
    where(fields, operators) {
      return operators.eq(fields.profileId, context.profile.id);
    },
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });

  return members;
});

const getCurrentMember = o.use(profileMiddleware).handler(async ({ context }) => {
  return context.member;
});

export const memberRouter = {
  create,
  update,
  destroy,
  getById,
  getAll,
  getCurrentMember
};
