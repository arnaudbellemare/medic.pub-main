import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  db,
  eq,
  erpSyncEvent,
  hospitalAdmission,
  hospitalInvoice,
  insertErpSyncEventSchema,
  insertHospitalAdmissionSchema,
  insertHospitalInvoiceSchema,
  insertInsuranceClaimSchema,
  insertPurchaseRequestSchema,
  insuranceClaim,
  purchaseRequest,
  updateErpSyncEventSchema,
  updateHospitalAdmissionSchema,
  updateHospitalInvoiceSchema,
  updateInsuranceClaimSchema,
  updatePurchaseRequestSchema
} from '@repo/database';
import { z } from 'zod';

const operationsReadRoles = new Set(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN']);
const admissionWriteRoles = new Set(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST']);
const billingWriteRoles = new Set(['ADMIN', 'FINANCE', 'RECEPTIONIST']);
const insuranceWriteRoles = new Set(['ADMIN', 'FINANCE', 'RECEPTIONIST', 'DOCTOR', 'NURSE']);
const integrationWriteRoles = new Set(['ADMIN', 'FINANCE', 'TECHNICIAN']);
const purchasingWriteRoles = new Set(['ADMIN', 'STOCK_MANAGER', 'TECHNICIAN']);

type RoleContext = {
  member: {
    clinicRole: string;
  };
};

const ensureRole = (context: RoleContext, roles: Set<string>, message: string) => {
  if (!roles.has(context.member.clinicRole)) {
    throw new ORPCError('UNAUTHORIZED', { message });
  }
};

const createAdmissionInputSchema = insertHospitalAdmissionSchema.omit({
  id: true,
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateAdmissionInputSchema = updateHospitalAdmissionSchema.omit({
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const createInvoiceInputSchema = insertHospitalInvoiceSchema.omit({
  id: true,
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateInvoiceInputSchema = updateHospitalInvoiceSchema.omit({
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const createClaimInputSchema = insertInsuranceClaimSchema.omit({
  id: true,
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateClaimInputSchema = updateInsuranceClaimSchema.omit({
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const createSyncEventInputSchema = insertErpSyncEventSchema.omit({
  id: true,
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateSyncEventInputSchema = updateErpSyncEventSchema.omit({
  profileId: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const createPurchaseRequestInputSchema = insertPurchaseRequestSchema.omit({
  id: true,
  profileId: true,
  requestedBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updatePurchaseRequestInputSchema = updatePurchaseRequestSchema.omit({
  profileId: true,
  requestedBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const getByIdInputSchema = z.object({ id: z.string().uuid() });

const createAdmission = o
  .use(profileMiddleware)
  .input(createAdmissionInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, admissionWriteRoles, 'You are not authorized to manage admissions');

    const [newAdmission] = await db
      .insert(hospitalAdmission)
      .values({
        ...input,
        profileId: context.profile.id,
        createdBy: context.session?.user.id
      })
      .returning();

    if (!newAdmission) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create admission' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newAdmission.id,
      changes: input
    });

    return newAdmission;
  });

const updateAdmission = o
  .use(profileMiddleware)
  .input(updateAdmissionInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, admissionWriteRoles, 'You are not authorized to manage admissions');

    const { id, ...updates } = input;
    const [updatedAdmission] = await db
      .update(hospitalAdmission)
      .set({ ...updates, updatedAt: new Date().toISOString() })
      .where(and(eq(hospitalAdmission.id, id), eq(hospitalAdmission.profileId, context.profile.id)))
      .returning();

    if (!updatedAdmission) {
      throw new ORPCError('NOT_FOUND', { message: 'Admission not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedAdmission;
  });

const getAdmissions = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, operationsReadRoles, 'You are not authorized to view hospital operations');

    const { limit, offset } = paginationFields(input);
    return await db.query.hospitalAdmission.findMany({
      where: eq(hospitalAdmission.profileId, context.profile.id),
      orderBy: (fields, { desc }) => desc(fields.admittedAt),
      limit,
      offset
    });
  });

const getAdmissionById = o
  .use(profileMiddleware)
  .input(getByIdInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, operationsReadRoles, 'You are not authorized to view hospital operations');

    const foundAdmission = await db.query.hospitalAdmission.findFirst({
      where: and(eq(hospitalAdmission.id, input.id), eq(hospitalAdmission.profileId, context.profile.id))
    });

    if (!foundAdmission) {
      throw new ORPCError('NOT_FOUND', { message: 'Admission not found' });
    }

    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'OTHER',
      resourceId: input.id
    });

    return foundAdmission;
  });

const createInvoice = o
  .use(profileMiddleware)
  .input(createInvoiceInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, billingWriteRoles, 'You are not authorized to manage invoices');

    const [newInvoice] = await db
      .insert(hospitalInvoice)
      .values({
        ...input,
        profileId: context.profile.id,
        createdBy: context.session?.user.id
      })
      .returning();

    if (!newInvoice) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create invoice' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newInvoice.id,
      changes: input
    });

    return newInvoice;
  });

const updateInvoice = o
  .use(profileMiddleware)
  .input(updateInvoiceInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, billingWriteRoles, 'You are not authorized to manage invoices');

    const { id, ...updates } = input;
    const [updatedInvoice] = await db
      .update(hospitalInvoice)
      .set({ ...updates, updatedAt: new Date().toISOString() })
      .where(and(eq(hospitalInvoice.id, id), eq(hospitalInvoice.profileId, context.profile.id)))
      .returning();

    if (!updatedInvoice) {
      throw new ORPCError('NOT_FOUND', { message: 'Invoice not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedInvoice;
  });

const getInvoices = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, operationsReadRoles, 'You are not authorized to view hospital operations');

    const { limit, offset } = paginationFields(input);
    return await db.query.hospitalInvoice.findMany({
      where: eq(hospitalInvoice.profileId, context.profile.id),
      orderBy: (fields, { desc }) => desc(fields.issuedAt),
      limit,
      offset
    });
  });

const createClaim = o
  .use(profileMiddleware)
  .input(createClaimInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, insuranceWriteRoles, 'You are not authorized to manage insurance claims');

    const [newClaim] = await db
      .insert(insuranceClaim)
      .values({
        ...input,
        profileId: context.profile.id,
        createdBy: context.session?.user.id
      })
      .returning();

    if (!newClaim) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create insurance claim' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newClaim.id,
      changes: input
    });

    return newClaim;
  });

const updateClaim = o
  .use(profileMiddleware)
  .input(updateClaimInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, insuranceWriteRoles, 'You are not authorized to manage insurance claims');

    const { id, ...updates } = input;
    const [updatedClaim] = await db
      .update(insuranceClaim)
      .set({ ...updates, updatedAt: new Date().toISOString() })
      .where(and(eq(insuranceClaim.id, id), eq(insuranceClaim.profileId, context.profile.id)))
      .returning();

    if (!updatedClaim) {
      throw new ORPCError('NOT_FOUND', { message: 'Insurance claim not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedClaim;
  });

const getClaims = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, operationsReadRoles, 'You are not authorized to view hospital operations');

    const { limit, offset } = paginationFields(input);
    return await db.query.insuranceClaim.findMany({
      where: eq(insuranceClaim.profileId, context.profile.id),
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });
  });

