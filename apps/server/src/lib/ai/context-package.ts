import { toFhirDocumentReference, toFhirPatient } from '../fhir';
import type { PolicyDecision } from '../access-policy';
import type { AiContextEvidence } from './inference-contracts';
import type { AiTaskKind } from './tasks';
import type { Document, Profile, SourceArtifact } from '@repo/database/schema';

export type ClinicalContextPackage = {
  profileId: string;
  purpose: AiTaskKind;
  generatedAt: string;
  policyDecision: PolicyDecision;
  evidenceManifest: Array<{
    evidenceNodeId: string;
    type: AiContextEvidence['type'];
    title: string;
    summary: string;
    sourceArtifactId?: string | null;
    fhirResourceType?: string | null;
    fhirResourceId?: string | null;
    confidence?: number | null;
    contentHash?: string | null;
  }>;
  fhirResources: unknown[];
  deterministicFacts: Record<string, unknown>;
  missingContext: string[];
  sourceArtifacts: Array<{
    id: string;
    kind: SourceArtifact['kind'];
    label: string;
    objectKey?: string | null;
    mimeType?: string | null;
    checksum?: string | null;
  }>;
};

export type BuildClinicalContextPackageInput = {
  profile: Profile;
  taskKind: AiTaskKind;
  policyDecision: PolicyDecision;
  evidence: AiContextEvidence[];
  documents?: Document[];
  sourceArtifacts?: SourceArtifact[];
  deterministicFacts?: Record<string, unknown>;
  missingContext?: string[];
};

export const buildClinicalContextPackage = ({
  profile,
  taskKind,
  policyDecision,
  evidence,
  documents = [],
  sourceArtifacts = [],
  deterministicFacts = {},
  missingContext = []
}: BuildClinicalContextPackageInput): ClinicalContextPackage => {
  const invalidEvidence = evidence.find((item) => item.profileId !== profile.id);
  if (invalidEvidence) {
    throw new Error(`Evidence node ${invalidEvidence.id} does not belong to profile ${profile.id}`);
  }

  const invalidDocument = documents.find((item) => item.profileId !== profile.id);
  if (invalidDocument) {
    throw new Error(`Document ${invalidDocument.id} does not belong to profile ${profile.id}`);
  }

  const invalidArtifact = sourceArtifacts.find((item) => item.profileId !== profile.id);
  if (invalidArtifact) {
    throw new Error(`Source artifact ${invalidArtifact.id} does not belong to profile ${profile.id}`);
  }

  return {
    profileId: profile.id,
    purpose: taskKind,
    generatedAt: new Date().toISOString(),
    policyDecision,
    evidenceManifest: evidence.map((item) => ({
      evidenceNodeId: item.id,
      type: item.type,
      title: item.title,
      summary: item.summary,
      sourceArtifactId: item.sourceArtifactId,
      fhirResourceType: item.fhirResourceType,
      fhirResourceId: item.fhirResourceId,
      confidence: item.confidence,
      contentHash: item.contentHash
    })),
    fhirResources: [
      toFhirPatient(profile),
      ...documents.map((document) =>
        toFhirDocumentReference(document, {
          patientDisplay: `${profile.firstName} ${profile.lastName}`.trim()
        })
      )
    ],
    deterministicFacts: {
      profile: {
        id: profile.id,
        ageKnown: Boolean(profile.dateOfBirth),
        organizationId: profile.organizationId,
        clinicId: profile.clinicId
      },
      documents: documents.map((document) => ({
        id: document.id,
        title: document.title,
        type: document.type,
        source: document.source,
        timestamp: document.timestamp,
        path: document.path
      })),
      ...deterministicFacts
    },
    missingContext,
    sourceArtifacts: sourceArtifacts.map((artifact) => ({
      id: artifact.id,
      kind: artifact.kind,
      label: artifact.label,
      objectKey: artifact.objectKey,
      mimeType: artifact.mimeType,
      checksum: artifact.checksum
    }))
  };
};

export const summarizeClinicalContextPackage = (contextPackage: ClinicalContextPackage): Record<string, unknown> => ({
  profileId: contextPackage.profileId,
  purpose: contextPackage.purpose,
  generatedAt: contextPackage.generatedAt,
  evidenceCount: contextPackage.evidenceManifest.length,
  fhirResourceTypes: contextPackage.fhirResources
    .map((resource) =>
      resource && typeof resource === 'object' && 'resourceType' in resource
        ? (resource as { resourceType?: unknown }).resourceType
        : undefined
    )
    .filter(Boolean),
  sourceArtifactCount: contextPackage.sourceArtifacts.length,
  missingContext: contextPackage.missingContext
});
