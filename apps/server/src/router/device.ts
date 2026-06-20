import {
  LEVEL_1_PROTOCOLS,
  buildLevel1PayloadSummary,
  inferProtocolFromFilename,
  isLevel1Protocol,
  summarizeDicomMetadata,
  summarizeHl7Message
} from '../lib/device-protocols';
import { emitClinicalOperationsEvent } from '../lib/clinical-operations';
import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields, paginationInputSchema } from '../lib/pagination';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  db,
  eq,
  insertMedicalDeviceImportSchema,
  insertMedicalDeviceSchema,
  medicalDevice,
  medicalDeviceImport,
  medicalDeviceProtocolEnum,
  updateMedicalDeviceImportSchema,
  updateMedicalDeviceSchema
} from '@repo/database';
import { z } from 'zod';

type DeviceAccessContext = {
  member: {
    profileAccessLevel: 'READ' | 'WRITE' | 'NONE';
  };
};

type MedicalDeviceProtocolValue = (typeof medicalDeviceProtocolEnum.enumValues)[number];

const level1ProtocolSchema = z.enum(LEVEL_1_PROTOCOLS);

const createMedicalDeviceInputSchema = insertMedicalDeviceSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateMedicalDeviceInputSchema = updateMedicalDeviceSchema.omit({
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const createMedicalDeviceImportInputSchema = insertMedicalDeviceImportSchema.omit({
  id: true,
  profileId: true,
  processedAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const updateMedicalDeviceImportInputSchema = updateMedicalDeviceImportSchema.omit({
  profileId: true,
  processedAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});

const level1ImportSchema = z.object({
  deviceId: z.string().uuid(),
  importedDocumentId: z.string().uuid().optional(),
  sourceFilename: z.string().trim().min(1).optional(),
  sourceProtocol: level1ProtocolSchema.optional(),
  sourceLocation: z
    .enum(['MANUAL_UPLOAD', 'USB_TRANSFER', 'LOCAL_EXPORT', 'SCANNED_DOCUMENT'])
    .default('MANUAL_UPLOAD'),
  patientIdentifier: z.string().trim().min(1).optional(),
  notes: z.string().trim().max(2000).optional(),
  measurementCount: z.number().int().nonnegative().optional(),
  rowCount: z.number().int().nonnegative().optional()
});

const hl7ImportSchema = z.object({
  deviceId: z.string().uuid(),
  sourceFilename: z.string().trim().min(1).optional(),
  message: z.string().trim().min(1),
  importedDocumentId: z.string().uuid().optional()
});

const dicomImportSchema = z.object({
  deviceId: z.string().uuid(),
  sourceFilename: z.string().trim().min(1).optional(),
  importedDocumentId: z.string().uuid().optional(),
  metadata: z.object({
    studyInstanceUid: z.string().trim().min(1).optional(),
    seriesInstanceUid: z.string().trim().min(1).optional(),
    sopInstanceUid: z.string().trim().min(1).optional(),
    modality: z.string().trim().min(1).optional(),
    accessionNumber: z.string().trim().min(1).optional(),
    patientIdentifier: z.string().trim().min(1).optional()
  })
});

const importReviewStatusSchema = z.enum(['MATCHED', 'IMPORTED', 'DUPLICATE', 'FAILED']);

const reviewQueueInputSchema = z
  .object({
    status: z.enum(['NEEDS_REVIEW', 'FAILED', 'MATCHED', 'IMPORTED', 'DUPLICATE', 'RECEIVED']).optional(),
    deviceId: z.string().uuid().optional(),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0)
  })
  .optional();

const markImportReviewedSchema = z.object({
  id: z.string().uuid(),
  status: importReviewStatusSchema,
  matchedProfileId: z.string().uuid().optional(),
  importedDocumentId: z.string().uuid().optional(),
  errorMessage: z.string().trim().max(2000).optional(),
  reviewNotes: z.string().trim().max(2000).optional()
});

const ensureCanReadDevices = (context: DeviceAccessContext) => {
  if (context.member.profileAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get medical devices' });
  }
};

const ensureCanWriteDevices = (context: DeviceAccessContext) => {
  if (context.member.profileAccessLevel !== 'WRITE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to manage medical devices' });
  }
};

const getProfileDevice = async (deviceId: string, profileId: string) => {
  const foundDevice = await db.query.medicalDevice.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.id, deviceId), operators.eq(fields.profileId, profileId));
    }
  });

  if (!foundDevice) {
    throw new ORPCError('NOT_FOUND', { message: 'Medical device not found' });
  }

  return foundDevice;
};

