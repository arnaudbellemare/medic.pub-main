import { createHash } from 'node:crypto';
import {
  and, appointment, clinicalSession, db, desc, document, eq, evidenceEdge, evidenceNode, isNull, or,
  patientClinicEnrollment, profile, reviewItem, sql, timelineEvent
} from '@repo/database';
import type { TenantScope } from './tenant-scope';

export type PatientChangeKind = 'NEW' | 'UPDATED' | 'CORRECTED' | 'RESOLVED' | 'OVERDUE' | 'MISSING';
export type PatientChange = {
  kind: PatientChangeKind;
  category: string;
  summary: string;
  occurredAt: string;
  evidenceNodeIds: string[];
  sourceId?: string;
  requiresReview: boolean;
};

export type PatientContextPackage = {
  profileId: string;
  generatedAt: string;
  anchor: { type: 'LAST_SIGNED_ENCOUNTER' | 'TIMESTAMP'; id?: string; occurredAt: string };
  patient: { displayName: string; dateOfBirthKnown: boolean };
  lastEncounter: { id: string; title: string; occurredAt: string; assessment: string; followUp: string } | null;
  changes: PatientChange[];
  evidence: Array<{
    id: string;
    type: string;
    title: string;
    summary: string;
    authoredAt: string | null;
    signedAt: string | null;
    fhirResourceType: string | null;
    fhirResourceId: string | null;
  }>;
  openItems: Array<{ id: string; title: string; priority: string; dueAt?: string | null }>;
  missingInformation: string[];
  sourceWatermark: string;
};

type DeltaSource = {
  id: string; category: string; summary: string; occurredAt: string; evidenceNodeIds?: string[];
  kind?: PatientChangeKind; requiresReview?: boolean;
};

export type PatientDeltaOptions = {
  /** Evidence node ids that a newer record supersedes; sources backed only by these are excluded. */
  supersededEvidenceNodeIds?: ReadonlySet<string>;
  /** Evidence node ids that supersede an earlier record; sources backed by these are corrections. */
  correctingEvidenceNodeIds?: ReadonlySet<string>;
};

export const buildPatientDelta = (
  anchor: string,
  sources: DeltaSource[],
  options: PatientDeltaOptions = {}
): PatientChange[] => {
  const anchorTime = new Date(anchor).getTime();
  const superseded = options.supersededEvidenceNodeIds ?? new Set<string>();
  const correcting = options.correctingEvidenceNodeIds ?? new Set<string>();
  const unique = new Map<string, PatientChange>();
  for (const source of sources) {
    if (new Date(source.occurredAt).getTime() <= anchorTime) continue;
    const evidenceNodeIds = source.evidenceNodeIds ?? [];
    if (evidenceNodeIds.length > 0 && evidenceNodeIds.every(id => superseded.has(id))) continue;
    const kind =
      source.kind ?? (evidenceNodeIds.some(id => correcting.has(id)) ? 'CORRECTED' : 'NEW');
    const key = `${source.category}:${source.id}`;
    unique.set(key, {
      kind, category: source.category, summary: source.summary,
      occurredAt: source.occurredAt, evidenceNodeIds,
      sourceId: source.id, requiresReview: source.requiresReview ?? (kind === 'CORRECTED')
    });
  }
  return [...unique.values()].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
};

export const buildOverdueChanges = (
  openItems: Array<{ id: string; title: string; dueAt?: string | null }>,
  now: string
): PatientChange[] =>
  openItems
    .filter(item => item.dueAt && item.dueAt < now)
    .map(item => ({
      kind: 'OVERDUE' as const, category: 'OPEN_ITEM', summary: `${item.title} is overdue`,
      occurredAt: item.dueAt!, evidenceNodeIds: [], sourceId: item.id, requiresReview: true
    }));

export const toPreVisitBriefContext = (context: PatientContextPackage) => ({
  anchor: context.anchor,
  lastEncounter: context.lastEncounter,
  recordedChanges: context.changes.map(change => ({
    kind: change.kind, category: change.category, summary: change.summary,
    occurredAt: change.occurredAt, evidenceNodeIds: change.evidenceNodeIds,
    requiresReview: change.requiresReview
  })),
  openItems: context.openItems,
  missingInformation: context.missingInformation,
  sourceWatermark: context.sourceWatermark
});

