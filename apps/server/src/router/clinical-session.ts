import { emitClinicalOperationsEvent } from '../lib/clinical-operations';
import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  appointment,
  clinicalSession,
  db,
  doctor,
  document,
  eq,
  insertClinicalSessionSchema,
  updateClinicalSessionSchema
} from '@repo/database';
import { z } from 'zod';

const createClinicalSessionInputSchema = insertClinicalSessionSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateClinicalSessionInputSchema = updateClinicalSessionSchema.omit({
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const ensureCanReadClinicalSessions = (context: {
  member: { diagnosisAccessLevel: string; documentAccessLevel: string };
}) => {
  if (context.member.diagnosisAccessLevel === 'NONE' && context.member.documentAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get clinical sessions' });
  }
};

const ensureCanWriteClinicalSessions = (context: {
  member: { diagnosisAccessLevel: string; documentAccessLevel: string };
}) => {
  if (context.member.diagnosisAccessLevel !== 'WRITE' && context.member.documentAccessLevel !== 'WRITE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to manage clinical sessions' });
  }
};

const ensureProfileReferences = async ({
  profileId,
  doctorId,
  appointmentId,
  linkedDocumentId
}: {
  profileId: string;
  doctorId?: string | null;
  appointmentId?: string | null;
  linkedDocumentId?: string | null;
}) => {
  if (doctorId) {
    const foundDoctor = await db.query.doctor.findFirst({
      where: and(eq(doctor.id, doctorId), eq(doctor.profileId, profileId))
    });

    if (!foundDoctor) {
      throw new ORPCError('NOT_FOUND', { message: 'Linked doctor not found' });
    }
  }

  if (appointmentId) {
    const foundAppointment = await db.query.appointment.findFirst({
      where: and(eq(appointment.id, appointmentId), eq(appointment.profileId, profileId))
    });

    if (!foundAppointment) {
      throw new ORPCError('NOT_FOUND', { message: 'Linked appointment not found' });
    }
  }

  if (linkedDocumentId) {
    const foundDocument = await db.query.document.findFirst({
      where: and(eq(document.id, linkedDocumentId), eq(document.profileId, profileId))
    });

    if (!foundDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'Linked document not found' });
    }
  }
};

const create = o
  .use(profileMiddleware)
  .input(createClinicalSessionInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteClinicalSessions(context);

    await ensureProfileReferences({
      profileId: context.profile.id,
      doctorId: input.doctorId,
      appointmentId: input.appointmentId,
      linkedDocumentId: input.linkedDocumentId
    });

    const signedAt = input.status === 'SIGNED' ? (input.signedAt ?? new Date().toISOString()) : input.signedAt;

    const [newSession] = await db
      .insert(clinicalSession)
      .values({
        ...input,
        profileId: context.profile.id,
        signedAt
      })
      .returning();

    if (!newSession) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create clinical session' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newSession.id,
      changes: input
    });

    await emitClinicalOperationsEvent({
      context,
      type: newSession.status === 'SIGNED' ? 'CONSULTATION_SIGNED' : 'CONSULTATION_CREATED',
      aggregateType: 'clinicalSession',
      aggregateId: newSession.id,
      idempotencyKey: `clinical-session-created:${newSession.id}`,
      payload: {
        status: newSession.status,
        specialty: newSession.specialty,
        appointmentId: newSession.appointmentId,
        linkedDocumentId: newSession.linkedDocumentId
      },
      reviewItem:
        newSession.status === 'SIGNED'
          ? undefined
          : {
              kind: 'UNSIGNED_CONSULTATION',
              status: newSession.status === 'NEEDS_REVIEW' ? 'OPEN' : 'IN_PROGRESS',
              priority: newSession.status === 'NEEDS_REVIEW' ? 'HIGH' : 'MEDIUM',
              title: newSession.title,
              summary: newSession.reasonForVisit || 'Consultation needs completion or signature.',
              sourceType: 'CLINICAL_SESSION',
              sourceId: newSession.id,
              sourceLabel: newSession.title,
              assignedRole: 'DOCTOR',
              metadata: {
                specialty: newSession.specialty,
                appointmentId: newSession.appointmentId,
                linkedDocumentId: newSession.linkedDocumentId
              }
            },
      timeline: {
        kind: newSession.status === 'SIGNED' ? 'CONSULTATION_SIGNED' : 'CONSULTATION_CREATED',
        title: newSession.title,
        summary: newSession.assessment || newSession.reasonForVisit || 'Clinical session created.',
        sourceLabel: newSession.title,
        decisionTitle: newSession.status === 'SIGNED' ? 'Consultation signed' : undefined,
        decision: newSession.status === 'SIGNED' ? newSession.treatmentPlan : undefined,
        rationale: newSession.status === 'SIGNED' ? newSession.assessment : undefined
      }
    });

    return newSession;
  });