const ensureProfileDocument = async (documentId: string | undefined, profileId: string) => {
  if (!documentId) {
    return;
  }

  const foundDocument = await db.query.document.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.id, documentId), operators.eq(fields.profileId, profileId));
    }
  });

  if (!foundDocument) {
    throw new ORPCError('NOT_FOUND', { message: 'Linked document not found' });
  }
};

const ensureMatchedProfile = (matchedProfileId: string | undefined, profileId: string) => {
  if (matchedProfileId && matchedProfileId !== profileId) {
    throw new ORPCError('FORBIDDEN', { message: 'Matched profile must be the active profile' });
  }
};

const ensureNoDuplicateImport = async ({
  deviceId,
  profileId,
  sourceProtocol,
  importedDocumentId,
  sourceFilename,
  patientIdentifier
}: {
  deviceId: string;
  profileId: string;
  sourceProtocol: MedicalDeviceProtocolValue;
  importedDocumentId?: string | null;
  sourceFilename?: string | null;
  patientIdentifier?: string | null;
}) => {
  if (!importedDocumentId && !sourceFilename && !patientIdentifier) {
    return;
  }

  const duplicateImport = await db.query.medicalDeviceImport.findFirst({
    where(fields, operators) {
      const importedDocumentFilter = importedDocumentId
        ? operators.eq(fields.importedDocumentId, importedDocumentId)
        : undefined;
      const sourceFilenameFilter = sourceFilename ? operators.eq(fields.sourceFilename, sourceFilename) : undefined;
      const patientIdentifierFilter = patientIdentifier
        ? operators.eq(fields.patientIdentifier, patientIdentifier)
        : undefined;
      const duplicateFilter =
        importedDocumentFilter && sourceFilenameFilter && patientIdentifierFilter
          ? operators.or(importedDocumentFilter, sourceFilenameFilter, patientIdentifierFilter)
          : importedDocumentFilter && sourceFilenameFilter
            ? operators.or(importedDocumentFilter, sourceFilenameFilter)
            : importedDocumentFilter && patientIdentifierFilter
              ? operators.or(importedDocumentFilter, patientIdentifierFilter)
              : sourceFilenameFilter && patientIdentifierFilter
                ? operators.or(sourceFilenameFilter, patientIdentifierFilter)
                : (importedDocumentFilter ?? sourceFilenameFilter ?? patientIdentifierFilter);

      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.deviceId, deviceId),
        operators.eq(fields.sourceProtocol, sourceProtocol),
        duplicateFilter
      );
    }
  });

  if (duplicateImport) {
    throw new ORPCError('BAD_REQUEST', { message: 'Duplicate device import detected' });
  }
};

const create = o
  .use(profileMiddleware)
  .input(createMedicalDeviceInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    const [newDevice] = await db
      .insert(medicalDevice)
      .values({
        ...input,
        profileId: context.profile.id
      })
      .returning();

    if (!newDevice) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create medical device' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newDevice.id,
      changes: input
    });

    return newDevice;
  });

const update = o
  .use(profileMiddleware)
  .input(updateMedicalDeviceInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    const { id, ...updates } = input;

    const [updatedDevice] = await db
      .update(medicalDevice)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(medicalDevice.id, id), eq(medicalDevice.profileId, context.profile.id)))
      .returning();

    if (!updatedDevice) {
      throw new ORPCError('NOT_FOUND', { message: 'Medical device not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedDevice;
  });

const destroy = o
  .use(profileMiddleware)
  .input(z.object({ id: z.string().uuid() }))
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    const [deletedDevice] = await db
      .delete(medicalDevice)
      .where(and(eq(medicalDevice.id, input.id), eq(medicalDevice.profileId, context.profile.id)))
      .returning();

    if (!deletedDevice) {
      throw new ORPCError('NOT_FOUND', { message: 'Medical device not found' });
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
    ensureCanReadDevices(context);

    const foundDevice = await db.query.medicalDevice.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.id), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundDevice) {
      throw new ORPCError('NOT_FOUND', { message: 'Medical device not found' });
    }

    await trackAccess({
      context,
      action: 'READ',
      resourceType: 'OTHER',
      resourceId: input.id
    });

    return foundDevice;
  });

