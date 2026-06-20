import { trackAccess } from '../lib/history-tracker';
import { o } from '../lib/orpc';
import { paginationFields } from '../lib/pagination';
import { evaluateAccessPolicy } from '../lib/access-policy';
import {
  AiGatewayError,
  buildClinicalContextPackage,
  buildDocumentSummarySuggestion,
  documentSummaryOutputSchema,
  persistAiTaskResult,
  prepareAndRunAiTask,
  reviewAiSuggestion,
  type AiContextEvidence,
  type AiTaskKind,
  type AiTaskOutput
} from '../lib/ai';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { ORPCError } from '@orpc/server';
import {
  and,
  db,
  eq,
  document,
  evidenceNode,
  reviewItem,
  reviewItemKindEnum,
  reviewItemPriorityEnum,
  reviewItemStatusEnum,
  sourceArtifact
} from '@repo/database';
import type { Document } from '@repo/database';
import type { PolicyAction, PolicyDecision, PolicyResource, RelationshipType } from '../lib/access-policy';
import { z } from 'zod';

const openReviewStatuses = ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] as const;

const getQueueInputSchema = z
  .object({
    kind: z.enum(reviewItemKindEnum.enumValues).optional(),
    status: z.enum(reviewItemStatusEnum.enumValues).optional(),
    priority: z.enum(reviewItemPriorityEnum.enumValues).optional(),
    includeResolved: z.boolean().default(false),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0)
  })
  .optional();

const resolveReviewItemSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['RESOLVED', 'REJECTED', 'DUPLICATE', 'CANCELLED']),
  resolutionReason: z.string().trim().max(2000).optional()
});

const editableReviewItemStatusSchema = z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS']);

const updateReviewItemInputSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).optional(),
  summary: z.string().trim().max(5000).optional(),
  status: editableReviewItemStatusSchema.optional(),
  priority: z.enum(reviewItemPriorityEnum.enumValues).optional(),
  assignedRole: z.string().trim().max(100).optional(),
  dueAt: z.string().datetime().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

const summarizeDocumentInputSchema = z.object({
  documentId: z.string().uuid(),
  reviewItemId: z.string().uuid().optional(),
  locale: z.string().trim().min(2).max(20).default('en')
});

const localeInputSchema = z
  .object({
    locale: z.string().trim().min(2).max(20).default('en')
  })
  .optional();

const preConsultationBriefInputSchema = z
  .object({
    appointmentId: z.string().uuid().optional(),
    locale: z.string().trim().min(2).max(20).default('en')
  })
  .optional();

const duplicateDocumentInputSchema = z.object({
  documentId: z.string().uuid(),
  locale: z.string().trim().min(2).max(20).default('en')
});

const patientMatchInputSchema = z.object({
  deviceImportId: z.string().uuid(),
  locale: z.string().trim().min(2).max(20).default('en')
});

const reviewAiSuggestionInputSchema = z.object({
  suggestionId: z.string().uuid(),
  decision: z.enum(['ACCEPTED', 'REJECTED']),
  reason: z.string().trim().max(2000).optional()
});

const ensureCanReadReviewItems = (context: {
  member: {
    profileAccessLevel: string;
    diagnosisAccessLevel: string;
    documentAccessLevel: string;
    appointmentAccessLevel: string;
  };
}) => {
  if (
    context.member.profileAccessLevel === 'NONE' &&
    context.member.diagnosisAccessLevel === 'NONE' &&
    context.member.documentAccessLevel === 'NONE' &&
    context.member.appointmentAccessLevel === 'NONE'
  ) {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to get review items' });
  }
};

const ensureCanWriteReviewItems = (context: {
  member: {
    profileAccessLevel: string;
    diagnosisAccessLevel: string;
    documentAccessLevel: string;
  };
}) => {
  if (
    context.member.profileAccessLevel !== 'WRITE' &&
    context.member.diagnosisAccessLevel !== 'WRITE' &&
    context.member.documentAccessLevel !== 'WRITE'
  ) {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to manage review items' });
  }
};