export const getPatientContext = async ({
  scope, profileId, since
}: { scope: TenantScope; profileId: string; since?: string }): Promise<PatientContextPackage> => {
  const [patient] = await db.select().from(profile).where(eq(profile.id, profileId)).limit(1);
  if (!patient || patient.organizationId !== scope.organizationId) {
    throw new Error('Patient not found in the active organization.');
  }
  if (patient.clinicId !== scope.clinicId) {
    const [enrollment] = await db.select().from(patientClinicEnrollment).where(and(
      eq(patientClinicEnrollment.organizationId, scope.organizationId),
      eq(patientClinicEnrollment.clinicId, scope.clinicId),
      eq(patientClinicEnrollment.profileId, profileId),
      eq(patientClinicEnrollment.status, 'ACTIVE')
    )).limit(1);
    if (!enrollment) throw new Error('Patient is not enrolled in the active clinic.');
  }

  const [lastEncounter] = await db.select().from(clinicalSession).where(and(
    eq(clinicalSession.profileId, profileId), eq(clinicalSession.status, 'SIGNED')
  )).orderBy(desc(clinicalSession.signedAt)).limit(1);
  const anchorAt = since ?? lastEncounter?.signedAt ?? lastEncounter?.createdAt ?? new Date(0).toISOString();

  const [events, documents, appointments, evidence, supersessionEdges, openItems, resolvedItems] = await Promise.all([
    db.select().from(timelineEvent).where(and(eq(timelineEvent.profileId, profileId), sql`${timelineEvent.occurredAt} > ${anchorAt}`)),
    db.select().from(document).where(and(eq(document.profileId, profileId), sql`${document.timestamp} > ${anchorAt}`)),
    db.select().from(appointment).where(and(eq(appointment.profileId, profileId), sql`${appointment.updatedAt} > ${anchorAt}`)),
    db.select().from(evidenceNode).where(and(
      eq(evidenceNode.profileId, profileId),
      or(isNull(evidenceNode.organizationId), eq(evidenceNode.organizationId, scope.organizationId)),
      or(isNull(evidenceNode.clinicId), eq(evidenceNode.clinicId, scope.clinicId)),
      sql`${evidenceNode.createdAt} > ${anchorAt}`
    )),
    db.select().from(evidenceEdge).where(and(
      eq(evidenceEdge.profileId, profileId), eq(evidenceEdge.relationship, 'SUPERSEDES')
    )),
    db.select().from(reviewItem).where(and(
      eq(reviewItem.profileId, profileId), sql`${reviewItem.status} IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')`
    )),
    db.select().from(reviewItem).where(and(
      eq(reviewItem.profileId, profileId), eq(reviewItem.status, 'RESOLVED'), sql`${reviewItem.resolvedAt} > ${anchorAt}`
    ))
  ]);

  const evidenceBySource = new Map<string, string[]>();
  for (const node of evidence) {
    const key = node.sourceArtifactId ?? node.timelineEventId ?? node.id;
    evidenceBySource.set(key, [...(evidenceBySource.get(key) ?? []), node.id]);
  }
  const supersededEvidenceNodeIds = new Set(supersessionEdges.map(edge => edge.toEvidenceNodeId));
  const correctingEvidenceNodeIds = new Set(supersessionEdges.map(edge => edge.fromEvidenceNodeId));
  const sources: DeltaSource[] = [
    ...events.map(event => ({ id: event.id, category: event.kind, summary: event.summary || event.title,
      occurredAt: event.occurredAt, evidenceNodeIds: evidenceBySource.get(event.id) ?? [], requiresReview: false })),
    ...documents.map(item => ({ id: item.id, category: 'DOCUMENT', summary: `${item.title} received`,
      occurredAt: item.timestamp, requiresReview: item.source !== 'SYSTEM_ARCHIVE' })),
    ...appointments.filter(item => item.updatedAt).map(item => ({ id: item.id, category: 'APPOINTMENT',
      summary: `${item.title} is ${item.status.toLowerCase()}`, occurredAt: item.updatedAt!,
      kind: (item.createdAt && item.createdAt <= anchorAt ? 'UPDATED' : 'NEW') as PatientChangeKind,
      requiresReview: false })),
    ...resolvedItems.filter(item => item.resolvedAt).map(item => ({ id: item.id, category: 'OPEN_ITEM',
      summary: `${item.title} was resolved`, occurredAt: item.resolvedAt!,
      kind: 'RESOLVED' as PatientChangeKind, requiresReview: false }))
  ];
  const generatedAt = new Date().toISOString();
  const changes = [
    ...buildPatientDelta(anchorAt, sources, { supersededEvidenceNodeIds, correctingEvidenceNodeIds }),
    ...buildOverdueChanges(openItems, generatedAt),
    ...(lastEncounter || since ? [] : [{
      kind: 'MISSING' as const, category: 'COMPARISON_ANCHOR',
      summary: 'No signed encounter is available as a comparison anchor.',
      occurredAt: generatedAt, evidenceNodeIds: [], requiresReview: true
    }])
  ].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const watermarkPayload = JSON.stringify({ profileId, anchorAt, ids: changes.map(change => change.sourceId) });

  return {
    profileId, generatedAt,
    anchor: { type: since ? 'TIMESTAMP' : 'LAST_SIGNED_ENCOUNTER', id: since ? undefined : lastEncounter?.id, occurredAt: anchorAt },
    patient: { displayName: `${patient.firstName} ${patient.lastName}`.trim(), dateOfBirthKnown: Boolean(patient.dateOfBirth) },
    lastEncounter: lastEncounter ? { id: lastEncounter.id, title: lastEncounter.title,
      occurredAt: lastEncounter.signedAt ?? lastEncounter.createdAt ?? anchorAt, assessment: lastEncounter.assessment,
      followUp: lastEncounter.followUpInstructions } : null,
    changes,
    evidence: evidence.map(node => ({
      id: node.id,
      type: node.type,
      title: node.title,
      summary: node.summary,
      authoredAt: node.authoredAt,
      signedAt: node.signedAt,
      fhirResourceType: node.fhirResourceType,
      fhirResourceId: node.fhirResourceId
    })),
    openItems: openItems.map(item => ({ id: item.id, title: item.title, priority: item.priority, dueAt: item.dueAt })),
    missingInformation: [
      ...(lastEncounter ? [] : ['No signed encounter is available as a comparison anchor.']),
      ...(changes.length === 0 ? ['No approved changes were found after the comparison anchor.'] : [])
    ],
    sourceWatermark: createHash('sha256').update(watermarkPayload).digest('hex')
  };
};