const getAll = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanReadDevices(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.medicalDevice.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });
  });

const createImport = o
  .use(profileMiddleware)
  .input(createMedicalDeviceImportInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    await getProfileDevice(input.deviceId, context.profile.id);
    await ensureProfileDocument(input.importedDocumentId ?? undefined, context.profile.id);
    await ensureNoDuplicateImport({
      deviceId: input.deviceId,
      profileId: context.profile.id,
      sourceProtocol: input.sourceProtocol ?? 'UNKNOWN',
      importedDocumentId: input.importedDocumentId,
      sourceFilename: input.sourceFilename,
      patientIdentifier: input.patientIdentifier
    });

    const [newImport] = await db
      .insert(medicalDeviceImport)
      .values({
        ...input,
        profileId: context.profile.id
      })
      .returning();

    if (!newImport) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create medical device import' });
    }

    return newImport;
  });

const createLevel1Import = o
  .use(profileMiddleware)
  .input(level1ImportSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    await getProfileDevice(input.deviceId, context.profile.id);
    await ensureProfileDocument(input.importedDocumentId, context.profile.id);

    const inferredProtocol = inferProtocolFromFilename(input.sourceFilename);
    const sourceProtocol = input.sourceProtocol ?? (isLevel1Protocol(inferredProtocol) ? inferredProtocol : 'MANUAL');
    const payloadSummary = buildLevel1PayloadSummary({
      ...input,
      sourceProtocol
    });
    const status = input.patientIdentifier || input.importedDocumentId ? 'MATCHED' : 'NEEDS_REVIEW';

    await ensureNoDuplicateImport({
      deviceId: input.deviceId,
      profileId: context.profile.id,
      sourceProtocol,
      importedDocumentId: input.importedDocumentId,
      sourceFilename: input.sourceFilename,
      patientIdentifier: input.patientIdentifier
    });

    const [newImport] = await db
      .insert(medicalDeviceImport)
      .values({
        deviceId: input.deviceId,
        profileId: context.profile.id,
        importedDocumentId: input.importedDocumentId,
        sourceFilename: input.sourceFilename,
        sourceProtocol,
        patientIdentifier: input.patientIdentifier,
        status,
        payloadSummary
      })
      .returning();

    if (!newImport) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create Level 1 import' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newImport.id,
      changes: payloadSummary
    });

    await emitClinicalOperationsEvent({
      context,
      type: 'DEVICE_IMPORT_CREATED',
      aggregateType: 'medicalDeviceImport',
      aggregateId: newImport.id,
      idempotencyKey: `device-import-created:${newImport.id}`,
      payload: payloadSummary as Record<string, unknown>,
      reviewItem: {
        kind: 'DEVICE_IMPORT',
        status: status === 'NEEDS_REVIEW' ? 'OPEN' : 'IN_PROGRESS',
        priority: status === 'NEEDS_REVIEW' ? 'HIGH' : 'MEDIUM',
        title: input.sourceFilename ?? 'Level 1 device import',
        summary: `Review ${sourceProtocol} import before it enters the patient timeline.`,
        sourceType: 'DEVICE_IMPORT',
        sourceId: newImport.id,
        sourceLabel: input.sourceFilename,
        assignedRole: 'TECHNICIAN',
        metadata: payloadSummary
      }
    });

    return newImport;
  });

