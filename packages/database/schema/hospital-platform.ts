import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { profile } from './profile';
import { clinic, organization } from './tenant';
import { index, jsonb, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const hospitalEntityStatusEnum = pgEnum('hospital_entity_status', ['ACTIVE', 'INACTIVE', 'ARCHIVED']);
export const hospitalResourceTypeEnum = pgEnum('hospital_resource_type', ['ROOM', 'BED', 'EQUIPMENT', 'SERVICE_POINT', 'OTHER']);
export const departmentWorkStatusEnum = pgEnum('department_work_status', ['OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED']);
export const departmentWorkPriorityEnum = pgEnum('department_work_priority', ['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const hospitalFacility = pgTable('hospital_facility', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  name: t.varchar().notNull(), slug: t.varchar().notNull(), facilityType: t.varchar().notNull().default('HOSPITAL'),
  timezone: t.varchar().notNull().default('UTC'), address: t.text(), status: hospitalEntityStatusEnum().notNull().default('ACTIVE'),
  metadata: jsonb().notNull().default({}), ...timestamps
}), (table) => [
  uniqueIndex('hospital_facility_scope_slug_unique_idx').on(table.organizationId, table.clinicId, table.slug),
  index('hospital_facility_scope_status_idx').on(table.organizationId, table.clinicId, table.status)
]);

export const hospitalDepartment = pgTable('hospital_department', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  facilityId: t.uuid().notNull().references(() => hospitalFacility.id, { onDelete: 'cascade' }),
  parentDepartmentId: t.uuid(), name: t.varchar().notNull(), slug: t.varchar().notNull(),
  kind: t.varchar().notNull().default('DEPARTMENT'), costCentreCode: t.varchar(),
  status: hospitalEntityStatusEnum().notNull().default('ACTIVE'), metadata: jsonb().notNull().default({}), ...timestamps
}), (table) => [
  uniqueIndex('hospital_department_facility_slug_unique_idx').on(table.facilityId, table.slug),
  index('hospital_department_scope_status_idx').on(table.organizationId, table.clinicId, table.status),
  index('hospital_department_parent_idx').on(table.parentDepartmentId)
]);

export const hospitalUnit = pgTable('hospital_unit', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  departmentId: t.uuid().notNull().references(() => hospitalDepartment.id, { onDelete: 'cascade' }),
  name: t.varchar().notNull(), slug: t.varchar().notNull(), unitType: t.varchar().notNull().default('UNIT'),
  capacity: t.integer(), status: hospitalEntityStatusEnum().notNull().default('ACTIVE'), metadata: jsonb().notNull().default({}), ...timestamps
}), (table) => [uniqueIndex('hospital_unit_department_slug_unique_idx').on(table.departmentId, table.slug), index('hospital_unit_scope_idx').on(table.organizationId, table.clinicId)]);

export const hospitalResource = pgTable('hospital_resource', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(),
  organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  unitId: t.uuid().notNull().references(() => hospitalUnit.id, { onDelete: 'cascade' }),
  parentResourceId: t.uuid(), name: t.varchar().notNull(), code: t.varchar().notNull(),
  type: hospitalResourceTypeEnum().notNull(), status: hospitalEntityStatusEnum().notNull().default('ACTIVE'), metadata: jsonb().notNull().default({}), ...timestamps
}), (table) => [uniqueIndex('hospital_resource_unit_code_unique_idx').on(table.unitId, table.code), index('hospital_resource_scope_type_idx').on(table.organizationId, table.clinicId, table.type)]);

export const departmentAssignment = pgTable('department_assignment', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(), organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }), departmentId: t.uuid().notNull().references(() => hospitalDepartment.id, { onDelete: 'cascade' }),
  unitId: t.uuid().references(() => hospitalUnit.id, { onDelete: 'cascade' }), userId: t.text().notNull().references(() => user.id, { onDelete: 'cascade' }),
  role: t.varchar().notNull(), status: hospitalEntityStatusEnum().notNull().default('ACTIVE'), effectiveFrom: t.timestamp({ mode: 'string' }).notNull().defaultNow(), effectiveUntil: t.timestamp({ mode: 'string' }), ...timestamps
}), (table) => [uniqueIndex('department_assignment_unique_idx').on(table.departmentId, table.unitId, table.userId, table.role), index('department_assignment_user_status_idx').on(table.userId, table.status)]);