const getQueue = o
  .use(profileMiddleware)
  .input(getQueueInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanReadReviewItems(context);

    const { limit, offset } = paginationFields(input);
    return await db.query.reviewItem.findMany({
      where(fields, operators) {
        const filters = [operators.eq(fields.profileId, context.profile.id)];

        if (input?.kind) {
          filters.push(operators.eq(fields.kind, input.kind));
        }

        if (input?.priority) {
          filters.push(operators.eq(fields.priority, input.priority));
        }

        if (input?.status) {
          filters.push(operators.eq(fields.status, input.status));
        } else if (!input?.includeResolved) {
          filters.push(operators.inArray(fields.status, openReviewStatuses));
        }

        return operators.and(...filters);
      },
      orderBy: (fields, { desc }) => [desc(fields.priority), desc(fields.createdAt)],
      limit,
      offset
    });
  });

const update = o
  .use(profileMiddleware)
  .input(updateReviewItemInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteReviewItems(context);

    const { id, ...updates } = input;

    const [updatedReviewItem] = await db
      .update(reviewItem)
      .set({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(reviewItem.id, id), eq(reviewItem.profileId, context.profile.id)))
      .returning();

    if (!updatedReviewItem) {
      throw new ORPCError('NOT_FOUND', { message: 'Review item not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: id,
      changes: updates
    });

    return updatedReviewItem;
  });

const resolve = o
  .use(profileMiddleware)
  .input(resolveReviewItemSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteReviewItems(context);

    const [updatedReviewItem] = await db
      .update(reviewItem)
      .set({
        status: input.status,
        resolutionReason: input.resolutionReason,
        resolvedBy: context.session?.user.id,
        resolvedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      .where(and(eq(reviewItem.id, input.id), eq(reviewItem.profileId, context.profile.id)))
      .returning();

    if (!updatedReviewItem) {
      throw new ORPCError('NOT_FOUND', { message: 'Review item not found' });
    }

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: input.id,
      changes: {
        status: input.status,
        resolutionReason: input.resolutionReason
      }
    });

    return updatedReviewItem;
  });

const summarizeDocument = o
  .use(profileMiddleware)
  .input(summarizeDocumentInputSchema)
  .handler(async ({ input, context }) => {
    const userId = context.session?.user.id;
    if (!userId) {
      throw new ORPCError('UNAUTHORIZED', { message: 'Authentication required' });
    }

    const foundDocument = await db.query.document.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.documentId), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'Document not found' });
    }

    const policyDecision = evaluateAccessPolicy({
      actor: {
        userId,
        clinicRole: context.member.clinicRole,
        relationship: mapRelationTypeToPolicyRelationship(context.member.relationType),
        moduleAccess: {
          document: context.member.documentAccessLevel,
          history: context.member.historyAccessLevel,
          profile: context.member.profileAccessLevel
        }
      },
      action: 'read',
      resource: 'document',
      context: {
        profileId: context.profile.id,
        organizationId: context.tenant.organizationId,
        clinicId: context.tenant.clinicId,
        sensitive: true
      }
    });

    if (!policyDecision.allowed) {
      throw new ORPCError('UNAUTHORIZED', { message: policyDecision.reason });
    }

    const { artifact, evidence } = await ensureDocumentEvidenceNode({
      document: foundDocument,
      profileId: context.profile.id,
      userId
    });

    const contextPackage = buildClinicalContextPackage({
      profile: context.profile,
      taskKind: 'document-summarization',
      policyDecision,
      evidence: [evidence],
      documents: [foundDocument],
      sourceArtifacts: [artifact],
      deterministicFacts: {
        selectedDocumentId: foundDocument.id,
        selectedDocumentType: foundDocument.type,
        selectedDocumentSource: foundDocument.source
      },
      missingContext: foundDocument.description ? [] : ['document_description']
    });

    try {
      const runResult = await prepareAndRunAiTask({
        profileId: context.profile.id,
        organizationId: context.tenant.organizationId,
        clinicId: context.tenant.clinicId,
        requestedBy: userId,
        policyDecision,
        task: {
          kind: 'document-summarization',
          locale: input.locale,
          patientLabel: 'current-profile'
        },
        evidence: [evidence],
        contextPackage
      });

      if (!runResult.parsedOutput) {
        throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'AI document summary did not return output' });
      }

      const documentSummaryOutput = documentSummaryOutputSchema.parse(runResult.parsedOutput);
      const suggestion = buildDocumentSummarySuggestion(documentSummaryOutput, contextPackage);
      const persisted = await persistAiTaskResult({
        runResult,
        profileId: context.profile.id,
        taskKind: 'document-summarization',
        reviewItemId: input.reviewItemId,
        suggestion
      });

      await trackAccess({
        context,
        action: 'CREATE',
        resourceType: 'OTHER',
        resourceId: persisted.aiSuggestion?.id ?? persisted.inferenceRun.id,
        changes: {
          action: 'AI_DOCUMENT_SUMMARY',
          documentId: foundDocument.id,
          inferenceRunId: persisted.inferenceRun.id,
          aiSuggestionId: persisted.aiSuggestion?.id
        }
      });

      return {
        inferenceRun: persisted.inferenceRun,
        suggestion: persisted.aiSuggestion,
        output: documentSummaryOutput,
        contextSummary: {
          evidenceCount: contextPackage.evidenceManifest.length,
          sourceArtifactCount: contextPackage.sourceArtifacts.length,
          missingContext: contextPackage.missingContext
        }
      };
    } catch (error) {
      if (error instanceof ORPCError) {
        throw error;
      }

      if (error instanceof AiGatewayError) {
        throw new ORPCError('BAD_REQUEST', { message: error.message });
      }

      if (error instanceof z.ZodError) {
        throw new ORPCError('BAD_REQUEST', { message: 'AI output did not match the required document summary schema' });
      }

      throw error;
    }
  });