const createHl7Import = o
  .use(profileMiddleware)
  .input(hl7ImportSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    await getProfileDevice(input.deviceId, context.profile.id);
    await ensureProfileDocument(input.importedDocumentId, context.profile.id);

    const payloadSummary = summarizeHl7Message({ message: input.message });
    const patientIdentifier = payloadSummary.patientIdentifier;

    await ensureNoDuplicateImport({
      deviceId: input.deviceId,
      profileId: context.profile.id,
      sourceProtocol: 'HL7',
      importedDocumentId: input.importedDocumentId,
      sourceFilename: input.sourceFilename,
      patientIdentifier
    });

    const [newImport] = await db
      .insert(medicalDeviceImport)
      .values({
        deviceId: input.deviceId,
        profileId: context.profile.id,
        importedDocumentId: input.importedDocumentId,
        sourceFilename: input.sourceFilename,
        sourceProtocol: 'HL7',
        patientIdentifier,
        status: patientIdentifier || input.importedDocumentId ? 'MATCHED' : 'NEEDS_REVIEW',
        payloadSummary
      })
      .returning();

    if (!newImport) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create HL7 import' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newImport.id,
      changes: payloadSummary
    });

    await emitClinicalOperationsEvent({
      context,
      type: 'DEVICE_IMPORT_CREATED',
      aggregateType: 'medicalDeviceImport',
      aggregateId: newImport.id,
      idempotencyKey: `hl7-import-created:${newImport.id}`,
      payload: payloadSummary as Record<string, unknown>,
      reviewItem: {
        kind: 'DEVICE_IMPORT',
        status: patientIdentifier || input.importedDocumentId ? 'IN_PROGRESS' : 'OPEN',
        priority: 'HIGH',
        title: input.sourceFilename ?? 'HL7 message import',
        summary: 'Review HL7 patient match and map result into the patient record.',
        sourceType: 'DEVICE_IMPORT',
        sourceId: newImport.id,
        sourceLabel: input.sourceFilename,
        assignedRole: 'TECHNICIAN',
        metadata: payloadSummary
      }
    });

    return newImport;
  });

const createDicomImport = o
  .use(profileMiddleware)
  .input(dicomImportSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    await getProfileDevice(input.deviceId, context.profile.id);
    await ensureProfileDocument(input.importedDocumentId, context.profile.id);

    const payloadSummary = summarizeDicomMetadata(input.metadata);

    await ensureNoDuplicateImport({
      deviceId: input.deviceId,
      profileId: context.profile.id,
      sourceProtocol: 'DICOM',
      importedDocumentId: input.importedDocumentId,
      sourceFilename: input.sourceFilename,
      patientIdentifier: input.metadata.patientIdentifier
    });

    const [newImport] = await db
      .insert(medicalDeviceImport)
      .values({
        deviceId: input.deviceId,
        profileId: context.profile.id,
        importedDocumentId: input.importedDocumentId,
        sourceFilename: input.sourceFilename,
        sourceProtocol: 'DICOM',
        patientIdentifier: input.metadata.patientIdentifier,
        status: input.metadata.patientIdentifier || input.importedDocumentId ? 'MATCHED' : 'NEEDS_REVIEW',
        payloadSummary
      })
      .returning();

    if (!newImport) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Failed to create DICOM import' });
    }

    await trackAccess({
      context,
      action: 'CREATE',
      resourceType: 'OTHER',
      resourceId: newImport.id,
      changes: payloadSummary
    });

    await emitClinicalOperationsEvent({
      context,
      type: 'DEVICE_IMPORT_CREATED',
      aggregateType: 'medicalDeviceImport',
      aggregateId: newImport.id,
      idempotencyKey: `dicom-import-created:${newImport.id}`,
      payload: payloadSummary as Record<string, unknown>,
      reviewItem: {
        kind: 'DEVICE_IMPORT',
        status: input.metadata.patientIdentifier || input.importedDocumentId ? 'IN_PROGRESS' : 'OPEN',
        priority: 'HIGH',
        title: input.sourceFilename ?? 'DICOM study import',
        summary: 'Review DICOM metadata and connect the imaging source to the patient timeline.',
        sourceType: 'DEVICE_IMPORT',
        sourceId: newImport.id,
        sourceLabel: input.sourceFilename,
        assignedRole: 'TECHNICIAN',
        metadata: payloadSummary
      }
    });

    return newImport;
  });

