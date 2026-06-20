import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { adminMiddleware } from '../middlewares/admin-middleware';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { db } from '@repo/database';
import { z } from 'zod';

const getById = o
  .use(adminMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input }) => {
    const foundUser = await db.query.user.findFirst({
      where(fields, operators) {
        return operators.eq(fields.id, input.id);
      }
    });

    if (!foundUser) {
      throw new ORPCError('NOT_FOUND', { message: 'User not found' });
    }

    return foundUser;
  });

const getAll = o
  .use(adminMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input }) => {
    const { limit, offset } = paginationFields(input);
    const users = await db.query.user.findMany({
      limit,
      offset,
      orderBy: (fields, { desc }) => desc(fields.createdAt)
    });
    return users;
  });

const getCurrentUsersByCurrentProfile = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ context, input }) => {
    if (context.member.memberAccessLevel === 'NONE' && context.member.historyAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get profile users' });
    }

    const { limit, offset } = paginationFields(input);
    const members = await db.query.member.findMany({
      where: (fields, { eq }) => eq(fields.profileId, context.profile.id),
      limit,
      offset,
      orderBy: (fields, { desc }) => desc(fields.createdAt)
    });

    if (members.length === 0) {
      return [];
    }

    const users = await db.query.user.findMany({
      where: (fields, { inArray }) =>
        inArray(
          fields.id,
          members.map((pu) => pu.userId)
        ),
      orderBy: (fields, { desc }) => desc(fields.createdAt)
    });

    return users;
  });

export const userRouter = {
  getById,
  getAll,
  getCurrentUsersByCurrentProfile
};
