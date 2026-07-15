import type { Appointment, Document, Encounter, FormDefinition, FormResponse, History, MedicalDeviceImport, PatientClinicEnrollment, Profile, ReviewItem, WearableMetricDaily, WorkflowTask, WorkflowTransition } from '@repo/database/schema';
import type {
  FhirAppointment,
  FhirAuditEvent,
  FhirConsent,
  FhirDocumentReference,
  FhirEncounter,
  FhirObservation,
  FhirPatient,
  FhirProvenance,
  FhirQuestionnaire,
  FhirQuestionnaireResponse,
  FhirTask
} from './types';

const MEDIC_SYSTEM = 'https://medic.pub/fhir';

const clean = (value: string | null | undefined) => value?.trim() || undefined;

const patientReference = (profileId: string, display?: string) => ({
  reference: `Patient/${profileId}`,
  ...(display ? { display } : {})
});

export const toFhirPatient = (profile: Profile): FhirPatient => {
  const fullName = [profile.firstName, profile.lastName].map(clean).filter(Boolean).join(' ');

  return {
    resourceType: 'Patient',
    id: profile.id,
    identifier: [{ system: `${MEDIC_SYSTEM}/profile-id`, value: profile.id }],
    name: [
      {
        use: 'official',
        family: clean(profile.lastName),
        given: clean(profile.firstName) ? [profile.firstName.trim()] : undefined,
        text: fullName || undefined
      }
    ],
    telecom: [
      ...(clean(profile.email) ? [{ system: 'email' as const, value: profile.email.trim(), use: 'home' as const }] : []),
      ...(clean(profile.phoneNumber) ? [{ system: 'phone' as const, value: profile.phoneNumber.trim(), use: 'mobile' as const }] : [])
    ],
    gender: normalizeGender(profile.gender),
    birthDate: clean(profile.dateOfBirth),
    address: clean(profile.address) ? [{ text: profile.address.trim() }] : undefined
  };
};

export const toFhirDocumentReference = (
  document: Document,
  options: { contentType?: string; signedUrl?: string; patientDisplay?: string } = {}
): FhirDocumentReference => ({
  resourceType: 'DocumentReference',
  id: document.id,
  status: 'current',
  type: {
    coding: [
      {
        system: `${MEDIC_SYSTEM}/document-type`,
        code: document.type,
        display: document.type.replaceAll('_', ' ').toLowerCase()
      }
    ],
    text: document.type
  },
  subject: patientReference(document.profileId, options.patientDisplay),
  date: document.timestamp,
  description: clean(document.description),
  content: [
    {
      attachment: {
        contentType: options.contentType,
        title: document.title,
        url: options.signedUrl
      }
    }
  ],
  context: {
    sourcePatientInfo: patientReference(document.profileId, options.patientDisplay)
  }
});

export const toFhirAppointment = (
  appointment: Appointment,
  options: { patientDisplay?: string; doctorDisplay?: string } = {}
): FhirAppointment => ({
  resourceType: 'Appointment',
  id: appointment.id,
  status: mapAppointmentStatus(appointment.status),
  appointmentType: {
    coding: [
      {
        system: `${MEDIC_SYSTEM}/appointment-type`,
        code: appointment.type,
        display: appointment.type.replaceAll('_', ' ').toLowerCase()
      }
    ],
    text: appointment.type
  },
  description: clean(appointment.description) || appointment.title,
  start: appointment.startDate,
  end: appointment.endDate,
  participant: [
    {
      actor: patientReference(appointment.profileId, options.patientDisplay),
      status: 'accepted'
    },
    ...(appointment.doctorId
      ? [
          {
            actor: {
              reference: `Practitioner/${appointment.doctorId}`,
              ...(options.doctorDisplay ? { display: options.doctorDisplay } : {})
            },
            status: 'accepted' as const
          }
        ]
      : [])
  ]
});

export const wearableMetricToFhirObservation = (
  metric: WearableMetricDaily,
  options: { patientDisplay?: string; connectionDisplay?: string } = {}
): FhirObservation => ({
  resourceType: 'Observation',
  id: metric.id,
  status: 'final',
  code: {
    coding: [
      {
        system: `${MEDIC_SYSTEM}/wearable-metric-kind`,
        code: metric.kind,
        display: metric.kind.replaceAll('_', ' ').toLowerCase()
      }
    ],
    text: metric.kind
  },
  subject: patientReference(metric.profileId, options.patientDisplay),
  effectiveDateTime: metric.measuredOn,
  valueQuantity: {
    value: metric.value,
    unit: metric.unit
  },
  device: metric.connectionId
    ? {
        reference: `Device/${metric.connectionId}`,
        ...(options.connectionDisplay ? { display: options.connectionDisplay } : {})
      }
    : undefined
});

