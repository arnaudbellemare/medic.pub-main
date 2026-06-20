import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { db } from '@repo/database';
import { z } from 'zod';

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.historyAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get histories' });
    }

    const foundHistory = await db.query.history.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundHistory) {
      throw new ORPCError('NOT_FOUND', { message: 'History not found' });
    }

    return foundHistory;
  });

const getAll = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.historyAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get histories' });
    }

    const { limit, offset } = paginationFields(input);
    const histories = await db.query.history.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });

    return histories;
  });

export const historyRouter = {
  getById,
  getAll
};
