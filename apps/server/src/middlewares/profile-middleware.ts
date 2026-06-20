import { o } from '../lib/orpc';
import { ORPCError } from '@orpc/server';
import { db } from '@repo/database';

export const profileMiddleware = o.middleware(async ({ context, next }) => {
  if (!context.session) {
    throw new ORPCError('UNAUTHORIZED', {
      message: 'Authentication required'
    });
  }

  const profileId = context.session.user.selectedProfileId;

  if (!profileId) {
    throw new ORPCError('FORBIDDEN', {
      message: 'No profile selected'
    });
  }

  const memberData = await db.query.member.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.userId, context.session?.user.id || ''),
        operators.eq(fields.profileId, profileId)
      );
    }
  });

  if (!memberData) {
    throw new ORPCError('FORBIDDEN', {
      message: 'Access denied to this profile'
    });
  }

  const profileData = await db.query.profile.findFirst({
    where(fields, operators) {
      return operators.eq(fields.id, profileId);
    }
  });

  if (!profileData) {
    throw new ORPCError('FORBIDDEN', {
      message: 'Access denied to this profile'
    });
  }

  return next({
    context: {
      ...context,
      member: memberData,
      profile: profileData,
      tenant: {
        organizationId: memberData.organizationId ?? profileData.organizationId ?? null,
        clinicId: memberData.clinicId ?? profileData.clinicId ?? null
      }
    }
  });
});