const prioritizeInbox = o
  .use(profileMiddleware)
  .input(localeInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanReadReviewItems(context);
    const userId = getUserId(context);
    const queueItems = await db.query.reviewItem.findMany({
      where(fields, operators) {
        return operators.and(operators.eq(fields.profileId, context.profile.id), operators.inArray(fields.status, openReviewStatuses));
      },
      limit: 25,
      orderBy: (fields, { desc }) => [desc(fields.priority), desc(fields.createdAt)]
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'clinical-inbox-prioritization',
      locale: input?.locale ?? 'en',
      policyDecision: getPolicyDecision({
        context,
        userId,
        action: 'read',
        resource: 'history',
        sensitive: true
      }),
      contextPackage: buildClinicalContextPackage({
        profile: context.profile,
        taskKind: 'clinical-inbox-prioritization',
        policyDecision: getPolicyDecision({
          context,
          userId,
          action: 'read',
          resource: 'history',
          sensitive: true
        }),
        evidence: [],
        deterministicFacts: { queueItems },
        missingContext: queueItems.length === 0 ? ['open_review_items'] : []
      }),
      suggestion: (output) => ({
        title: 'AI inbox priority suggestion',
        summary: textFrom(output.reason, 'Inbox prioritization suggestion is ready for review.'),
        recommendation: textFrom(output.recommendedAction, 'Review the suggested next action before changing work priority.'),
        metadata: { output }
      })
    });
  });

const detectDuplicateDocument = o
  .use(profileMiddleware)
  .input(duplicateDocumentInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    if (context.member.documentAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to inspect documents' });
    }

    const targetDocument = await db.query.document.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.documentId), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!targetDocument) {
      throw new ORPCError('NOT_FOUND', { message: 'Document not found' });
    }

    const relatedDocuments = await db.query.document.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      limit: 50,
      orderBy: (fields, { desc }) => desc(fields.createdAt)
    });
    const { artifact, evidence } = await ensureDocumentEvidenceNode({
      document: targetDocument,
      profileId: context.profile.id,
      userId
    });
    const policyDecision = getPolicyDecision({
      context,
      userId,
      action: 'read',
      resource: 'document',
      sensitive: true
    });
    const contextPackage = buildClinicalContextPackage({
      profile: context.profile,
      taskKind: 'duplicate-detection',
      policyDecision,
      evidence: [evidence],
      documents: [targetDocument],
      sourceArtifacts: [artifact],
      deterministicFacts: {
        targetDocumentId: targetDocument.id,
        comparableDocuments: relatedDocuments
          .filter((item) => item.id !== targetDocument.id)
          .map((item) => ({ id: item.id, title: item.title, type: item.type, source: item.source, path: item.path, timestamp: item.timestamp }))
      }
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'duplicate-detection',
      locale: input.locale,
      policyDecision,
      evidence: [evidence],
      contextPackage,
      suggestion: (output) => ({
        title: 'AI duplicate detection suggestion',
        summary: textFrom(output.reason, 'Duplicate detection result is ready for review.'),
        recommendation: textFrom(output.recommendedAction, 'Review before marking anything as duplicate.'),
        metadata: { output, targetDocumentId: targetDocument.id }
      })
    });
  });

