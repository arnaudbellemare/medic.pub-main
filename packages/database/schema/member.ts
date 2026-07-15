import { timestamps } from '../utils/timestamps';
import { user } from './auth';
import { profile } from './profile';
import { clinic, organization } from './tenant';
import { sql } from 'drizzle-orm';
import { index, pgEnum, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const accessLevelEnum = pgEnum('access_level', ['READ', 'WRITE', 'NONE']);
export const relationTypeEnum = pgEnum('relation_type', ['OWNER', 'FAMILY', 'FRIEND', 'DOCTOR', 'OTHER']);
export const clinicRoleEnum = pgEnum('clinic_role', [
  'ADMIN',
  'DOCTOR',
  'NURSE',
  'RECEPTIONIST',
  'PATIENT',
  'FINANCE',
  'STOCK_MANAGER',
  'TECHNICIAN'
]);

export type ClinicModule =
  | 'documents'
  | 'appointments'
  | 'stock'
  | 'billing'
  | 'profiles'
  | 'history'
  | 'admin'
  | 'integrations';
export type AccessLevel = 'READ' | 'WRITE' | 'NONE';
export type ClinicRole = (typeof clinicRoleEnum.enumValues)[number];

export const clinicRolePermissions = {
  ADMIN: {
    documents: 'WRITE',
    appointments: 'WRITE',
    stock: 'WRITE',
    billing: 'WRITE',
    profiles: 'WRITE',
    history: 'WRITE',
    admin: 'WRITE',
    integrations: 'WRITE'
  },
  DOCTOR: {
    documents: 'WRITE',
    appointments: 'WRITE',
    stock: 'READ',
    billing: 'NONE',
    profiles: 'READ',
    history: 'WRITE',
    admin: 'NONE',
    integrations: 'READ'
  },
  NURSE: {
    documents: 'WRITE',
    appointments: 'WRITE',
    stock: 'READ',
    billing: 'NONE',
    profiles: 'READ',
    history: 'WRITE',
    admin: 'NONE',
    integrations: 'READ'
  },
  RECEPTIONIST: {
    documents: 'READ',
    appointments: 'WRITE',
    stock: 'NONE',
    billing: 'READ',
    profiles: 'READ',
    history: 'READ',
    admin: 'NONE',
    integrations: 'NONE'
  },
  PATIENT: {
    documents: 'READ',
    appointments: 'READ',
    stock: 'NONE',
    billing: 'READ',
    profiles: 'READ',
    history: 'READ',
    admin: 'NONE',
    integrations: 'NONE'
  },
  FINANCE: {
    documents: 'READ',
    appointments: 'READ',
    stock: 'READ',
    billing: 'WRITE',
    profiles: 'READ',
    history: 'NONE',
    admin: 'NONE',
    integrations: 'NONE'
  },
  STOCK_MANAGER: {
    documents: 'NONE',
    appointments: 'NONE',
    stock: 'WRITE',
    billing: 'READ',
    profiles: 'NONE',
    history: 'NONE',
    admin: 'NONE',
    integrations: 'READ'
  },
  TECHNICIAN: {
    documents: 'READ',
    appointments: 'READ',
    stock: 'READ',
    billing: 'NONE',
    profiles: 'READ',
    history: 'READ',
    admin: 'NONE',
    integrations: 'WRITE'
  }
} as const satisfies Record<ClinicRole, Record<ClinicModule, AccessLevel>>;

export const invitation = pgTable(
  'invitation',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    accessGrantedAt: t.timestamp({ mode: 'string' }),
    invitedBy: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    invitedAt: t.timestamp({ mode: 'string' }).notNull().defaultNow(),
    expiresAt: t
      .timestamp({ mode: 'string' })
      .notNull()
      .default(sql`now() + interval '7 days'`),
    token: t.uuid().notNull().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'restrict' }),
    clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'restrict' }),
    email: t.text().notNull(),
    clinicRole: clinicRoleEnum().notNull().default('PATIENT'),
    documentAccessLevel: accessLevelEnum().notNull().default('READ'),
    doctorAccessLevel: accessLevelEnum().notNull().default('READ'),
    diagnosisAccessLevel: accessLevelEnum().notNull().default('READ'),
    appointmentAccessLevel: accessLevelEnum().notNull().default('READ'),
    profileAccessLevel: accessLevelEnum().notNull().default('READ'),
    historyAccessLevel: accessLevelEnum().notNull().default('NONE'),
    memberAccessLevel: accessLevelEnum().notNull().default('NONE'),
    relationType: relationTypeEnum().notNull().default('OTHER'),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('invitation_token_unique_idx').on(table.token),
    index('invitation_profile_email_idx').on(table.profileId, table.email),
    uniqueIndex('invitation_active_profile_email_unique_idx')
      .on(table.profileId, sql`lower(${table.email})`)
      .where(sql`"accessGrantedAt" IS NULL AND "deletedAt" IS NULL`),
    index('invitation_profile_access_granted_idx').on(table.profileId, table.accessGrantedAt),
    index('invitation_organization_idx').on(table.organizationId),
    index('invitation_clinic_idx').on(table.clinicId)
  ]
);

export const selectInvitationSchema = createSelectSchema(invitation);
export const insertInvitationSchema = createInsertSchema(invitation);
export const updateInvitationSchema = createInsertSchema(invitation).partial().extend({
  id: z.string().uuid()
});

export type Invitation = typeof invitation.$inferSelect;
export type InvitationInsert = typeof invitation.$inferInsert;

export const member = pgTable(
  'member',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id, { onDelete: 'cascade' }),
    organizationId: t.uuid().notNull().references(() => organization.id, { onDelete: 'restrict' }),
    clinicId: t.uuid().notNull().references(() => clinic.id, { onDelete: 'restrict' }),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    clinicRole: clinicRoleEnum().notNull().default('PATIENT'),
    documentAccessLevel: accessLevelEnum().notNull().default('READ'),
    doctorAccessLevel: accessLevelEnum().notNull().default('READ'),
    diagnosisAccessLevel: accessLevelEnum().notNull().default('READ'),
    appointmentAccessLevel: accessLevelEnum().notNull().default('READ'),
    profileAccessLevel: accessLevelEnum().notNull().default('READ'),
    historyAccessLevel: accessLevelEnum().notNull().default('NONE'),
    memberAccessLevel: accessLevelEnum().notNull().default('NONE'),
    invitationId: t.uuid().references(() => invitation.id, { onDelete: 'cascade' }),
    relationType: relationTypeEnum().notNull().default('OTHER'),
    ...timestamps
  }),
  (table) => [
    uniqueIndex('member_profile_user_unique_idx').on(table.profileId, table.userId),
    index('member_user_idx').on(table.userId),
    index('member_profile_idx').on(table.profileId),
    index('member_profile_clinic_role_idx').on(table.profileId, table.clinicRole),
    index('member_organization_idx').on(table.organizationId),
    index('member_clinic_idx').on(table.clinicId)
  ]
);

export const selectMemberSchema = createSelectSchema(member);
export const insertMemberSchema = createInsertSchema(member);
export const updateMemberSchema = createInsertSchema(member).partial().extend({
  id: z.string().uuid()
});

export type Member = typeof member.$inferSelect;
export type MemberInsert = typeof member.$inferInsert;
