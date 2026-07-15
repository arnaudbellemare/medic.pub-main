import {
  enrollmentToFhirConsent,
  formDefinitionToFhirQuestionnaire,
  formResponseToFhirQuestionnaireResponse,
  workflowTransitionToFhirProvenance
} from './mappers';
import type { FormDefinition, FormResponse, PatientClinicEnrollment, WorkflowTransition } from '@repo/database/schema';
import { describe, expect, it } from 'vitest';

const formDefinition: FormDefinition = {
  id: 'form-1',
  moduleDefinitionId: 'module-1',
  specialtyDefinitionId: null,
  key: 'vad_follow_up_intake',
  version: '1.0.0',
  title: 'VAD follow-up intake',
  description: 'Device parameters and vitals',
  schema: {
    type: 'object',
    properties: {
      pumpSpeed: { type: 'number', title: 'Pump speed' },
      anticoagulationTaken: { type: 'boolean', title: 'Anticoagulation taken' },
      notes: { type: 'string' }
    }
  },
  uiSchema: {},
  terminologyBindings: {},
  validationRules: {},
  status: 'PUBLISHED',
  authoredBy: 'user-1',
  publishedBy: 'user-1',
  publishedAt: '2026-07-01T00:00:00.000Z',
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
  deletedAt: null
};

describe('workflow FHIR projections', () => {
  it('projects a published form definition to an active Questionnaire', () => {
    const questionnaire = formDefinitionToFhirQuestionnaire(formDefinition);
    expect(questionnaire).toMatchObject({
      resourceType: 'Questionnaire',
      status: 'active',
      title: 'VAD follow-up intake',
      version: '1.0.0'
    });
    expect(questionnaire.item).toEqual([
      { linkId: 'pumpSpeed', text: 'Pump speed', type: 'decimal' },
      { linkId: 'anticoagulationTaken', text: 'Anticoagulation taken', type: 'boolean' },
      { linkId: 'notes', text: 'notes', type: 'string' }
    ]);
  });

  it('projects a signed form response to a completed QuestionnaireResponse', () => {
    const response: FormResponse = {
      id: 'response-1',
      formDefinitionId: 'form-1',
      profileId: 'profile-1',
      encounterId: 'encounter-1',
      workflowStepRunId: 'step-run-1',
      status: 'SIGNED',
      response: { pumpSpeed: 5400, anticoagulationTaken: true, notes: 'Stable' },
      contentHash: 'hash',
      authoredBy: 'user-1',
      signedBy: 'user-1',
      signedAt: '2026-07-02T00:00:00.000Z',
      supersedesResponseId: null,
      createdAt: '2026-07-02T00:00:00.000Z',
      updatedAt: '2026-07-02T00:00:00.000Z',
      deletedAt: null
    };
    const projected = formResponseToFhirQuestionnaireResponse(response, { key: 'vad_follow_up_intake' });
    expect(projected).toMatchObject({
      resourceType: 'QuestionnaireResponse',
      status: 'completed',
      subject: { reference: 'Patient/profile-1' },
      encounter: { reference: 'Encounter/encounter-1' }
    });
    expect(projected.item).toContainEqual({ linkId: 'anticoagulationTaken', answer: [{ valueBoolean: true }] });
    expect(
      formResponseToFhirQuestionnaireResponse({ ...response, status: 'SUPERSEDED' }).status
    ).toBe('stopped');
  });

  it('projects a workflow transition to Provenance with the acting practitioner', () => {
    const transition: WorkflowTransition = {
      id: 'transition-1',
      workflowRunId: 'run-1',
      workflowStepRunId: 'step-run-1',
      fromStepKey: 'risk_review',
      toStepKey: 'treatment_review',
      fromRunStatus: 'ACTIVE',
      toRunStatus: 'ACTIVE',
      action: 'continue',
      actorUserId: 'user-1',
      reason: null,
      auditEventId: null,
      idempotencyKey: 'org:clinic:key',
      occurredAt: '2026-07-03T00:00:00.000Z',
      metadata: {}
    };
    const provenance = workflowTransitionToFhirProvenance(transition, 'profile-1');
    expect(provenance).toMatchObject({ resourceType: 'Provenance', recorded: '2026-07-03T00:00:00.000Z' });
    expect(provenance.target).toContainEqual({ reference: 'WorkflowRun/run-1' });
    expect(provenance.agent[0]?.who.reference).toBe('Practitioner/user-1');
    expect(
      workflowTransitionToFhirProvenance({ ...transition, actorUserId: null }, 'profile-1').agent[0]?.who.reference
    ).toBe('Application/medic-pub');
  });

  it('projects enrollment consent states to Consent resources', () => {
    const enrollment: PatientClinicEnrollment = {
      id: 'enrollment-1',
      organizationId: 'org-1',
      clinicId: 'clinic-1',
      profileId: 'profile-1',
      status: 'ACTIVE',
      consentState: 'GRANTED',
      primaryPractitionerUserId: null,
      enrolledAt: '2026-06-01T00:00:00.000Z',
      dischargedAt: null,
      externalIdentifiers: {},
      notes: '',
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
      deletedAt: null
    };
    expect(enrollmentToFhirConsent(enrollment)).toMatchObject({
      resourceType: 'Consent',
      status: 'active',
      patient: { reference: 'Patient/profile-1' },
      provision: { type: 'permit' }
    });
    expect(enrollmentToFhirConsent({ ...enrollment, consentState: 'RESTRICTED' }).provision?.type).toBe('deny');
    expect(enrollmentToFhirConsent({ ...enrollment, consentState: 'REVOKED' }).status).toBe('inactive');
    expect(enrollmentToFhirConsent({ ...enrollment, consentState: 'NOT_RECORDED' }).status).toBe('draft');
  });
});