const suggestPatientMatch = o
  .use(profileMiddleware)
  .input(patientMatchInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    if (context.member.profileAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to match patient imports' });
    }

    const foundImport = await db.query.medicalDeviceImport.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.id, input.deviceImportId), operators.eq(fields.profileId, context.profile.id));
      }
    });

    if (!foundImport) {
      throw new ORPCError('NOT_FOUND', { message: 'Device import not found' });
    }

    const policyDecision = getPolicyDecision({
      context,
      userId,
      action: 'read',
      resource: 'deviceImport',
      sensitive: true
    });
    const contextPackage = buildClinicalContextPackage({
      profile: context.profile,
      taskKind: 'patient-match-suggestion',
      policyDecision,
      evidence: [],
      deterministicFacts: {
        deviceImport: foundImport,
        currentProfileCandidate: {
          id: context.profile.id,
          firstNamePresent: Boolean(context.profile.firstName),
          lastNamePresent: Boolean(context.profile.lastName),
          dateOfBirthPresent: Boolean(context.profile.dateOfBirth)
        }
      },
      missingContext: ['confirmed_patient_match']
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'patient-match-suggestion',
      locale: input.locale,
      policyDecision,
      contextPackage,
      suggestion: (output) => ({
        title: 'AI patient-match suggestion',
        summary: `Suggested profile: ${textFrom(output.suggestedProfileId, 'manual review required')}`,
        recommendation: textFrom(output.recommendedAction, 'Confirm or reject this patient match manually.'),
        metadata: { output, deviceImportId: foundImport.id }
      })
    });
  });

const suggestStockReorder = o
  .use(profileMiddleware)
  .input(localeInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    const policyDecision = evaluateAccessPolicy({
      actor: {
        userId,
        clinicRole: context.member.clinicRole,
        relationship: mapRelationTypeToPolicyRelationship(context.member.relationType),
        moduleAccess: { stock: context.member.clinicRole === 'STOCK_MANAGER' ? 'WRITE' : undefined }
      },
      action: 'read',
      resource: 'stock',
      context: {
        profileId: context.profile.id,
        organizationId: context.tenant.organizationId,
        clinicId: context.tenant.clinicId
      }
    });

    if (!policyDecision.allowed) {
      throw new ORPCError('UNAUTHORIZED', { message: policyDecision.reason });
    }

    const items = await db.query.stockItem.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      limit: 100
    });
    const movements = await db.query.stockMovement.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      limit: 100,
      orderBy: (fields, { desc }) => desc(fields.occurredAt)
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'stock-reorder-prediction',
      locale: input?.locale ?? 'en',
      policyDecision,
      contextPackage: buildClinicalContextPackage({
        profile: context.profile,
        taskKind: 'stock-reorder-prediction',
        policyDecision,
        evidence: [],
        deterministicFacts: { items, recentMovements: movements },
        missingContext: items.length === 0 ? ['stock_items'] : []
      }),
      suggestion: (output) => ({
        title: 'AI stock reorder suggestion',
        summary: `Stock risk: ${textFrom(output.riskLevel, 'needs review')}`,
        recommendation: Array.isArray(output.reorderCandidates)
          ? `Review ${output.reorderCandidates.length} reorder candidate(s); no purchase is automatic.`
          : 'Review stock risk before ordering.',
        metadata: { output }
      })
    });
  });

