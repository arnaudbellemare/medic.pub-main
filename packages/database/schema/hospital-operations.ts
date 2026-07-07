import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { profile } from './profile';
import { stockItem } from './stock';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const hospitalAdmissionStatusEnum = pgEnum('hospital_admission_status', [
  'PRE_ADMISSION',
  'ADMITTED',
  'TRANSFER_PENDING',
  'DISCHARGE_REVIEW',
  'DISCHARGED',
  'CANCELLED'
]);

export const patientIdentityStatusEnum = pgEnum('patient_identity_status', [
  'VERIFIED',
  'NEEDS_ID_CHECK',
  'MISSING_INSURANCE'
]);

export const hospitalInvoiceStatusEnum = pgEnum('hospital_invoice_status', [
  'DRAFT',
  'VALIDATED',
  'CANCELLED',
  'PAYMENT_PENDING',
  'PARTIALLY_PAID',
  'PAID',
  'ERP_SYNCED'
]);

export const insuranceClaimStatusEnum = pgEnum('insurance_claim_status', [
  'ELIGIBILITY',
  'PRE_AUTHORIZATION',
  'PACKAGE_MISSING',
  'READY_TO_SUBMIT',
  'SUBMITTED',
  'REJECTED',
  'RESUBMITTED',
  'REIMBURSED',
  'CLOSED'
]);

export const erpSystemEnum = pgEnum('erp_system', ['ODOO', 'SAP', 'LOCAL_HIS', 'DHIS2', 'PACS', 'LAB', 'OTHER']);

export const erpSyncDirectionEnum = pgEnum('erp_sync_direction', ['PUSH', 'PULL', 'MANUAL_EXPORT', 'MANUAL_IMPORT']);

export const erpSyncKindEnum = pgEnum('erp_sync_kind', [
  'PATIENT_ADMISSION_PUSH',
  'INVOICE_STATUS_IMPORT',
  'PAYMENT_REFERENCE_IMPORT',
  'PURCHASE_ORDER_HANDOFF',
  'STOCK_RECONCILIATION',
  'CLAIM_STATUS_IMPORT',
  'PACS_METADATA_PUSH',
  'OTHER'
]);

export const erpSyncStatusEnum = pgEnum('erp_sync_status', [
  'PENDING',
  'SUCCESS',
  'FAILED',
  'RETRYING',
  'SKIPPED',
  'RECONCILED'
]);

export const purchaseRequestStatusEnum = pgEnum('purchase_request_status', [
  'DRAFT',
  'REQUESTED',
  'APPROVED',
  'SENT_TO_ODOO',
  'RECEIVING',
  'RECEIVED',
  'RECONCILED',
  'CANCELLED',
  'BLOCKED'
]);

export const hospitalAdmission = pgTable(
  'hospital_admission',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    hospitalId: t.varchar().notNull(),
    nationalId: t.varchar(),
    insuranceId: t.varchar(),
    encounterNumber: t.varchar().notNull(),
    visitNumber: t.varchar().notNull(),
    status: hospitalAdmissionStatusEnum().notNull().default('PRE_ADMISSION'),
    identityStatus: patientIdentityStatusEnum().notNull().default('NEEDS_ID_CHECK'),
    unit: t.varchar().notNull().default('Front desk'),
    bed: t.varchar(),
    source: t.varchar().notNull().default('Manual intake'),
    admittedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    dischargedAt: t.timestamp({ mode: 'string' }),
    nextAction: t.text().notNull().default('Verify identity and coverage.'),
    notes: t.text().notNull().default(''),
    createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    ...timestamps
  }),
  (table) => [
    index('hospital_admission_profile_status_idx').on(table.profileId, table.status),
    index('hospital_admission_profile_identity_idx').on(table.profileId, table.identityStatus),
    uniqueIndex('hospital_admission_profile_encounter_unique_idx').on(table.profileId, table.encounterNumber),
    uniqueIndex('hospital_admission_profile_visit_unique_idx').on(table.profileId, table.visitNumber)
  ]
);