export const deviceImportToFhirObservation = (
  deviceImport: MedicalDeviceImport,
  options: { patientDisplay?: string; deviceDisplay?: string; codeText?: string; value?: number; unit?: string } = {}
): FhirObservation => ({
  resourceType: 'Observation',
  id: deviceImport.id,
  status: deviceImport.status === 'IMPORTED' ? 'final' : 'preliminary',
  code: {
    coding: [
      {
        system: `${MEDIC_SYSTEM}/device-import-protocol`,
        code: deviceImport.sourceProtocol,
        display: deviceImport.sourceProtocol.replaceAll('_', ' ').toLowerCase()
      }
    ],
    text: options.codeText || deviceImport.sourceProtocol
  },
  subject: patientReference(deviceImport.matchedProfileId || deviceImport.profileId, options.patientDisplay),
  effectiveDateTime: deviceImport.processedAt || deviceImport.receivedAt,
  valueQuantity:
    typeof options.value === 'number' && options.unit
      ? {
          value: options.value,
          unit: options.unit
        }
      : undefined,
  device: {
    reference: `Device/${deviceImport.deviceId}`,
    ...(options.deviceDisplay ? { display: options.deviceDisplay } : {})
  }
});

export const reviewItemToFhirTask = (reviewItem: ReviewItem): FhirTask => ({
  resourceType: 'Task',
  id: reviewItem.id,
  status: mapReviewItemStatus(reviewItem.status),
  intent: 'order',
  priority: mapReviewItemPriority(reviewItem.priority),
  code: {
    coding: [
      {
        system: `${MEDIC_SYSTEM}/review-item-kind`,
        code: reviewItem.kind,
        display: reviewItem.kind.replaceAll('_', ' ').toLowerCase()
      }
    ],
    text: reviewItem.kind
  },
  description: reviewItem.summary || reviewItem.title,
  for: patientReference(reviewItem.profileId),
  focus:
    reviewItem.sourceId && reviewItem.sourceType !== 'OTHER'
      ? {
          reference: `${reviewItem.sourceType}/${reviewItem.sourceId}`,
          ...(reviewItem.sourceLabel ? { display: reviewItem.sourceLabel } : {})
        }
      : undefined,
  owner: reviewItem.assignedUserId ? { reference: `Practitioner/${reviewItem.assignedUserId}` } : undefined,
  executionPeriod: {
    start: reviewItem.createdAt || undefined,
    end: reviewItem.resolvedAt || undefined
  }
});

export const encounterToFhirEncounter = (encounter: Encounter): FhirEncounter => ({
  resourceType: 'Encounter', id: encounter.fhirResourceId || encounter.id,
  status: encounter.status === 'IN_PROGRESS' ? 'in-progress' : encounter.status === 'FINISHED' ? 'finished'
    : encounter.status === 'CANCELLED' ? 'cancelled' : encounter.status === 'ENTERED_IN_ERROR' ? 'entered-in-error' : 'planned',
  class: { system: `${MEDIC_SYSTEM}/encounter-class`, code: encounter.type, display: encounter.type },
  subject: patientReference(encounter.profileId),
  serviceType: encounter.specialtyDefinitionId ? { coding: [{ system: `${MEDIC_SYSTEM}/specialty`,
    code: encounter.specialtyDefinitionId }], text: encounter.type } : undefined,
  participant: encounter.practitionerUserId ? [{ individual: { reference: `Practitioner/${encounter.practitionerUserId}` } }] : undefined,
  period: { start: encounter.startedAt || undefined, end: encounter.endedAt || undefined },
  appointment: encounter.appointmentId ? [{ reference: `Appointment/${encounter.appointmentId}` }] : undefined,
  location: encounter.locationId ? [{ location: { reference: `Location/${encounter.locationId}` } }] : undefined
});

export const workflowTaskToFhirTask = (task: WorkflowTask, profileId: string): FhirTask => ({
  resourceType: 'Task', id: task.id,
  status: task.status === 'ASSIGNED' ? 'accepted' : task.status === 'IN_PROGRESS' ? 'in-progress'
    : task.status === 'COMPLETED' ? 'completed' : task.status === 'CANCELLED' ? 'cancelled' : 'requested',
  intent: 'plan',
  priority: task.priority === 'URGENT' ? 'stat' : task.priority === 'HIGH' ? 'urgent' : 'routine',
  code: { coding: [{ system: `${MEDIC_SYSTEM}/workflow-task-kind`, code: task.kind }], text: task.kind },
  description: task.title, for: patientReference(profileId),
  focus: { reference: `WorkflowRun/${task.workflowRunId}` },
  owner: task.assignedUserId ? { reference: `Practitioner/${task.assignedUserId}` } : undefined,
  executionPeriod: { start: task.createdAt || undefined, end: task.completedAt || undefined }
});

