import { getPatientContext, toPreVisitBriefContext } from '../lib/patient-context';
import { requireTenantScope, TenantScopeError } from '../lib/tenant-scope';
import { o } from '../lib/orpc';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import { z } from 'zod';

const ensureCanReadContext = (context: { member: { profileAccessLevel: string; historyAccessLevel: string } }) => {
  if (context.member.profileAccessLevel === 'NONE' || context.member.historyAccessLevel === 'NONE') {
    throw new ORPCError('FORBIDDEN', { message: 'You are not authorized to read patient context.' });
  }
};

const getSummary = o.use(profileMiddleware).input(z.object({ since: z.string().datetime().optional() }).optional())
  .handler(async ({ input, context }) => {
    ensureCanReadContext(context);
    try {
      return await getPatientContext({
        scope: requireTenantScope(context.tenant), profileId: context.profile.id, since: input?.since
      });
    } catch (error) {
      if (error instanceof TenantScopeError) throw new ORPCError('FORBIDDEN', { message: error.message });
      throw new ORPCError('NOT_FOUND', { message: error instanceof Error ? error.message : 'Patient context not found.' });
    }
  });

const getChanges = o.use(profileMiddleware).input(z.object({ since: z.string().datetime() }))
  .handler(async ({ input, context }) => {
    ensureCanReadContext(context);
    try {
      const result = await getPatientContext({
        scope: requireTenantScope(context.tenant), profileId: context.profile.id, since: input.since
      });
      return { profileId: result.profileId, anchor: result.anchor, changes: result.changes,
        missingInformation: result.missingInformation, generatedAt: result.generatedAt,
        sourceWatermark: result.sourceWatermark };
    } catch (error) {
      if (error instanceof TenantScopeError) throw new ORPCError('FORBIDDEN', { message: error.message });
      throw new ORPCError('NOT_FOUND', { message: error instanceof Error ? error.message : 'Patient changes not found.' });
    }
  });

const getPreVisitBrief = o.use(profileMiddleware).input(z.object({ since: z.string().datetime().optional() }).optional())
  .handler(async ({ input, context }) => {
    ensureCanReadContext(context);
    try {
      const result = await getPatientContext({
        scope: requireTenantScope(context.tenant), profileId: context.profile.id, since: input?.since
      });
      return {
        profileId: result.profileId,
        generatedAt: result.generatedAt,
        // Deterministic delta only: AI rendering stays behind the reviewed-inference gate.
        deterministic: true,
        brief: toPreVisitBriefContext(result)
      };
    } catch (error) {
      if (error instanceof TenantScopeError) throw new ORPCError('FORBIDDEN', { message: error.message });
      throw new ORPCError('NOT_FOUND', { message: error instanceof Error ? error.message : 'Patient brief not available.' });
    }
  });

export const patientContextRouter = { getSummary, getChanges, getPreVisitBrief };
