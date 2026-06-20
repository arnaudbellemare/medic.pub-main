import { timestamps } from '../utils/timestamps';
import { document } from './document';
import { profile } from './profile';
import { index, jsonb, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const medicalDeviceProtocolEnum = pgEnum('medical_device_protocol', [
  'DICOM',
  'DICOM_WORKLIST',
  'HL7',
  'SCP_ECG',
  'PDF',
  'XML',
  'CSV',
  'USB',
  'SERIAL',
  'TCP_IP',
  'VIDEO',
  'IMAGE_EXPORT',
  'TEMPERATURE_PROBE',
  'PROPRIETARY',
  'MANUAL',
  'UNKNOWN'
]);

export const medicalDeviceIntegrationLevelEnum = pgEnum('medical_device_integration_level', [
  'LEVEL_1',
  'LEVEL_2',
  'LEVEL_3'
]);

export const medicalDeviceStatusEnum = pgEnum('medical_device_status', [
  'DISCOVERY',
  'READY',
  'CONNECTED',
  'DEGRADED',
  'DISABLED'
]);

export const medicalDeviceImportStatusEnum = pgEnum('medical_device_import_status', [
  'RECEIVED',
  'MATCHED',
  'NEEDS_REVIEW',
  'IMPORTED',
  'DUPLICATE',
  'FAILED'
]);

export const medicalDevice = pgTable(
  'medical_device',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    name: t.varchar().notNull(),
    manufacturer: t.varchar(),
    model: t.varchar(),
    department: t.varchar(),
    protocol: medicalDeviceProtocolEnum().notNull().default('UNKNOWN'),
    integrationLevel: medicalDeviceIntegrationLevelEnum().notNull().default('LEVEL_1'),
    status: medicalDeviceStatusEnum().notNull().default('DISCOVERY'),
    connectionMode: t.varchar(),
    networkAddress: t.varchar(),
    serialNumber: t.varchar(),
    requiresVendorLicense: t.boolean().notNull().default(false),
    fieldAuditRequired: t.boolean().notNull().default(false),
    notes: t.text().notNull().default(''),
    metadata: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('medical_device_profile_idx').on(table.profileId),
    index('medical_device_profile_status_idx').on(table.profileId, table.status)
  ]
);

export const medicalDeviceImport = pgTable(
  'medical_device_import',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    deviceId: t
      .uuid()
      .notNull()
      .references(() => medicalDevice.id, { onDelete: 'cascade' }),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    importedDocumentId: t.uuid().references(() => document.id, { onDelete: 'set null' }),
    status: medicalDeviceImportStatusEnum().notNull().default('RECEIVED'),
    sourceProtocol: medicalDeviceProtocolEnum().notNull().default('UNKNOWN'),
    sourceFilename: t.varchar(),
    patientIdentifier: t.varchar(),
    matchedProfileId: t.uuid().references(() => profile.id, { onDelete: 'set null' }),
    receivedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    processedAt: t.timestamp({ mode: 'string' }),
    errorMessage: t.text(),
    payloadSummary: jsonb(),
    ...timestamps
  }),
  (table) => [
    index('medical_device_import_profile_status_idx').on(table.profileId, table.status),
    index('medical_device_import_device_idx').on(table.deviceId),
    index('medical_device_import_document_idx').on(table.importedDocumentId)
  ]
);

export const selectMedicalDeviceSchema = createSelectSchema(medicalDevice);
export const insertMedicalDeviceSchema = createInsertSchema(medicalDevice);
export const updateMedicalDeviceSchema = createInsertSchema(medicalDevice).partial().extend({
  id: z.string().uuid()
});

export const selectMedicalDeviceImportSchema = createSelectSchema(medicalDeviceImport);
export const insertMedicalDeviceImportSchema = createInsertSchema(medicalDeviceImport);
export const updateMedicalDeviceImportSchema = createInsertSchema(medicalDeviceImport).partial().extend({
  id: z.string().uuid()
});

export type MedicalDevice = typeof medicalDevice.$inferSelect;
export type MedicalDeviceInsert = typeof medicalDevice.$inferInsert;
export type MedicalDeviceImport = typeof medicalDeviceImport.$inferSelect;
export type MedicalDeviceImportInsert = typeof medicalDeviceImport.$inferInsert;
