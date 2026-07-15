import {
  deviceImportToFhirObservation,
  historyToFhirAuditEvent,
  reviewItemToFhirTask,
  toFhirAppointment,
  toFhirDocumentReference,
  toFhirPatient,
  wearableMetricToFhirObservation
} from './mappers';
import { describe, expect, it } from 'vitest';

describe('FHIR mapping helpers', () => {
  it('maps a profile to a FHIR Patient', () => {
    const patient = toFhirPatient({
      id: 'profile-1',
      organizationId: 'org-1',
      clinicId: 'clinic-1',
      firstName: 'Nadia',
      lastName: 'Hasnaoui',
      email: 'nadia@example.com',
      dateOfBirth: '1980-03-12',
      address: '100 Clinic Street',
      phoneNumber: '+15145550123',
      notes: '',
      gender: 'female',
      imagePath: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      deletedAt: null
    });

    expect(patient).toMatchObject({
      resourceType: 'Patient',
      id: 'profile-1',
      birthDate: '1980-03-12',
      gender: 'female',
      name: [{ family: 'Hasnaoui', given: ['Nadia'], text: 'Nadia Hasnaoui' }]
    });
    expect(patient.identifier[0]).toEqual({ system: 'https://medic.pub/fhir/profile-id', value: 'profile-1' });
  });

  it('maps a document to a FHIR DocumentReference without exposing raw object keys by default', () => {
    const document = toFhirDocumentReference(
      {
        id: 'document-1',
        title: 'Lab result',
        path: 'org/org-1/profile/profile-1/documents/document-1/lab.pdf',
        description: 'Approved lab result',
        type: 'LAB_RESULT',
        source: 'CLINIC_UPLOAD',
        timestamp: '2026-02-01T10:00:00.000Z',
        profileId: 'profile-1',
        createdAt: '2026-02-01T10:00:00.000Z',
        updatedAt: '2026-02-01T10:00:00.000Z',
        deletedAt: null
      },
      { contentType: 'application/pdf', signedUrl: 'https://files.example/signature' }
    );

    expect(document.resourceType).toBe('DocumentReference');
    expect(document.subject.reference).toBe('Patient/profile-1');
    expect(document.content[0]?.attachment).toEqual({
      contentType: 'application/pdf',
      title: 'Lab result',
      url: 'https://files.example/signature'
    });
  });

  it('maps appointments, wearable metrics, device imports, review items, and audit events', () => {
    expect(
      toFhirAppointment({
        id: 'appointment-1',
        profileId: 'profile-1',
        doctorId: 'doctor-1',
        title: 'Cardiology follow-up',
        description: null,
        location: 'Room 4',
        startDate: '2026-03-01T09:00:00.000Z',
        endDate: '2026-03-01T09:30:00.000Z',
        type: 'FOLLOW_UP',
        status: 'CONFIRMED',
        notes: null,
        virtualMeetingLink: null,
        createdAt: '2026-02-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z',
        deletedAt: null
      })
    ).toMatchObject({ resourceType: 'Appointment', status: 'booked' });

    expect(
      wearableMetricToFhirObservation({
        id: 'metric-1',
        profileId: 'profile-1',
        connectionId: 'connection-1',
        provider: 'APPLE_HEALTH',
        kind: 'RESTING_HEART_RATE',
        measuredOn: '2026-03-01',
        value: 62,
        unit: 'bpm',
        minValue: null,
        maxValue: null,
        averageValue: null,
        sourceConfidence: 95,
        metadata: null,
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
        deletedAt: null
      })
    ).toMatchObject({ resourceType: 'Observation', status: 'final', valueQuantity: { value: 62, unit: 'bpm' } });

    expect(
      deviceImportToFhirObservation({
        id: 'import-1',
        deviceId: 'device-1',
        profileId: 'profile-1',
        importedDocumentId: 'document-1',
        status: 'IMPORTED',
        sourceProtocol: 'HL7',
        sourceFilename: 'message.hl7',
        patientIdentifier: 'MRN-1',
        matchedProfileId: 'profile-1',
        receivedAt: '2026-03-01T00:00:00.000Z',
        processedAt: '2026-03-01T00:05:00.000Z',
        errorMessage: null,
        payloadSummary: null,
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
        deletedAt: null
      })
    ).toMatchObject({ resourceType: 'Observation', status: 'final', device: { reference: 'Device/device-1' } });

    expect(
      reviewItemToFhirTask({
        id: 'review-1',
        profileId: 'profile-1',
        organizationId: 'org-1',
        clinicId: 'clinic-1',
        kind: 'DEVICE_IMPORT',
        status: 'IN_PROGRESS',
        priority: 'URGENT',
        title: 'Review lab import',
        summary: 'Match and approve lab import',
        sourceType: 'DEVICE_IMPORT',
        sourceId: 'import-1',
        sourceLabel: 'HL7 message',
        assignedRole: 'TECHNICIAN',
        assignedUserId: 'user-1',
        dueAt: null,
        resolvedAt: null,
        resolvedBy: null,
        resolutionReason: null,
        metadata: null,
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
        deletedAt: null
      })
    ).toMatchObject({ resourceType: 'Task', status: 'in-progress', priority: 'stat' });

    expect(
      historyToFhirAuditEvent({
        id: 'history-1',
        timestamp: '2026-03-01T00:00:00.000Z',
        userId: 'user-1',
        sessionId: 'session-1',
        action: 'READ',
        resourceType: 'DOCUMENT',
        resourceId: 'document-1',
        accessSource: 'WEB_APP',
        organizationId: 'org-1',
        clinicId: 'clinic-1',
        profileId: 'profile-1',
        ip: '127.0.0.1',
        userAgent: 'vitest',
        device: null,
        browser: null,
        os: null,
        location: null,
        description: 'Document opened',
        changes: null,
        success: true,
        failureReason: null,
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
        deletedAt: null
      })
    ).toMatchObject({ resourceType: 'AuditEvent', action: 'R', outcome: '0' });
  });
});