export const formDefinitionToFhirQuestionnaire = (form: FormDefinition): FhirQuestionnaire => ({
  resourceType: 'Questionnaire',
  id: form.id,
  url: `${MEDIC_SYSTEM}/Questionnaire/${form.key}`,
  version: form.version,
  name: form.key,
  title: form.title,
  status: form.status === 'PUBLISHED' ? 'active' : form.status === 'RETIRED' ? 'retired' : 'draft',
  date: form.publishedAt || form.updatedAt || undefined,
  description: clean(form.description),
  item: extractQuestionnaireItems(form.schema)
});

export const formResponseToFhirQuestionnaireResponse = (
  response: FormResponse,
  form?: Pick<FormDefinition, 'key'>
): FhirQuestionnaireResponse => ({
  resourceType: 'QuestionnaireResponse',
  id: response.id,
  questionnaire: form ? `${MEDIC_SYSTEM}/Questionnaire/${form.key}` : undefined,
  status:
    response.status === 'COMPLETED' || response.status === 'SIGNED'
      ? 'completed'
      : response.status === 'AMENDED'
        ? 'amended'
        : response.status === 'SUPERSEDED'
          ? 'stopped'
          : 'in-progress',
  subject: patientReference(response.profileId),
  encounter: response.encounterId ? { reference: `Encounter/${response.encounterId}` } : undefined,
  authored: response.signedAt || response.updatedAt || undefined,
  author: response.authoredBy ? { reference: `Practitioner/${response.authoredBy}` } : undefined,
  item: extractQuestionnaireResponseItems(response.response)
});

export const workflowTransitionToFhirProvenance = (
  transition: WorkflowTransition,
  profileId: string
): FhirProvenance => ({
  resourceType: 'Provenance',
  id: transition.id,
  target: [
    { reference: `WorkflowRun/${transition.workflowRunId}` },
    ...(transition.workflowStepRunId ? [{ reference: `WorkflowStepRun/${transition.workflowStepRunId}` }] : []),
    patientReference(profileId)
  ],
  occurredDateTime: transition.occurredAt,
  recorded: transition.occurredAt,
  activity: {
    coding: [{ system: `${MEDIC_SYSTEM}/workflow-transition-action`, code: transition.action }],
    text: transition.reason || transition.action
  },
  agent: [
    transition.actorUserId
      ? {
          type: { coding: [{ system: `${MEDIC_SYSTEM}/provenance-agent-type`, code: 'practitioner' }] },
          who: { reference: `Practitioner/${transition.actorUserId}` }
        }
      : {
          type: { coding: [{ system: `${MEDIC_SYSTEM}/provenance-agent-type`, code: 'system' }] },
          who: { reference: 'Application/medic-pub', display: 'Medic.pub workflow service' }
        }
  ],
  entity: transition.fromStepKey
    ? [{ role: 'source', what: { reference: `WorkflowStep/${transition.fromStepKey}` } }]
    : undefined
});

export const enrollmentToFhirConsent = (enrollment: PatientClinicEnrollment): FhirConsent => ({
  resourceType: 'Consent',
  id: enrollment.id,
  status: mapEnrollmentConsentStatus(enrollment.consentState),
  scope: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/consentscope', code: 'patient-privacy' }] },
  category: [{ coding: [{ system: `${MEDIC_SYSTEM}/consent-category`, code: 'clinic-enrollment' }] }],
  patient: patientReference(enrollment.profileId),
  dateTime: enrollment.enrolledAt || enrollment.updatedAt || undefined,
  organization: [
    { reference: `Organization/${enrollment.organizationId}` },
    { reference: `Location/${enrollment.clinicId}` }
  ],
  provision: {
    type: enrollment.consentState === 'GRANTED' ? 'permit' : enrollment.consentState === 'RESTRICTED' ? 'deny' : undefined,
    period: { start: enrollment.enrolledAt || undefined, end: enrollment.dischargedAt || undefined }
  }
});

