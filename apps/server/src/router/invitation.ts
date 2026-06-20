import { o } from '../lib/orpc';
import { resend } from '../lib/resend';
import env from '../env';
import { authMiddleware } from '../middlewares/auth-middleware';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { and, db, eq, insertInvitationSchema, invitation, isNull, lt, member } from '@repo/database';
import { renderInvitationEmail } from '@repo/email';
import z from 'zod';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const getInvitationExpiry = () => new Date(Date.now() + INVITATION_TTL_MS).toISOString();

const isExpired = (expiresAt: string) => new Date(expiresAt).getTime() <= Date.now();

const create = o
  .use(profileMiddleware)
  .input(
    insertInvitationSchema.omit({
      invitedBy: true,
      profileId: true,
      organizationId: true,
      clinicId: true,
      expiresAt: true,
      token: true,
      accessGrantedAt: true,
      createdAt: true,
      updatedAt: true,
      deletedAt: true
    })
  )
  .handler(async ({ input, context }) => {
    if (context.member.memberAccessLevel !== 'WRITE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to create invitations' });
    }

    const existingUser = await db.query.user.findFirst({
      where(fields, operators) {
        return operators.eq(fields.email, input.email);
      }
    });

    if (existingUser) {
      const existingMember = await db.query.member.findFirst({
        where(fields, operators) {
          return operators.and(
            operators.eq(fields.userId, existingUser.id),
            operators.eq(fields.profileId, context.profile.id)
          );
        }
      });

      if (existingMember) {
        throw new ORPCError('BAD_REQUEST', { message: 'Member already exists' });
      }
    }

    const now = new Date().toISOString();

    await db
      .update(invitation)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(invitation.profileId, context.profile.id),
          eq(invitation.email, input.email),
          isNull(invitation.accessGrantedAt),
          isNull(invitation.deletedAt),
          lt(invitation.expiresAt, now)
        )
      );

    const pendingInvitation = await db.query.invitation.findFirst({
      where: and(
        eq(invitation.profileId, context.profile.id),
        eq(invitation.email, input.email),
        isNull(invitation.accessGrantedAt),
        isNull(invitation.deletedAt)
      )
    });

    if (pendingInvitation) {
      throw new ORPCError('BAD_REQUEST', { message: 'An active invitation already exists for this email' });
    }

    const token = crypto.randomUUID();
    const invitedTo = `${context.profile.firstName} ${context.profile.lastName}'s profile`;
    const invitedBy = context.session?.user.name || 'Unknown';
    const url = `${env.NEXT_PUBLIC_APP_URL}/invitation?token=${token}`;

    try {
      await resend.emails.send({
        from: `Medic.pub <${env.RESEND_FROM_EMAIL ?? 'no-reply@medic.pub'}>`,
        to: input.email,
        subject: `Invitation to join ${invitedTo}`,
        html: renderInvitationEmail({ invitedBy, invitedTo, url })
      });
    } catch (error) {
      console.error(error);
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to send invitation email' });
    }

    const [invitationData] = await db
      .insert(invitation)
      .values({
        ...input,
        invitedBy: context.session?.user.id || '',
        organizationId: context.tenant.organizationId,
        clinicId: context.tenant.clinicId,
        profileId: context.profile.id,
        token,
        expiresAt: getInvitationExpiry()
      })
      .returning();

    if (!invitationData) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create invitation' });
    }

    return invitationData;
  });

const getByToken = o.input(z.object({ token: z.string() })).handler(async ({ input }) => {
  const invitationData = await db.query.invitation.findFirst({
    where: eq(invitation.token, input.token)
  });

  if (!invitationData) {
    throw new ORPCError('NOT_FOUND', { message: 'Invitation not found' });
  }

  if (invitationData.accessGrantedAt || isExpired(invitationData.expiresAt)) {
    throw new ORPCError('NOT_FOUND', { message: 'Invitation not found' });
  }

  return invitationData;
});

const accept = o
  .use(authMiddleware)
  .input(z.object({ token: z.string() }))
  .handler(async ({ input, context }) => {
    return await db.transaction(async (tx) => {
      const invitationData = await tx.query.invitation.findFirst({
        where: eq(invitation.token, input.token)
      });

      if (!invitationData) {
        throw new ORPCError('NOT_FOUND', { message: 'Invitation not found' });
      }

      if (invitationData.accessGrantedAt) {
        throw new ORPCError('BAD_REQUEST', { message: 'Invitation has already been accepted' });
      }

      if (isExpired(invitationData.expiresAt)) {
        throw new ORPCError('BAD_REQUEST', { message: 'Invitation has expired' });
      }

      if (invitationData.email.toLowerCase() !== context.session.user.email.toLowerCase()) {
        throw new ORPCError('FORBIDDEN', { message: 'Invitation is not for this user' });
      }

      const existingMember = await tx.query.member.findFirst({
        where(fields, operators) {
          return operators.and(
            operators.eq(fields.userId, context.session.user.id),
            operators.eq(fields.profileId, invitationData.profileId)
          );
        }
      });

      if (existingMember) {
        throw new ORPCError('BAD_REQUEST', { message: 'Member already exists' });
      }

      const [claimedInvitation] = await tx
        .update(invitation)
        .set({
          accessGrantedAt: new Date().toISOString()
        })
        .where(and(eq(invitation.id, invitationData.id), isNull(invitation.accessGrantedAt)))
        .returning();

      if (!claimedInvitation) {
        throw new ORPCError('BAD_REQUEST', { message: 'Invitation has already been accepted' });
      }

      const [memberData] = await tx
        .insert(member)
        .values({
          profileId: invitationData.profileId,
          organizationId: invitationData.organizationId,
          clinicId: invitationData.clinicId,
          userId: context.session.user.id,
          clinicRole: invitationData.clinicRole,
          memberAccessLevel: invitationData.memberAccessLevel,
          documentAccessLevel: invitationData.documentAccessLevel,
          appointmentAccessLevel: invitationData.appointmentAccessLevel,
          diagnosisAccessLevel: invitationData.diagnosisAccessLevel,
          doctorAccessLevel: invitationData.doctorAccessLevel,
          historyAccessLevel: invitationData.historyAccessLevel,
          profileAccessLevel: invitationData.profileAccessLevel,
          invitationId: invitationData.id,
          relationType: invitationData.relationType
        })
        .returning();

      if (!memberData) {
        throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create member' });
      }

      return memberData;
    });
  });

export const invitationRouter = {
  create,
  getByToken,
  accept
};
