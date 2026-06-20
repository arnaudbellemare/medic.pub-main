import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  db,
  eq,
  gte,
  inArray,
  lte,
  wearableConnection,
  wearableMetricDaily,
  wearableMetricKindEnum,
  wearableSharingStatusEnum
} from '@repo/database';
import { z } from 'zod';

const metricQuerySchema = z
  .object({
    kinds: z.array(z.enum(wearableMetricKindEnum.enumValues)).optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0)
  })
  .optional();

const updateSharingSchema = z.object({
  connectionId: z.string().uuid(),
  sharingStatus: z.enum(wearableSharingStatusEnum.enumValues)
});

const ensureCanReadWearables = (context: { member: { profileAccessLevel: 'READ' | 'WRITE' | 'NONE' } }) => {
  if (context.member.profileAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to view wearable data' });
  }
};

const ensurePatientCanManageWearables = (context: {
  member: { clinicRole: string; profileAccessLevel: 'READ' | 'WRITE' | 'NONE' };
}) => {
  if (context.member.profileAccessLevel === 'NONE' || context.member.clinicRole !== 'PATIENT') {
    throw new ORPCError('UNAUTHORIZED', { message: 'Only patient users can manage wearable sharing' });
  }
};

const getConnections = o.use(profileMiddleware).handler(async ({ context }) => {
  ensureCanReadWearables(context);

  const connections = await db.query.wearableConnection.findMany({
    where(fields, operators) {
      const profileFilter = operators.eq(fields.profileId, context.profile.id);

      if (context.member.clinicRole === 'PATIENT') {
        return profileFilter;
      }

      return operators.and(profileFilter, operators.eq(fields.sharingStatus, 'SHARED_WITH_CLINIC'));
    },
    orderBy: (fields, { desc }) => desc(fields.lastSyncedAt)
  });

  await trackAccess({
    context,
    action: 'READ',
    resourceType: 'WEARABLE_CONNECTION',
    resourceId: context.profile.id
  });

  return connections;
});

const getMetrics = o
  .use(profileMiddleware)
  .input(metricQuerySchema)
  .handler(async ({ input, context }) => {
    ensureCanReadWearables(context);

    const sharedConnections = await db.query.wearableConnection.findMany({
      where(fields, operators) {
        const profileFilter = operators.eq(fields.profileId, context.profile.id);

        if (context.member.clinicRole === 'PATIENT') {
          return profileFilter;
        }

        return operators.and(profileFilter, operators.eq(fields.sharingStatus, 'SHARED_WITH_CLINIC'));
      }
    });

    const connectionIds = sharedConnections.map((connection) => connection.id);

    if (context.member.clinicRole !== 'PATIENT' && connectionIds.length === 0) {
      return [];
    }

    const { limit, offset } = paginationFields(input);
    const metrics = await db
      .select()
      .from(wearableMetricDaily)
      .where(
        and(
          eq(wearableMetricDaily.profileId, context.profile.id),
          ...(context.member.clinicRole !== 'PATIENT' ? [inArray(wearableMetricDaily.connectionId, connectionIds)] : []),
          ...(input?.kinds?.length ? [inArray(wearableMetricDaily.kind, input.kinds)] : []),
          ...(input?.dateFrom ? [gte(wearableMetricDaily.measuredOn, input.dateFrom)] : []),
          ...(input?.dateTo ? [lte(wearableMetricDaily.measuredOn, input.dateTo)] : [])
        )
      )
      .orderBy(wearableMetricDaily.measuredOn)
      .limit(limit)
      .offset(offset);

    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'WEARABLE_METRIC',
      resourceId: context.profile.id
    });

    return metrics;
  });

const updateSharing = o
  .use(profileMiddleware)
  .input(updateSharingSchema)
  .handler(async ({ input, context }) => {
    ensurePatientCanManageWearables(context);

    const [updatedConnection] = await db
      .update(wearableConnection)
      .set({
        sharingStatus: input.sharingStatus,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(wearableConnection.id, input.connectionId), eq(wearableConnection.profileId, context.profile.id)))
      .returning();

    if (!updatedConnection) {
      throw new ORPCError('NOT_FOUND', { message: 'Wearable connection not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'WEARABLE_CONNECTION',
      resourceId: input.connectionId,
      changes: { sharingStatus: input.sharingStatus }
    });

    return updatedConnection;
  });

export const wearableRouter = {
  getConnections,
  getMetrics,
  updateSharing
};