export const hospitalInvoice = pgTable(
  'hospital_invoice',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    admissionId: t.uuid().references(() => hospitalAdmission.id, { onDelete: 'set null' }),
    invoiceNumber: t.varchar().notNull(),
    serviceCatalogVersion: t.varchar().notNull().default('manual'),
    medicalActCode: t.varchar(),
    description: t.text().notNull().default(''),
    amountCents: t.integer().notNull().default(0),
    patientShareCents: t.integer().notNull().default(0),
    payerShareCents: t.integer().notNull().default(0),
    currency: t.varchar().notNull().default('DZD'),
    status: hospitalInvoiceStatusEnum().notNull().default('DRAFT'),
    odooInvoiceRef: t.varchar(),
    erpInvoiceRef: t.varchar(),
    visibleInPortal: t.boolean().notNull().default(false),
    issuedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    validatedAt: t.timestamp({ mode: 'string' }),
    cancelledAt: t.timestamp({ mode: 'string' }),
    paidAt: t.timestamp({ mode: 'string' }),
    notes: t.text().notNull().default(''),
    createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    ...timestamps
  }),
  (table) => [
    index('hospital_invoice_profile_status_idx').on(table.profileId, table.status),
    index('hospital_invoice_admission_idx').on(table.admissionId),
    uniqueIndex('hospital_invoice_profile_number_unique_idx').on(table.profileId, table.invoiceNumber)
  ]
);

export const insuranceClaim = pgTable(
  'insurance_claim',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    invoiceId: t.uuid().references(() => hospitalInvoice.id, { onDelete: 'set null' }),
    claimNumber: t.varchar().notNull(),
    payerName: t.varchar().notNull(),
    tpaActor: t.varchar().notNull().default('Billing office'),
    status: insuranceClaimStatusEnum().notNull().default('ELIGIBILITY'),
    eligibilityStatus: t.varchar().notNull().default('Not checked'),
    preAuthorizationRef: t.varchar(),
    packageState: t.text().notNull().default('No claim package assembled.'),
    submissionStatus: t.varchar().notNull().default('Not submitted'),
    rejectionReason: t.text().notNull().default(''),
    resubmissionCount: t.integer().notNull().default(0),
    reimbursementStatus: t.varchar().notNull().default('Not started'),
    requestedAmountCents: t.integer().notNull().default(0),
    reimbursedAmountCents: t.integer().notNull().default(0),
    currency: t.varchar().notNull().default('DZD'),
    submittedAt: t.timestamp({ mode: 'string' }),
    reimbursedAt: t.timestamp({ mode: 'string' }),
    nextAction: t.text().notNull().default('Verify eligibility.'),
    metadata: jsonb(),
    createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    ...timestamps
  }),
  (table) => [
    index('insurance_claim_profile_status_idx').on(table.profileId, table.status),
    index('insurance_claim_invoice_idx').on(table.invoiceId),
    uniqueIndex('insurance_claim_profile_number_unique_idx').on(table.profileId, table.claimNumber)
  ]
);

export const erpSyncEvent = pgTable(
  'erp_sync_event',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t.uuid().references(() => profile.id, { onDelete: 'cascade' }),
    system: erpSystemEnum().notNull().default('ODOO'),
    direction: erpSyncDirectionEnum().notNull().default('PUSH'),
    kind: erpSyncKindEnum().notNull().default('OTHER'),
    status: erpSyncStatusEnum().notNull().default('PENDING'),
    aggregateType: t.varchar().notNull(),
    aggregateId: t.uuid(),
    externalReference: t.varchar(),
    title: t.varchar().notNull(),
    ownerRole: t.varchar().notNull().default('ADMIN'),
    failureReason: t.text().notNull().default(''),
    retryCount: t.integer().notNull().default(0),
    nextRetryAt: t.timestamp({ mode: 'string' }),
    reconciliationNote: t.text().notNull().default(''),
    payload: jsonb(),
    createdBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    ...timestamps
  }),
  (table) => [
    index('erp_sync_event_profile_status_idx').on(table.profileId, table.status),
    index('erp_sync_event_kind_status_idx').on(table.kind, table.status),
    index('erp_sync_event_aggregate_idx').on(table.aggregateType, table.aggregateId)
  ]
);

