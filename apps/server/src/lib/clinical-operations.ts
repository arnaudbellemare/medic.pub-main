import type { Context } from './context';
import {
  clinicalDecision,
  db,
  domainEvent,
  reviewItem,
  sourceArtifact,
  timelineEvent,
  type ReviewItemInsert
} from '@repo/database';

type ClinicalOperationsContext = Context & {
  profile?: {
    id: string;
  };
};

type EmitClinicalEventInput = {
  context: ClinicalOperationsContext;
  type:
    | 'DEVICE_IMPORT_CREATED'
    | 'DEVICE_IMPORT_REVIEWED'
    | 'CONSULTATION_CREATED'
    | 'CONSULTATION_SIGNED'
    | 'DOCUMENT_UPLOADED'
    | 'DOCUMENT_APPROVED'
    | 'STOCK_LOW'
    | 'STOCK_DISPENSED'
    | 'APPOINTMENT_CREATED'
    | 'PORTAL_ITEM_PUBLISHED'
    | 'AUDIT_ARCHIVE_CREATED'
    | 'OTHER';
  aggregateType: string;
  aggregateId?: string;
  idempotencyKey: string;
  payload?: Record<string, unknown>;
  reviewItem?: Omit<ReviewItemInsert, 'profileId'>;
  timeline?: {
    kind:
      | 'DOCUMENT_UPLOADED'
      | 'DEVICE_RESULT_IMPORTED'
      | 'CONSULTATION_CREATED'
      | 'CONSULTATION_SIGNED'
      | 'DIAGNOSIS_UPDATED'
      | 'PRESCRIPTION_ADDED'
      | 'STOCK_DISPENSED'
      | 'APPOINTMENT_OCCURRED'
      | 'PORTAL_SHARED'
      | 'AUDIT_EVENT'
      | 'OTHER';
    title: string;
    summary?: string;
    sourceLabel?: string;
    sourceObjectKey?: string;
    decisionTitle?: string;
    decision?: string;
    rationale?: string;
    deviceName?: string;
    clinicianName?: string;
  };
};

export async function emitClinicalOperationsEvent({
  context,
  type,
  aggregateType,
  aggregateId,
  idempotencyKey,
  payload = {},
  reviewItem: reviewItemInput,
  timeline
}: EmitClinicalEventInput) {
  const profileId = context.profile?.id;

  if (!profileId) {
    return;
  }

  try {
    await db.transaction(async (tx) => {
      const [insertedEvent] = await tx
        .insert(domainEvent)
        .values({
          profileId,
          type,
          aggregateType,
          aggregateId,
          idempotencyKey,
          payload
        })
        .onConflictDoNothing()
        .returning({ id: domainEvent.id });

      if (!insertedEvent) {
        return;
      }

      if (reviewItemInput) {
        await tx
          .insert(reviewItem)
          .values({
            ...reviewItemInput,
            profileId
          })
          .onConflictDoNothing();
      }

      if (timeline) {
        const [artifact] = await tx
          .insert(sourceArtifact)
          .values({
            profileId,
            kind: aggregateTypeToArtifactKind(aggregateType),
            sourceId: aggregateId,
            label: timeline.sourceLabel ?? timeline.title,
            objectKey: timeline.sourceObjectKey,
            capturedBy: context.session?.user.id
          })
          .returning();

        const [decision] = timeline.decisionTitle
          ? await tx
              .insert(clinicalDecision)
              .values({
                profileId,
                title: timeline.decisionTitle,
                rationale: timeline.rationale ?? '',
                decision: timeline.decision ?? '',
                sourceArtifactId: artifact?.id,
                decidedBy: context.session?.user.id,
                decidedAt: new Date().toISOString()
              })
              .returning()
          : [];

        await tx.insert(timelineEvent).values({
          profileId,
          kind: timeline.kind,
          title: timeline.title,
          summary: timeline.summary ?? '',
          sourceArtifactId: artifact?.id,
          clinicalDecisionId: decision?.id,
          actorUserId: context.session?.user.id,
          clinicianName: timeline.clinicianName,
          deviceName: timeline.deviceName,
          metadata: payload
        });
      }
    });
  } catch (error) {
    console.error('Failed to emit clinical operations event:', error);
  }
}

const aggregateTypeToArtifactKind = (aggregateType: string) => {
  if (aggregateType === 'medicalDeviceImport') return 'DEVICE_IMPORT';
  if (aggregateType === 'clinicalSession') return 'CLINICAL_SESSION';
  if (aggregateType === 'document') return 'DOCUMENT';
  if (aggregateType === 'appointment') return 'APPOINTMENT';
  if (aggregateType === 'stockMovement') return 'STOCK_MOVEMENT';
  return 'OTHER';
};