const updateImport = o
  .use(profileMiddleware)
  .input(updateMedicalDeviceImportInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    const { id, ...updates } = input;

    if (updates.deviceId) {
      await getProfileDevice(updates.deviceId, context.profile.id);
    }

    await ensureProfileDocument(updates.importedDocumentId ?? undefined, context.profile.id);
    ensureMatchedProfile(updates.matchedProfileId ?? undefined, context.profile.id);

    const [updatedImport] = await db
      .update(medicalDeviceImport)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(medicalDeviceImport.id, id), eq(medicalDeviceImport.profileId, context.profile.id)))
      .returning();

    if (!updatedImport) {
      throw new ORPCError('NOT_FOUND', { message: 'Medical device import not found' });
    }

    return updatedImport;
  });

const getReviewQueue = o
  .use(profileMiddleware)
  .input(reviewQueueInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanReadDevices(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.medicalDeviceImport.findMany({
      where(fields, operators) {
        const filters = [
          operators.eq(fields.profileId, context.profile.id),
          operators.eq(fields.status, input?.status ?? 'NEEDS_REVIEW')
        ];

        if (input?.deviceId) {
          filters.push(operators.eq(fields.deviceId, input.deviceId));
        }

        return operators.and(...filters);
      },
      orderBy: (fields, { desc }) => desc(fields.receivedAt),
      limit,
      offset
    });
  });

const markImportReviewed = o
  .use(profileMiddleware)
  .input(markImportReviewedSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteDevices(context);

    await ensureProfileDocument(input.importedDocumentId, context.profile.id);
    ensureMatchedProfile(input.matchedProfileId, context.profile.id);

    const [updatedImport] = await db
      .update(medicalDeviceImport)
      .set({
        importedDocumentId: input.importedDocumentId,
        matchedProfileId: input.matchedProfileId ?? context.profile.id,
        status: input.status,
        errorMessage: ['FAILED', 'DUPLICATE'].includes(input.status) ? input.errorMessage : undefined,
        processedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(medicalDeviceImport.id, input.id), eq(medicalDeviceImport.profileId, context.profile.id)))
      .returning();

    if (!updatedImport) {
      throw new ORPCError('NOT_FOUND', { message: 'Medical device import not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: updatedImport.id,
      changes: {
        status: input.status,
        importedDocumentId: input.importedDocumentId,
        matchedProfileId: input.matchedProfileId ?? context.profile.id,
        reviewNotes: input.reviewNotes
      }
    });

    await emitClinicalOperationsEvent({
      context,
      type: 'DEVICE_IMPORT_REVIEWED',
      aggregateType: 'medicalDeviceImport',
      aggregateId: updatedImport.id,
      idempotencyKey: `device-import-reviewed:${updatedImport.id}:${input.status}`,
      payload: {
        status: input.status,
        importedDocumentId: input.importedDocumentId,
        matchedProfileId: input.matchedProfileId ?? context.profile.id,
        reviewNotes: input.reviewNotes
      },
      timeline:
        input.status === 'IMPORTED'
          ? {
              kind: 'DEVICE_RESULT_IMPORTED',
              title: updatedImport.sourceFilename ?? 'Device result imported',
              summary: `Approved ${updatedImport.sourceProtocol} result for patient timeline.`,
              sourceLabel: updatedImport.sourceFilename ?? updatedImport.sourceProtocol,
              decisionTitle: 'Device import approved',
              decision: 'Import accepted into the patient record.',
              rationale: input.reviewNotes ?? 'Manual review completed.'
            }
          : undefined
    });

    return updatedImport;
  });

const getImports = o
  .use(profileMiddleware)
  .input(
    z
      .object({
        deviceId: z.string().uuid().optional(),
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0)
      })
      .optional()
  )
  .handler(async ({ input, context }) => {
    ensureCanReadDevices(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.medicalDeviceImport.findMany({
      where(fields, operators) {
        const profileFilter = operators.eq(fields.profileId, context.profile.id);
        if (!input?.deviceId) {
          return profileFilter;
        }
        return operators.and(profileFilter, operators.eq(fields.deviceId, input.deviceId));
      },
      orderBy: (fields, { desc }) => desc(fields.createdAt),
      limit,
      offset
    });
  });

export const deviceRouter = {
  create,
  update,
  destroy,
  getById,
  getAll,
  createImport,
  createLevel1Import,
  createHl7Import,
  createDicomImport,
  updateImport,
  getReviewQueue,
  markImportReviewed,
  getImports
};
