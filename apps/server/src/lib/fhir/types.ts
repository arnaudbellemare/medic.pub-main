export type FhirCoding = {
  system?: string;
  code?: string;
  display?: string;
};

export type FhirIdentifier = {
  system?: string;
  value: string;
};

export type FhirReference = {
  reference: string;
  display?: string;
};

export type FhirResourceBase = {
  resourceType: string;
  id: string;
  meta?: {
    profile?: string[];
    tag?: FhirCoding[];
  };
};

export type FhirPatient = FhirResourceBase & {
  resourceType: 'Patient';
  identifier: FhirIdentifier[];
  name: Array<{
    use?: 'official' | 'usual';
    family?: string;
    given?: string[];
    text?: string;
  }>;
  telecom?: Array<{
    system: 'phone' | 'email';
    value: string;
    use?: 'home' | 'work' | 'mobile';
  }>;
  gender?: 'male' | 'female' | 'other' | 'unknown';
  birthDate?: string;
  address?: Array<{
    text: string;
  }>;
};

export type FhirDocumentReference = FhirResourceBase & {
  resourceType: 'DocumentReference';
  status: 'current' | 'superseded' | 'entered-in-error';
  type?: {
    coding: FhirCoding[];
    text?: string;
  };
  subject: FhirReference;
  date?: string;
  description?: string;
  content: Array<{
    attachment: {
      contentType?: string;
      title?: string;
      url?: string;
    };
  }>;
  context?: {
    sourcePatientInfo?: FhirReference;
  };
};

export type FhirAppointment = FhirResourceBase & {
  resourceType: 'Appointment';
  status: 'proposed' | 'pending' | 'booked' | 'arrived' | 'fulfilled' | 'cancelled' | 'noshow';
  appointmentType?: {
    coding: FhirCoding[];
    text?: string;
  };
  description?: string;
  start?: string;
  end?: string;
  participant: Array<{
    actor: FhirReference;
    status: 'accepted' | 'declined' | 'tentative' | 'needs-action';
  }>;
};

export type FhirObservation = FhirResourceBase & {
  resourceType: 'Observation';
  status: 'registered' | 'preliminary' | 'final' | 'amended' | 'cancelled';
  code: {
    coding: FhirCoding[];
    text?: string;
  };
  subject: FhirReference;
  effectiveDateTime?: string;
  valueQuantity?: {
    value: number;
    unit: string;
    system?: string;
    code?: string;
  };
  device?: FhirReference;
};

export type FhirTask = FhirResourceBase & {
  resourceType: 'Task';
  status: 'draft' | 'requested' | 'accepted' | 'in-progress' | 'completed' | 'rejected' | 'cancelled';
  intent: 'order' | 'plan' | 'proposal' | 'unknown';
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  code?: {
    coding: FhirCoding[];
    text?: string;
  };
  description?: string;
  for?: FhirReference;
  focus?: FhirReference;
  owner?: FhirReference;
  executionPeriod?: {
    start?: string;
    end?: string;
  };
};

export type FhirEncounter = FhirResourceBase & {
  resourceType: 'Encounter';
  status: 'planned' | 'in-progress' | 'finished' | 'cancelled' | 'entered-in-error';
  class: FhirCoding;
  subject: FhirReference;
  serviceType?: { coding: FhirCoding[]; text?: string };
  participant?: Array<{ individual: FhirReference }>;
  period?: { start?: string; end?: string };
  appointment?: FhirReference[];
  location?: Array<{ location: FhirReference }>;
};

export type FhirQuestionnaire = FhirResourceBase & {
  resourceType: 'Questionnaire';
  url?: string;
  version?: string;
  name?: string;
  title: string;
  status: 'draft' | 'active' | 'retired' | 'unknown';
  date?: string;
  description?: string;
  item?: Array<{
    linkId: string;
    text?: string;
    type: string;
  }>;
};

export type FhirQuestionnaireResponse = FhirResourceBase & {
  resourceType: 'QuestionnaireResponse';
  questionnaire?: string;
  status: 'in-progress' | 'completed' | 'amended' | 'entered-in-error' | 'stopped';
  subject: FhirReference;
  encounter?: FhirReference;
  authored?: string;
  author?: FhirReference;
  item?: Array<{
    linkId: string;
    text?: string;
    answer?: Array<{ valueString?: string; valueBoolean?: boolean; valueDecimal?: number }>;
  }>;
};

export type FhirProvenance = FhirResourceBase & {
  resourceType: 'Provenance';
  target: FhirReference[];
  occurredDateTime?: string;
  recorded: string;
  activity?: {
    coding: FhirCoding[];
    text?: string;
  };
  agent: Array<{
    type?: { coding: FhirCoding[] };
    who: FhirReference;
  }>;
  entity?: Array<{
    role: 'derivation' | 'revision' | 'quotation' | 'source' | 'removal';
    what: FhirReference;
  }>;
};

export type FhirConsent = FhirResourceBase & {
  resourceType: 'Consent';
  status: 'draft' | 'proposed' | 'active' | 'rejected' | 'inactive' | 'entered-in-error';
  scope: { coding: FhirCoding[] };
  category: Array<{ coding: FhirCoding[] }>;
  patient: FhirReference;
  dateTime?: string;
  organization?: FhirReference[];
  provision?: {
    type?: 'deny' | 'permit';
    period?: { start?: string; end?: string };
  };
};

export type FhirAuditEvent = FhirResourceBase & {
  resourceType: 'AuditEvent';
  type: {
    system: string;
    code: string;
    display?: string;
  };
  action?: 'C' | 'R' | 'U' | 'D' | 'E';
  recorded: string;
  outcome?: '0' | '4' | '8' | '12';
  agent: Array<{
    who: FhirReference;
    requestor: boolean;
    network?: {
      address?: string;
      type?: '1' | '2' | '3' | '4' | '5';
    };
  }>;
  source: {
    observer: FhirReference;
  };
  entity?: Array<{
    what: FhirReference;
    name?: string;
    description?: string;
  }>;
};