export const purchaseRequest = pgTable(
  'purchase_request',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t.uuid().references(() => profile.id, { onDelete: 'cascade' }),
    stockItemId: t.uuid().references(() => stockItem.id, { onDelete: 'set null' }),
    requestNumber: t.varchar().notNull(),
    itemName: t.varchar().notNull(),
    department: t.varchar().notNull().default('Central supply'),
    supplier: t.varchar(),
    quantity: t.integer().notNull().default(1),
    unit: t.varchar().notNull().default('unit'),
    status: purchaseRequestStatusEnum().notNull().default('DRAFT'),
    urgency: t.varchar().notNull().default('Routine'),
    stockTrigger: t.text().notNull().default('Manual request'),
    requestState: t.text().notNull().default('Drafted'),
    odooState: t.text().notNull().default('Not pushed'),
    receivingState: t.text().notNull().default('Not received'),
    reconciliationNote: t.text().notNull().default('Not reconciled'),
    estimatedAmountCents: t.integer().notNull().default(0),
    currency: t.varchar().notNull().default('DZD'),
    odooPurchaseOrderRef: t.varchar(),
    neededBy: t.timestamp({ mode: 'string' }),
    approvedAt: t.timestamp({ mode: 'string' }),
    receivedAt: t.timestamp({ mode: 'string' }),
    nextAction: t.text().notNull().default('Review and approve request.'),
    notes: t.text().notNull().default(''),
    requestedBy: t.text().references(() => user.id, { onDelete: 'set null' }),
    ...timestamps
  }),
  (table) => [
    index('purchase_request_profile_status_idx').on(table.profileId, table.status),
    index('purchase_request_stock_item_idx').on(table.stockItemId),
    uniqueIndex('purchase_request_profile_number_unique_idx').on(table.profileId, table.requestNumber)
  ]
);

export const selectHospitalAdmissionSchema = createSelectSchema(hospitalAdmission);
export const insertHospitalAdmissionSchema = createInsertSchema(hospitalAdmission);
export const updateHospitalAdmissionSchema = createInsertSchema(hospitalAdmission).partial().extend({
  id: z.string().uuid()
});

export const selectHospitalInvoiceSchema = createSelectSchema(hospitalInvoice);
export const insertHospitalInvoiceSchema = createInsertSchema(hospitalInvoice);
export const updateHospitalInvoiceSchema = createInsertSchema(hospitalInvoice).partial().extend({
  id: z.string().uuid()
});

export const selectInsuranceClaimSchema = createSelectSchema(insuranceClaim);
export const insertInsuranceClaimSchema = createInsertSchema(insuranceClaim);
export const updateInsuranceClaimSchema = createInsertSchema(insuranceClaim).partial().extend({
  id: z.string().uuid()
});

export const selectErpSyncEventSchema = createSelectSchema(erpSyncEvent);
export const insertErpSyncEventSchema = createInsertSchema(erpSyncEvent);
export const updateErpSyncEventSchema = createInsertSchema(erpSyncEvent).partial().extend({
  id: z.string().uuid()
});

export const selectPurchaseRequestSchema = createSelectSchema(purchaseRequest);
export const insertPurchaseRequestSchema = createInsertSchema(purchaseRequest);
export const updatePurchaseRequestSchema = createInsertSchema(purchaseRequest).partial().extend({
  id: z.string().uuid()
});

export type HospitalAdmission = typeof hospitalAdmission.$inferSelect;
export type HospitalAdmissionInsert = typeof hospitalAdmission.$inferInsert;
export type HospitalInvoice = typeof hospitalInvoice.$inferSelect;
export type HospitalInvoiceInsert = typeof hospitalInvoice.$inferInsert;
export type InsuranceClaim = typeof insuranceClaim.$inferSelect;
export type InsuranceClaimInsert = typeof insuranceClaim.$inferInsert;
export type ErpSyncEvent = typeof erpSyncEvent.$inferSelect;
export type ErpSyncEventInsert = typeof erpSyncEvent.$inferInsert;
export type PurchaseRequest = typeof purchaseRequest.$inferSelect;
export type PurchaseRequestInsert = typeof purchaseRequest.$inferInsert;