const update = o
  .use(profileMiddleware)
  .input(updateClinicalSessionInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteClinicalSessions(context);

    const { id, ...updates } = input;

    await ensureProfileReferences({
      profileId: context.profile.id,
      doctorId: updates.doctorId,
      appointmentId: updates.appointmentId,
      linkedDocumentId: updates.linkedDocumentId
    });

    const signedAt = updates.status === 'SIGNED' ? (updates.signedAt ?? new Date().toISOString()) : updates.signedAt;

    const [updatedSession] = await db
      .update(clinicalSession)
      .set({
        ...updates,
        signedAt,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(clinicalSession.id, id), eq(clinicalSession.profileId, context.profile.id)))
      .returning();

    if (!updatedSession) {
      throw new ORPCError('NOT_FOUND', { message: 'Clinical session not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    if (updatedSession.status === 'SIGNED') {
      await emitClinicalOperationsEvent({
        context,
        type: 'CONSULTATION_SIGNED',
        aggregateType: 'clinicalSession',
        aggregateId: updatedSession.id,
        idempotencyKey: `clinical-session-signed:${updatedSession.id}:${updatedSession.signedAt ?? 'signed'}`,
        payload: {
          status: updatedSession.status,
          specialty: updatedSession.specialty,
          linkedDocumentId: updatedSession.linkedDocumentId,
          followUpDate: updatedSession.followUpDate
        },
        timeline: {
          kind: 'CONSULTATION_SIGNED',
          title: updatedSession.title,
          summary: updatedSession.assessment || updatedSession.reasonForVisit || 'Clinical note signed.',
          sourceLabel: updatedSession.title,
          decisionTitle: 'Clinical decision signed',
          decision: updatedSession.treatmentPlan || updatedSession.followUpInstructions,
          rationale: updatedSession.assessment
        }
      });
    }

    return updatedSession;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    ensureCanWriteClinicalSessions(context);

    const [deletedSession] = await db
      .delete(clinicalSession)
      .where(and(eq(clinicalSession.id, input.id), eq(clinicalSession.profileId, context.profile.id)))
      .returning();

    if (!deletedSession) {
      throw new ORPCError('NOT_FOUND', { message: 'Clinical session not found' });
    }

    await trackAccess({
      context,
      action: 'DELETE',
      resourceType: 'OTHER',
      resourceId: input.id
    });

    return { success: true };
  });

const getById = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    ensureCanReadClinicalSessions(context);

    const foundSession = await db.query.clinicalSession.findFirst({
      where: and(eq(clinicalSession.id, input.id), eq(clinicalSession.profileId, context.profile.id))
    });

    if (!foundSession) {
      throw new ORPCError('NOT_FOUND', { message: 'Clinical session not found' });
    }

    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'OTHER',
      resourceId: input.id
    });

    return foundSession;
  });

const getAll = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanReadClinicalSessions(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.clinicalSession.findMany({
      where: eq(clinicalSession.profileId, context.profile.id),
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });
  });

export const clinicalSessionRouter = {
  create,
  update,
  destroy,
  getById,
  getAll
};