const createPreConsultationBrief = o
  .use(profileMiddleware)
  .input(preConsultationBriefInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    if (context.member.diagnosisAccessLevel === 'NONE' && context.member.documentAccessLevel === 'NONE') {
      throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to prepare consultation context' });
    }

    const now = new Date();
    const todayIso = now.toISOString();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [documents, sessions, appointments, diagnoses, sharedWearableConnections] = await Promise.all([
      db.query.document.findMany({
        where(fields, operators) {
          return operators.eq(fields.profileId, context.profile.id);
        },
        limit: 20,
        orderBy: (fields, { desc }) => desc(fields.createdAt)
      }),
      db.query.clinicalSession.findMany({
        where(fields, operators) {
          return operators.eq(fields.profileId, context.profile.id);
        },
        limit: 10,
        orderBy: (fields, { desc }) => desc(fields.createdAt)
      }),
      db.query.appointment.findMany({
        where(fields, operators) {
          const filters = [operators.eq(fields.profileId, context.profile.id)];

          if (input?.appointmentId) {
            filters.push(operators.eq(fields.id, input.appointmentId));
          } else {
            filters.push(operators.gte(fields.startDate, todayIso));
          }

          return operators.and(...filters);
        },
        limit: 10,
        orderBy: (fields, { asc }) => asc(fields.startDate)
      }),
      db.query.profileDiagnosis.findMany({
        where(fields, operators) {
          return operators.eq(fields.profileId, context.profile.id);
        },
        limit: 10,
        orderBy: (fields, { desc }) => desc(fields.updatedAt)
      }),
      db.query.wearableConnection.findMany({
        where(fields, operators) {
          return operators.and(
            operators.eq(fields.profileId, context.profile.id),
            operators.eq(fields.sharingStatus, 'SHARED_WITH_CLINIC')
          );
        },
        limit: 10,
        orderBy: (fields, { desc }) => desc(fields.updatedAt)
      })
    ]);

    const selectedAppointment = input?.appointmentId ? appointments[0] : appointments[0] ?? null;
    if (input?.appointmentId && !selectedAppointment) {
      throw new ORPCError('NOT_FOUND', { message: 'Appointment not found' });
    }

    const sharedWearableMetrics =
      sharedWearableConnections.length > 0
        ? await db.query.wearableMetricDaily.findMany({
            where(fields, operators) {
              return operators.and(
                operators.eq(fields.profileId, context.profile.id),
                operators.gte(fields.measuredOn, thirtyDaysAgo.toISOString().slice(0, 10))
              );
            },
            limit: 120,
            orderBy: (fields, { desc }) => desc(fields.measuredOn)
          })
        : [];

    const policyDecision = getPolicyDecision({
      context,
      userId,
      action: 'read',
      resource: 'history',
      sensitive: true
    });
    const contextPackage = buildClinicalContextPackage({
      profile: context.profile,
      taskKind: 'pre-consultation-brief',
      policyDecision,
      evidence: [],
      documents,
      deterministicFacts: {
        selectedAppointment,
        recentSessions: sessions,
        upcomingAppointments: appointments,
        recentDiagnoses: diagnoses,
        sharedWearableConnections: sharedWearableConnections.map((connection) => ({
          id: connection.id,
          provider: connection.provider,
          displayName: connection.displayName,
          status: connection.status,
          sharingStatus: connection.sharingStatus,
          lastSyncedAt: connection.lastSyncedAt
        })),
        sharedWearableMetrics: sharedWearableMetrics.map((metric) => ({
          kind: metric.kind,
          measuredOn: metric.measuredOn,
          value: metric.value,
          unit: metric.unit,
          minValue: metric.minValue,
          maxValue: metric.maxValue,
          averageValue: metric.averageValue,
          sourceConfidence: metric.sourceConfidence
        }))
      },
      missingContext: [
        documents.length === 0 ? 'recent_documents' : null,
        sessions.length === 0 ? 'recent_clinical_sessions' : null,
        diagnoses.length === 0 ? 'recent_diagnoses' : null,
        appointments.length === 0 ? 'upcoming_appointments' : null,
        sharedWearableConnections.length === 0 ? 'clinic_shared_wearables' : null,
        sharedWearableConnections.length > 0 && sharedWearableMetrics.length === 0 ? 'recent_wearable_metrics' : null
      ].filter((item): item is string => Boolean(item))
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'pre-consultation-brief',
      locale: input?.locale ?? 'en',
      policyDecision,
      contextPackage,
      suggestion: (output) => ({
        title: selectedAppointment ? `AI pre-consultation brief: ${selectedAppointment.title}` : 'AI pre-consultation brief',
        summary: textFrom(output.brief, 'Pre-consultation brief is ready for review.'),
        recommendation: 'Review this brief before using it in a consultation or pharmacy handoff.',
        metadata: {
          appointmentId: selectedAppointment?.id,
          appointmentStartDate: selectedAppointment?.startDate,
          sharedWearableConnectionCount: sharedWearableConnections.length,
          sharedWearableMetricCount: sharedWearableMetrics.length,
          diagnosisCount: diagnoses.length,
          documentCount: documents.length,
          output
        }
      })
    });
  });