export const historyToFhirAuditEvent = (history: History): FhirAuditEvent => ({
  resourceType: 'AuditEvent',
  id: history.id,
  type: {
    system: `${MEDIC_SYSTEM}/audit-event-type`,
    code: history.resourceType,
    display: history.resourceType.replaceAll('_', ' ').toLowerCase()
  },
  action: mapHistoryAction(history.action),
  recorded: history.timestamp,
  outcome: history.success ? '0' : '8',
  agent: [
    {
      who: {
        reference: `User/${history.userId}`
      },
      requestor: true,
      network: history.ip
        ? {
            address: history.ip,
            type: '2'
          }
        : undefined
    }
  ],
  source: {
    observer: {
      reference: 'Application/medic-pub',
      display: 'Medic.pub'
    }
  },
  entity: history.resourceId
    ? [
        {
          what: {
            reference: `${history.resourceType}/${history.resourceId}`
          },
          name: history.description || undefined,
          description: history.failureReason || undefined
        }
      ]
    : undefined
});

const extractQuestionnaireItems = (schema: unknown): FhirQuestionnaire['item'] => {
  if (!schema || typeof schema !== 'object') return undefined;
  const properties = (schema as { properties?: Record<string, unknown> }).properties;
  if (!properties || typeof properties !== 'object') return undefined;
  const items = Object.entries(properties).map(([key, value]) => {
    const property = (value ?? {}) as { type?: string; title?: string; description?: string };
    return {
      linkId: key,
      text: property.title || property.description || key,
      type: mapJsonSchemaTypeToQuestionnaireItemType(property.type)
    };
  });
  return items.length > 0 ? items : undefined;
};

const mapJsonSchemaTypeToQuestionnaireItemType = (type?: string): string => {
  switch (type) {
    case 'boolean':
      return 'boolean';
    case 'number':
      return 'decimal';
    case 'integer':
      return 'integer';
    case 'object':
    case 'array':
      return 'group';
    default:
      return 'string';
  }
};

const extractQuestionnaireResponseItems = (response: unknown): FhirQuestionnaireResponse['item'] => {
  if (!response || typeof response !== 'object' || Array.isArray(response)) return undefined;
  const items = Object.entries(response as Record<string, unknown>).map(([key, value]) => ({
    linkId: key,
    answer: [
      typeof value === 'boolean'
        ? { valueBoolean: value }
        : typeof value === 'number'
          ? { valueDecimal: value }
          : { valueString: typeof value === 'string' ? value : JSON.stringify(value) }
    ]
  }));
  return items.length > 0 ? items : undefined;
};

const mapEnrollmentConsentStatus = (state: PatientClinicEnrollment['consentState']): FhirConsent['status'] => {
  switch (state) {
    case 'GRANTED':
    case 'RESTRICTED':
      return 'active';
    case 'PENDING':
      return 'proposed';
    case 'REVOKED':
      return 'inactive';
    default:
      return 'draft';
  }
};

const normalizeGender = (gender: string): FhirPatient['gender'] => {
  const normalized = gender.trim().toLowerCase();

  if (['male', 'm', 'homme'].includes(normalized)) return 'male';
  if (['female', 'f', 'femme'].includes(normalized)) return 'female';
  if (['other', 'autre'].includes(normalized)) return 'other';
  return 'unknown';
};

const mapAppointmentStatus = (status: Appointment['status']): FhirAppointment['status'] => {
  switch (status) {
    case 'SCHEDULED':
    case 'CONFIRMED':
      return 'booked';
    case 'COMPLETED':
      return 'fulfilled';
    case 'CANCELLED':
      return 'cancelled';
    case 'NO_SHOW':
      return 'noshow';
    default:
      return 'pending';
  }
};

const mapReviewItemStatus = (status: ReviewItem['status']): FhirTask['status'] => {
  switch (status) {
    case 'OPEN':
      return 'requested';
    case 'ASSIGNED':
      return 'accepted';
    case 'IN_PROGRESS':
      return 'in-progress';
    case 'RESOLVED':
      return 'completed';
    case 'REJECTED':
      return 'rejected';
    case 'DUPLICATE':
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'draft';
  }
};

const mapReviewItemPriority = (priority: ReviewItem['priority']): FhirTask['priority'] => {
  switch (priority) {
    case 'URGENT':
      return 'stat';
    case 'HIGH':
      return 'urgent';
    case 'MEDIUM':
      return 'routine';
    case 'LOW':
      return 'routine';
    default:
      return 'routine';
  }
};

const mapHistoryAction = (action: History['action']): FhirAuditEvent['action'] => {
  switch (action) {
    case 'CREATE':
    case 'GRANT_ACCESS':
      return 'C';
    case 'READ':
    case 'LOGIN':
    case 'LOGOUT':
      return 'R';
    case 'UPDATE':
    case 'SHARE':
      return 'U';
    case 'DELETE':
    case 'REVOKE_ACCESS':
      return 'D';
    case 'EXPORT':
    case 'PRINT':
      return 'E';
    default:
      return undefined;
  }
};
