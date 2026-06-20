import {
  inferProtocolFromFilename,
  summarizeDicomMetadata,
  summarizeHl7Message,
  type DicomSummaryInput,
  type MedicalDeviceProtocol
} from './device-protocols';
import { z } from 'zod';

export const deviceAdapterSampleSchema = z.object({
  vendor: z.string().min(1),
  model: z.string().min(1),
  filename: z.string().min(1),
  expectedProtocol: z.string().min(1),
  payload: z.string().optional(),
  dicomMetadata: z.record(z.string(), z.string()).optional()
});

export type DeviceAdapterSample = z.infer<typeof deviceAdapterSampleSchema>;

export type DeviceAdapterResult = {
  protocol: MedicalDeviceProtocol;
  integrationLevel: 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3';
  summary: Record<string, unknown>;
};

export const normalizeDeviceExportSample = (sample: DeviceAdapterSample): DeviceAdapterResult => {
  const parsedSample = deviceAdapterSampleSchema.parse(sample);
  const protocol = inferProtocolFromFilename(parsedSample.filename);

  if (protocol === 'HL7') {
    return {
      protocol,
      integrationLevel: 'LEVEL_2',
      summary: summarizeHl7Message({ message: parsedSample.payload ?? '' })
    };
  }

  if (protocol === 'DICOM') {
    return {
      protocol,
      integrationLevel: 'LEVEL_2',
      summary: summarizeDicomMetadata((parsedSample.dicomMetadata ?? {}) as DicomSummaryInput)
    };
  }

  return {
    protocol,
    integrationLevel: 'LEVEL_1',
    summary: {
      sourceProtocol: protocol,
      sourceFilename: parsedSample.filename,
      vendor: parsedSample.vendor,
      model: parsedSample.model,
      hasPayload: Boolean(parsedSample.payload)
    }
  };
};

export const wearableAdapterSampleSchema = z.object({
  provider: z.enum(['APPLE_HEALTH', 'FITBIT', 'OURA', 'GARMIN', 'WHOOP', 'SAMSUNG_HEALTH', 'GOOGLE_FIT', 'MANUAL_IMPORT', 'OTHER']),
  metricKind: z.enum([
    'HEART_RATE',
    'RESTING_HEART_RATE',
    'HEART_RATE_VARIABILITY',
    'STEPS',
    'SLEEP',
    'SPO2',
    'RESPIRATORY_RATE',
    'TEMPERATURE',
    'BLOOD_PRESSURE',
    'GLUCOSE',
    'ACTIVITY',
    'READINESS',
    'STRESS'
  ]),
  measuredOn: z.string().date(),
  value: z.number(),
  unit: z.string().min(1),
  sourceConfidence: z.number().int().min(0).max(100).default(100)
});

export type WearableAdapterSample = z.infer<typeof wearableAdapterSampleSchema>;

export const normalizeWearableMetricSample = (sample: WearableAdapterSample) => wearableAdapterSampleSchema.parse(sample);