const createPatientReminder = o
  .use(profileMiddleware)
  .input(localeInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    const appointments = await db.query.appointment.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      limit: 10,
      orderBy: (fields, { desc }) => desc(fields.startDate)
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'patient-reminder-assistant',
      locale: input?.locale ?? 'en',
      policyDecision: getPolicyDecision({
        context,
        userId,
        action: 'read',
        resource: 'appointment',
        sensitive: false
      }),
      contextPackage: buildClinicalContextPackage({
        profile: context.profile,
        taskKind: 'patient-reminder-assistant',
        policyDecision: getPolicyDecision({
          context,
          userId,
          action: 'read',
          resource: 'appointment',
          sensitive: false
        }),
        evidence: [],
        deterministicFacts: { appointments },
        missingContext: appointments.length === 0 ? ['upcoming_appointments'] : []
      }),
      suggestion: (output) => ({
        title: textFrom(output.title, 'AI patient reminder'),
        summary: textFrom(output.message, 'Patient reminder draft is ready for review.'),
        recommendation: 'Approve or edit this reminder before sending it to the patient.',
        metadata: { output }
      })
    });
  });

const summarizeWearableTrend = o
  .use(profileMiddleware)
  .input(localeInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    const policyDecision = evaluateAccessPolicy({
      actor: {
        userId,
        clinicRole: context.member.clinicRole,
        relationship: mapRelationTypeToPolicyRelationship(context.member.relationType)
      },
      action: 'read',
      resource: 'wearable',
      context: {
        profileId: context.profile.id,
        organizationId: context.tenant.organizationId,
        clinicId: context.tenant.clinicId,
        sensitive: true
      }
    });

    if (!policyDecision.allowed) {
      throw new ORPCError('UNAUTHORIZED', { message: policyDecision.reason });
    }

    const metrics = await db.query.wearableMetricDaily.findMany({
      where(fields, operators) {
        return operators.eq(fields.profileId, context.profile.id);
      },
      limit: 90,
      orderBy: (fields, { desc }) => desc(fields.measuredOn)
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'wearable-trend-summary',
      locale: input?.locale ?? 'en',
      policyDecision,
      contextPackage: buildClinicalContextPackage({
        profile: context.profile,
        taskKind: 'wearable-trend-summary',
        policyDecision,
        evidence: [],
        deterministicFacts: { metrics },
        missingContext: metrics.length === 0 ? ['wearable_metrics'] : []
      }),
      suggestion: (output) => ({
        title: 'AI wearable trend summary',
        summary: textFrom(output.trendSummary, 'Wearable trend summary is ready for review.'),
        recommendation: 'Review trend quality and patient sharing permissions before using clinically.',
        metadata: { output }
      })
    });
  });

const planAnalyticsExport = o
  .use(profileMiddleware)
  .input(localeInputSchema)
  .handler(async ({ input, context }) => {
    const userId = getUserId(context);
    if (context.member.clinicRole !== 'ADMIN') {
      throw new ORPCError('UNAUTHORIZED', { message: 'Only admins can plan analytics exports' });
    }

    const policyDecision = getPolicyDecision({
      context,
      userId,
      action: 'export',
      resource: 'admin',
      sensitive: true
    });

    return await runReviewedAiSuggestion({
      context,
      userId,
      taskKind: 'pseudonymized-analytics-export',
      locale: input?.locale ?? 'en',
      policyDecision,
      contextPackage: buildClinicalContextPackage({
        profile: context.profile,
        taskKind: 'pseudonymized-analytics-export',
        policyDecision,
        evidence: [],
        deterministicFacts: {
          availableDomains: ['documents', 'appointments', 'diagnoses', 'wearables', 'stock', 'device_imports', 'audit'],
          directIdentifiersExcluded: true
        }
      }),
      suggestion: (output) => ({
        title: 'AI analytics/export plan',
        summary: textFrom(output.exportSummary, 'Analytics export plan is ready for review.'),
        recommendation: 'Review excluded fields and re-identification risks before exporting.',
        metadata: { output }
      })
    });
  });

