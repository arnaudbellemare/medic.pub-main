import { describe, expect, it } from 'vitest';
import { normalizeDeviceExportSample, normalizeWearableMetricSample } from './integration-adapters';

describe('device and wearable adapter sample harness', () => {
  it('normalizes a real-clinic HL7 export sample contract', () => {
    const result = normalizeDeviceExportSample({
      vendor: 'Sample LIS',
      model: 'HL7 ORU Export',
      filename: 'lab-result.hl7',
      expectedProtocol: 'HL7',
      payload: 'MSH|^~\\&|LIS|CLINIC|MEDICPUB|APP|202606151200||ORU^R01|1|P|2.5\rPID|1||patient-42^^^CLINIC||Example^Patient'
    });

    expect(result.protocol).toBe('HL7');
    expect(result.integrationLevel).toBe('LEVEL_2');
    expect(result.summary).toMatchObject({
      sourceProtocol: 'HL7',
      hasPid: true,
      patientIdentifier: 'patient-42'
    });
  });

  it('normalizes DICOM metadata without requiring full pixel data in request routes', () => {
    const result = normalizeDeviceExportSample({
      vendor: 'Sample PACS',
      model: 'DICOM export',
      filename: 'study.dcm',
      expectedProtocol: 'DICOM',
      dicomMetadata: {
        studyInstanceUid: '1.2.3',
        modality: 'CT',
        patientIdentifier: 'patient-42'
      }
    });

    expect(result.protocol).toBe('DICOM');
    expect(result.integrationLevel).toBe('LEVEL_2');
    expect(result.summary).toMatchObject({
      sourceProtocol: 'DICOM',
      studyInstanceUid: '1.2.3',
      modality: 'CT',
      hasPatientIdentifier: true
    });
  });

  it('validates wearable samples before they feed metrics, evidence, and AI summaries', () => {
    expect(
      normalizeWearableMetricSample({
        provider: 'APPLE_HEALTH',
        metricKind: 'RESTING_HEART_RATE',
        measuredOn: '2026-06-15',
        value: 62,
        unit: 'bpm',
        sourceConfidence: 95
      })
    ).toMatchObject({
      provider: 'APPLE_HEALTH',
      metricKind: 'RESTING_HEART_RATE',
      measuredOn: '2026-06-15',
      value: 62,
      unit: 'bpm'
    });
  });
});

