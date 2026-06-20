export const LEVEL_1_PROTOCOLS = ['PDF', 'XML', 'CSV', 'USB', 'MANUAL'] as const;
export const LEVEL_2_PROTOCOLS = ['DICOM', 'DICOM_WORKLIST', 'HL7'] as const;
export const LEVEL_3_PROTOCOLS = [
  'SCP_ECG',
  'SERIAL',
  'TCP_IP',
  'VIDEO',
  'IMAGE_EXPORT',
  'TEMPERATURE_PROBE',
  'PROPRIETARY'
] as const;

export type Level1Protocol = (typeof LEVEL_1_PROTOCOLS)[number];
export type Level2Protocol = (typeof LEVEL_2_PROTOCOLS)[number];
export type Level3Protocol = (typeof LEVEL_3_PROTOCOLS)[number];
export type MedicalDeviceProtocol = Level1Protocol | Level2Protocol | Level3Protocol | 'UNKNOWN';
export type IntegrationLevel = 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3';

const fileExtensionProtocols: Record<string, Level1Protocol | Level2Protocol> = {
  csv: 'CSV',
  dcm: 'DICOM',
  dicom: 'DICOM',
  hl7: 'HL7',
  pdf: 'PDF',
  xml: 'XML'
};

export const classifyDeviceProtocol = (protocol: MedicalDeviceProtocol): IntegrationLevel => {
  if ((LEVEL_2_PROTOCOLS as readonly string[]).includes(protocol)) {
    return 'LEVEL_2';
  }

  if ((LEVEL_3_PROTOCOLS as readonly string[]).includes(protocol)) {
    return 'LEVEL_3';
  }

  return 'LEVEL_1';
};

export const protocolRequiresFieldAudit = (protocol: MedicalDeviceProtocol) =>
  classifyDeviceProtocol(protocol) === 'LEVEL_3';

export const inferProtocolFromFilename = (filename?: string | null): MedicalDeviceProtocol => {
  const extension = filename?.split('.').pop()?.toLowerCase();

  if (!extension) {
    return 'UNKNOWN';
  }

  return fileExtensionProtocols[extension] ?? 'UNKNOWN';
};

export const isLevel1Protocol = (protocol: MedicalDeviceProtocol): protocol is Level1Protocol =>
  (LEVEL_1_PROTOCOLS as readonly string[]).includes(protocol);

export type Level1ImportSummaryInput = {
  sourceProtocol: Level1Protocol;
  sourceFilename?: string;
  sourceLocation?: string;
  importedDocumentId?: string;
  patientIdentifier?: string;
  notes?: string;
  measurementCount?: number;
  rowCount?: number;
};

export const buildLevel1PayloadSummary = (input: Level1ImportSummaryInput) => ({
  integrationLevel: 'LEVEL_1' as const,
  sourceProtocol: input.sourceProtocol,
  sourceFilename: input.sourceFilename,
  sourceLocation: input.sourceLocation,
  hasLinkedDocument: Boolean(input.importedDocumentId),
  hasPatientIdentifier: Boolean(input.patientIdentifier),
  measurementCount: input.measurementCount,
  rowCount: input.rowCount,
  notes: input.notes
});

export type Hl7SummaryInput = {
  message: string;
};

export const summarizeHl7Message = ({ message }: Hl7SummaryInput) => {
  const segments = message
    .split(/\r?\n|\r/)
    .map((segment) => segment.trim())
    .filter(Boolean);
  const segmentNames = segments.map((segment) => segment.split('|')[0] ?? 'UNKNOWN');
  const pidSegment = segments.find((segment) => segment.startsWith('PID|'));
  const patientIdentifier = pidSegment?.split('|')[3]?.split('^')[0] || undefined;

  return {
    integrationLevel: 'LEVEL_2' as const,
    sourceProtocol: 'HL7' as const,
    segmentCount: segments.length,
    segmentNames,
    hasPid: Boolean(pidSegment),
    patientIdentifier
  };
};

export type DicomSummaryInput = {
  studyInstanceUid?: string;
  seriesInstanceUid?: string;
  sopInstanceUid?: string;
  modality?: string;
  accessionNumber?: string;
  patientIdentifier?: string;
};

export const summarizeDicomMetadata = (metadata: DicomSummaryInput) => ({
  integrationLevel: 'LEVEL_2' as const,
  sourceProtocol: 'DICOM' as const,
  studyInstanceUid: metadata.studyInstanceUid,
  seriesInstanceUid: metadata.seriesInstanceUid,
  sopInstanceUid: metadata.sopInstanceUid,
  modality: metadata.modality,
  accessionNumber: metadata.accessionNumber,
  hasPatientIdentifier: Boolean(metadata.patientIdentifier)
});