const reviewSuggestion = o
  .use(profileMiddleware)
  .input(reviewAiSuggestionInputSchema)
  .handler(async ({ input, context }) => {
    ensureCanWriteReviewItems(context);
    const userId = getUserId(context);
    const result = await reviewAiSuggestion({
      suggestionId: input.suggestionId,
      profileId: context.profile.id,
      reviewedBy: userId,
      decision: input.decision,
      reason: input.reason
    });

    await trackAccess({
      context,
      action: 'UPDATE',
      resourceType: 'OTHER',
      resourceId: input.suggestionId,
      changes: {
        action: 'AI_SUGGESTION_REVIEW',
        decision: input.decision,
        outputEvidenceNodeId: result.outputEvidenceNode?.id
      }
    });

    return result;
  });

const getAiActivity = o.use(profileMiddleware).input(localeInputSchema).handler(async ({ context }) => {
  if (context.member.historyAccessLevel === 'NONE' && context.member.profileAccessLevel === 'NONE') {
    throw new ORPCError('UNAUTHORIZED', { message: 'You are not authorized to view AI activity' });
  }

  return await db.query.aiSuggestion.findMany({
    where(fields, operators) {
      return operators.eq(fields.profileId, context.profile.id);
    },
    limit: 100,
    orderBy: (fields, { desc }) => desc(fields.createdAt)
  });
});

const runReviewedAiSuggestion = async ({
  context,
  userId,
  taskKind,
  locale,
  policyDecision,
  evidence = [],
  contextPackage,
  suggestion
}: {
  context: {
    profile: { id: string };
    tenant: { organizationId?: string | null; clinicId?: string | null };
  };
  userId: string;
  taskKind: AiTaskKind;
  locale: string;
  policyDecision: { allowed: boolean; reason: string; matchedBy?: 'admin' | 'role' | 'relationship' | 'consent' | 'emergency' };
  evidence?: AiContextEvidence[];
  contextPackage: Parameters<typeof prepareAndRunAiTask>[0]['contextPackage'];
  suggestion: (output: Record<string, unknown>) => {
    title: string;
    summary: string;
    recommendation: string;
    metadata?: Record<string, unknown>;
  };
}) => {
  try {
    const runResult = await prepareAndRunAiTask({
      profileId: context.profile.id,
      organizationId: context.tenant.organizationId,
      clinicId: context.tenant.clinicId,
      requestedBy: userId,
      policyDecision,
      task: {
        kind: taskKind,
        locale,
        patientLabel: 'current-profile'
      },
      evidence,
      contextPackage
    });

    if (!runResult.parsedOutput) {
      throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'AI task did not return output' });
    }

    const output = runResult.parsedOutput as Record<string, unknown>;
    const persisted = await persistAiTaskResult({
      runResult,
      profileId: context.profile.id,
      taskKind,
      suggestion: suggestion(output)
    });

    return {
      inferenceRun: persisted.inferenceRun,
      suggestion: persisted.aiSuggestion,
      output
    };
  } catch (error) {
    if (error instanceof ORPCError) {
      throw error;
    }

    if (error instanceof AiGatewayError) {
      throw new ORPCError('BAD_REQUEST', { message: error.message });
    }

    if (error instanceof z.ZodError) {
      throw new ORPCError('BAD_REQUEST', { message: `AI output did not match the required ${taskKind} schema` });
    }

    throw error;
  }
};

const getUserId = (context: { session?: { user?: { id?: string } } | null }): string => {
  const userId = context.session?.user?.id;
  if (!userId) {
    throw new ORPCError('UNAUTHORIZED', { message: 'Authentication required' });
  }
  return userId;
};

const getPolicyDecision = ({
  context,
  userId,
  action,
  resource,
  sensitive,
  moduleAccess
}: {
  context: {
    profile: { id: string };
    tenant: { organizationId?: string | null; clinicId?: string | null };
    member: {
      clinicRole?: string | null;
      relationType: string;
      appointmentAccessLevel?: string;
      diagnosisAccessLevel?: string;
      documentAccessLevel?: string;
      historyAccessLevel?: string;
      memberAccessLevel?: string;
      profileAccessLevel?: string;
    };
  };
  userId: string;
  action: PolicyAction;
  resource: PolicyResource;
  sensitive?: boolean;
  moduleAccess?: Partial<Record<PolicyResource, 'READ' | 'WRITE' | 'NONE'>>;
}): PolicyDecision => {
  const policyDecision = evaluateAccessPolicy({
    actor: {
      userId,
      clinicRole: context.member.clinicRole as never,
      relationship: mapRelationTypeToPolicyRelationship(context.member.relationType),
      moduleAccess: moduleAccess ?? {
        appointment: context.member.appointmentAccessLevel as never,
        diagnosis: context.member.diagnosisAccessLevel as never,
        document: context.member.documentAccessLevel as never,
        history: context.member.historyAccessLevel as never,
        member: context.member.memberAccessLevel as never,
        profile: context.member.profileAccessLevel as never
      }
    },
    action,
    resource,
    context: {
      profileId: context.profile.id,
      organizationId: context.tenant.organizationId,
      clinicId: context.tenant.clinicId,
      sensitive
    }
  });

  if (!policyDecision.allowed) {
    throw new ORPCError('UNAUTHORIZED', { message: policyDecision.reason });
  }

  return policyDecision;
};

