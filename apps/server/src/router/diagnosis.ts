import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { adminMiddleware } from '../middlewares/admin-middleware';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq } from '@repo/database';
import { diagnosis, insertDiagnosisSchema, updateDiagnosisSchema } from '@repo/database';
import { z } from 'zod';

const createDiagnosisInputSchema = insertDiagnosisSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateDiagnosisInputSchema = updateDiagnosisSchema.omit({
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const create = o
  .use(adminMiddleware)
  .input(createDiagnosisInputSchema)
  .handler(async ({ input }) => {
    const [newDiagnosis] = await db
      .insert(diagnosis)
      .values({
        ...input
      })
      .returning();

    return newDiagnosis;
  });

const update = o
  .use(adminMiddleware)
  .input(updateDiagnosisInputSchema)
  .handler(async ({ input }) => {
    const { id, ...updates } = input;

    const [updatedDiagnosis] = await db
      .update(diagnosis)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(diagnosis.id, id)))
      .returning();

    if (!updatedDiagnosis) {
      throw new ORPCError('NOT_FOUND', { message: 'Diagnosis not found' });
    }

    return updatedDiagnosis;
  });

const destroy = o
  .use(adminMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input }) => {
    const [deletedDiagnosis] = await db.delete(diagnosis).where(and(eq(diagnosis.id, input.id))).returning();

    if (!deletedDiagnosis) {
      throw new ORPCError('NOT_FOUND', { message: 'Diagnosis not found' });
    }

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input }) => {
    const foundDiagnosis = await db.query.diagnosis.findFirst({
      where(fields, operators) {
        return operators.eq(fields.id, input.id);
      }
    });

    if (!foundDiagnosis) {
      throw new ORPCError('NOT_FOUND', { message: 'Diagnosis not found' });
    }

    return foundDiagnosis;
  });

const getAll = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input }) => {
    const { limit, offset } = paginationFields(input);
    const diagnosiss = await db.query.diagnosis.findMany({
      limit,
      offset,
      orderBy: (fields, { asc }) => asc(fields.name)
    });

    return diagnosiss;
  });

const search = o
  .use(profileMiddleware)
  .input(z.object({ query: z.string().min(1) }))
  .handler(async ({ input }) => {
    const diagnosiss = await db.query.diagnosis.findMany({
      where(fields, operators) {
        return operators.or(
          operators.ilike(fields.name, `%${input.query}%`),
          operators.ilike(fields.description, `%${input.query}%`)
        );
      },
      limit: 20,
      orderBy: (fields, { asc }) => asc(fields.name)
    });

    return diagnosiss;
  });

const bulkCreate = o
  .use(adminMiddleware)
  .input(z.array(createDiagnosisInputSchema).min(1).max(10_000))
  .handler(async ({ input }) => {
    try {
      const CHUNK_SIZE = 1000;
      const totalInserted = await db.transaction(async (tx) => {
        let inserted = 0;

        for (let i = 0; i < input.length; i += CHUNK_SIZE) {
          const chunk = input.slice(i, i + CHUNK_SIZE);
          const insertedChunk = await tx.insert(diagnosis).values(chunk).returning({
            id: diagnosis.id
          });
          inserted += insertedChunk.length;
        }

        return inserted;
      });

      return totalInserted;
    } catch (error) {
      console.error(error);
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create diagnoses' });
    }
  });

export const diagnosisRouter = {
  create,
  update,
  destroy,
  getById,
  getAll,
  search,
  bulkCreate
};