export const departmentModule = pgTable('department_module', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(), organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }),
  clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }), departmentId: t.uuid().notNull().references(() => hospitalDepartment.id, { onDelete: 'cascade' }),
  key: t.varchar().notNull(), version: t.varchar().notNull().default('1.0.0'), title: t.varchar().notNull(), description: t.text().notNull().default(''),
  configuration: jsonb().notNull().default({}), status: hospitalEntityStatusEnum().notNull().default('ACTIVE'), ...timestamps
}), (table) => [uniqueIndex('department_module_scope_key_unique_idx').on(table.organizationId, table.clinicId, table.key), index('department_module_department_status_idx').on(table.departmentId, table.status)]);

export const departmentMetric = pgTable('department_metric', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(), organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }), clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  departmentModuleId: t.uuid().notNull().references(() => departmentModule.id, { onDelete: 'cascade' }), key: t.varchar().notNull(), label: t.varchar().notNull(), value: t.varchar().notNull(), detail: t.text().notNull().default(''), tone: t.varchar().notNull().default('gray'), measuredAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(), ...timestamps
}), (table) => [uniqueIndex('department_metric_module_key_unique_idx').on(table.departmentModuleId, table.key), index('department_metric_scope_idx').on(table.organizationId, table.clinicId)]);

export const departmentWorkItem = pgTable('department_work_item', (t) => ({
  id: t.uuid().primaryKey().defaultRandom(), organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'cascade' }), clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'cascade' }),
  departmentModuleId: t.uuid().notNull().references(() => departmentModule.id, { onDelete: 'cascade' }), departmentId: t.uuid().notNull().references(() => hospitalDepartment.id, { onDelete: 'cascade' }), unitId: t.uuid().references(() => hospitalUnit.id, { onDelete: 'set null' }),
  resourceId: t.uuid().references(() => hospitalResource.id, { onDelete: 'set null' }), profileId: t.uuid().references(() => profile.id, { onDelete: 'set null' }),
  lane: t.varchar().notNull().default('work'), title: t.varchar().notNull(), detail: t.text().notNull().default(''), owner: t.varchar().notNull().default('Unassigned'),
  assignedUserId: t.text().references(() => user.id, { onDelete: 'set null' }), status: departmentWorkStatusEnum().notNull().default('OPEN'), priority: departmentWorkPriorityEnum().notNull().default('MEDIUM'),
  nextAction: t.text().notNull().default('Review work item.'), evidence: t.text().notNull().default(''), dueAt: t.timestamp({ mode: 'string' }), completedAt: t.timestamp({ mode: 'string' }),
  lockVersion: t.integer().notNull().default(1), metadata: jsonb().notNull().default({}), createdBy: t.text().references(() => user.id, { onDelete: 'set null' }), ...timestamps
}), (table) => [index('department_work_scope_status_idx').on(table.organizationId, table.clinicId, table.status), index('department_work_module_lane_idx').on(table.departmentModuleId, table.lane), index('department_work_assignee_status_idx').on(table.assignedUserId, table.status)]);

export const selectHospitalFacilitySchema = createSelectSchema(hospitalFacility);
export const selectHospitalDepartmentSchema = createSelectSchema(hospitalDepartment);
export const selectHospitalUnitSchema = createSelectSchema(hospitalUnit);
export const selectHospitalResourceSchema = createSelectSchema(hospitalResource);
export const selectDepartmentModuleSchema = createSelectSchema(departmentModule);
export const selectDepartmentWorkItemSchema = createSelectSchema(departmentWorkItem);