const textFrom = (value: unknown, fallback: string): string => (typeof value === 'string' && value.trim() ? value : fallback);

const ensureDocumentEvidenceNode = async ({
  document: foundDocument,
  profileId,
  userId
}: {
  document: Document;
  profileId: string;
  userId: string;
}) => {
  const existingArtifact = await db.query.sourceArtifact.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.kind, 'DOCUMENT'),
        operators.eq(fields.sourceId, foundDocument.id)
      );
    }
  });

  const artifact =
    existingArtifact ??
    (
      await db
        .insert(sourceArtifact)
        .values({
          profileId,
          kind: 'DOCUMENT',
          sourceId: foundDocument.id,
          label: foundDocument.title,
          objectKey: foundDocument.path,
          capturedBy: userId,
          metadata: {
            documentType: foundDocument.type,
            documentSource: foundDocument.source
          }
        })
        .returning()
    )[0];

  if (!artifact) {
    throw new Error('Failed to create source artifact for document AI summary.');
  }

  const existingEvidence = await db.query.evidenceNode.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.type, 'DOCUMENT'),
        operators.eq(fields.sourceArtifactId, artifact.id)
      );
    }
  });

  const documentEvidence =
    existingEvidence ??
    (
      await db
        .insert(evidenceNode)
        .values({
          profileId,
          type: 'DOCUMENT',
          title: foundDocument.title,
          summary: foundDocument.description || `${foundDocument.type} document`,
          sourceArtifactId: artifact.id,
          fhirResourceType: 'DocumentReference',
          fhirResourceId: foundDocument.id,
          authoredBy: userId,
          authoredAt: foundDocument.timestamp,
          metadata: {
            documentId: foundDocument.id,
            documentType: foundDocument.type,
            documentSource: foundDocument.source
          }
        })
        .returning()
    )[0];

  if (!documentEvidence) {
    throw new Error('Failed to create evidence node for document AI summary.');
  }

  return {
    artifact,
    evidence: {
      id: documentEvidence.id,
      profileId: documentEvidence.profileId,
      type: documentEvidence.type,
      title: documentEvidence.title,
      summary: documentEvidence.summary,
      sourceArtifactId: documentEvidence.sourceArtifactId,
      timelineEventId: documentEvidence.timelineEventId,
      clinicalDecisionId: documentEvidence.clinicalDecisionId,
      auditEventId: documentEvidence.auditEventId,
      fhirResourceType: documentEvidence.fhirResourceType,
      fhirResourceId: documentEvidence.fhirResourceId,
      confidence: documentEvidence.confidence,
      contentHash: documentEvidence.contentHash
    }
  };
};

const mapRelationTypeToPolicyRelationship = (relationType: string): RelationshipType => {
  if (relationType === 'OWNER') return 'SELF';
  if (relationType === 'DOCTOR') return 'ASSIGNED_DOCTOR_OF';
  if (relationType === 'FAMILY') return 'FAMILY_HELPER_FOR';
  if (relationType === 'FRIEND') return 'CAREGIVER_FOR';
  return 'CLINIC_STAFF_FOR';
};

export const reviewItemRouter = {
  getQueue,
  update,
  resolve,
  summarizeDocument,
  prioritizeInbox,
  detectDuplicateDocument,
  suggestPatientMatch,
  suggestStockReorder,
  createPreConsultationBrief,
  createPatientReminder,
  summarizeWearableTrend,
  planAnalyticsExport,
  reviewSuggestion,
  getAiActivity
};
