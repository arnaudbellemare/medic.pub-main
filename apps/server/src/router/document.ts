import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq } from '@repo/database';
import { document, insertDocumentSchema, updateDocumentSchema } from '@repo/database';
import { z } from 'zod';

const createDocumentInputSchema = insertDocumentSchema.omit({
  id: true,
  profileId: true,
  source: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateDocumentInputSchema = updateDocumentSchema.omit({
  profileId: true,
  source: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const create = o
  .use(profileMiddleware)
  .input(createDocumentInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.documentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to create documents' });
    }

    const [newDocument] = await db
      .insert(document)
      .values({
        ...input,
        source: context.member.clinicRole === 'PATIENT' ? 'PATIENT_UPLOAD' : 'CLINIC_UPLOAD',
        profileId: context.profile.id
      })
      .returning();

    if (!newDocument) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create document' });
    }

    // Tracker la création du document
    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'DOCUMENT',
      resourceId: newDocument.id,
      changes: input
    });

    return newDocument;
  });

const update = o
  .use(profileMiddleware)
  .input(updateDocumentInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.documentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to update documents' });
    }

    const { id, ...updates } = input;

    const [updatedDocument] = await db
      .update(document)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(
        and(
          eq(document.id, id),
          eq(document.profileId, context.profile.id),
          ...(context.member.clinicRole === 'PATIENT' ? [eq(document.source, 'PATIENT_UPLOAD')] : [])
        )
      )
      .returning();

    if (!updatedDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'Document not found' });
    }

    // Tracker la modification du document
    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'DOCUMENT',
      resourceId: id,
      changes: updates
    });

    return updatedDocument;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.documentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to delete documents' });
    }

    const [deletedDocument] = await db
      .delete(document)
      .where(
        and(
          eq(document.id, input.id),
          eq(document.profileId, context.profile.id),
          ...(context.member.clinicRole === 'PATIENT' ? [eq(document.source, 'PATIENT_UPLOAD')] : [])
        )
      )
      .returning();

    if (!deletedDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'Document not found' });
    }

    // Tracker la suppression du document
    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'DOCUMENT',
      resourceId: input.id
    });

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string() }))
  .handler(async ({ input, context }) => {
    if (context.member.documentAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get documents' });
    }

    const foundDocument = await db.query.document.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'Document not found' });
    }

    // Tracker l'accès au document
    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'DOCUMENT',
      resourceId: input.id
    });

    return foundDocument;
  });

const getAll = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    if (context.member.documentAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get documents' });
    }

    const { limit, offset } = paginationFields(input);
    const documents = await db.query.document.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });

    return documents;
  });

export const documentRouter = {
  create,
  update,
  destroy,
  getById,
  getAll
};
