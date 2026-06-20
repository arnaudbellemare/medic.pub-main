import { getMimeType } from '../lib/file-security';
import { o } from '../lib/orpc';
import { getFileUrlByKey, uploadFileToObjectStorage } from '../lib/s3';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { db } from '@repo/database';
import { z } from 'zod';

export const create = o
  .use(profileMiddleware)
  .input(z.object({ file: z.instanceof(File) }))
  .handler(async ({ input, context }) => {
    if (context.member.documentAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to upload documents' });
    }

    const file = input.file;

    const key = await uploadFileToObjectStorage(file as any, {
      clinicId: context.tenant.clinicId,
      organizationId: context.tenant.organizationId,
      profileId: context.profile.id,
      purpose: 'documents',
      uploadedBy: context.session?.user.id
    });

    const url = await getFileUrlByKey(key);

    return { key, src: url };
  });

export const getOne = o
  .use(profileMiddleware)
  .input(z.object({ key: z.string() }))
  .handler(async ({ input, context }) => {
    const { key } = input;

    if (context.member.documentAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get documents' });
    }

    const linkedDocument = await db.query.document.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.path, key), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!linkedDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'File not found' });
    }

    try {
      const url = await getFileUrlByKey(key);

      return { url, key, filename: linkedDocument.title, contentType: getMimeType(key) };
    } catch (error) {
      throw new ORPCError('NOT_FOUND', { message: 'File not found' });
    }
  });

export const fileRouter = {
  create,
  getOne
};