const createSyncEvent = o
  .use(profileMiddleware)
  .input(createSyncEventInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, integrationWriteRoles, 'You are not authorized to manage integration events');

    const [newSyncEvent] = await db
      .insert(erpSyncEvent)
      .values({
        ...input,
        profileId: context.profile.id,
        createdBy: context.session?.user.id
      })
      .returning();

    if (!newSyncEvent) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create integration event' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newSyncEvent.id,
      changes: input
    });

    return newSyncEvent;
  });

const updateSyncEvent = o
  .use(profileMiddleware)
  .input(updateSyncEventInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, integrationWriteRoles, 'You are not authorized to manage integration events');

    const { id, ...updates } = input;
    const [updatedSyncEvent] = await db
      .update(erpSyncEvent)
      .set({ ...updates, updatedAt: new Date().toISOString() })
      .where(and(eq(erpSyncEvent.id, id), eq(erpSyncEvent.profileId, context.profile.id)))
      .returning();

    if (!updatedSyncEvent) {
      throw new ORPCError('NOT_FOUND', { message: 'Integration event not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedSyncEvent;
  });

const getSyncEvents = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, operationsReadRoles, 'You are not authorized to view hospital operations');

    const { limit, offset } = paginationFields(input);
    return await db.query.erpSyncEvent.findMany({
      where: eq(erpSyncEvent.profileId, context.profile.id),
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });
  });

const createPurchaseRequest = o
  .use(profileMiddleware)
  .input(createPurchaseRequestInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, purchasingWriteRoles, 'You are not authorized to manage purchase requests');

    const [newPurchaseRequest] = await db
      .insert(purchaseRequest)
      .values({
        ...input,
        profileId: context.profile.id,
        requestedBy: context.session?.user.id
      })
      .returning();

    if (!newPurchaseRequest) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create purchase request' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newPurchaseRequest.id,
      changes: input
    });

    return newPurchaseRequest;
  });

const updatePurchaseRequest = o
  .use(profileMiddleware)
  .input(updatePurchaseRequestInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, purchasingWriteRoles, 'You are not authorized to manage purchase requests');

    const { id, ...updates } = input;
    const [updatedPurchaseRequest] = await db
      .update(purchaseRequest)
      .set({ ...updates, updatedAt: new Date().toISOString() })
      .where(and(eq(purchaseRequest.id, id), eq(purchaseRequest.profileId, context.profile.id)))
      .returning();

    if (!updatedPurchaseRequest) {
      throw new ORPCError('NOT_FOUND', { message: 'Purchase request not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedPurchaseRequest;
  });

const getPurchaseRequests = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureRole(context, operationsReadRoles, 'You are not authorized to view hospital operations');

    const { limit, offset } = paginationFields(input);
    return await db.query.purchaseRequest.findMany({
      where: eq(purchaseRequest.profileId, context.profile.id),
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });
  });

export const hospitalOperationsRouter = {
  createAdmission,
  updateAdmission,
  getAdmissions,
  getAdmissionById,
  createInvoice,
  updateInvoice,
  getInvoices,
  createClaim,
  updateClaim,
  getClaims,
  createSyncEvent,
  updateSyncEvent,
  getSyncEvents,
  createPurchaseRequest,
  updatePurchaseRequest,
  getPurchaseRequests
};
