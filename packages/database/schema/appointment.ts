import { timestamps } from '../utils/timestamps';
import { doctor } from './doctor';
import { profile } from './profile';
import { index, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const appointmentStatusEnum = pgEnum('appointment_status', [
  'SCHEDULED',
  'CONFIRMED',
  'CANCELLED',
  'COMPLETED',
  'NO_SHOW'
]);

export const appointmentTypeEnum = pgEnum('appointment_type', [
  'ROUTINE_CHECKUP',
  'FOLLOW_UP',
  'EMERGENCY',
  'CONSULTATION',
  'PROCEDURE',
  'VACCINATION',
  'THERAPY',
  'OTHER'
]);

export const appointment = pgTable(
  'appointment',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id),
    doctorId: t.uuid().references(() => doctor.id),
    title: t.varchar().notNull(),
    description: t.text(),
    location: t.varchar(),
    startDate: t.timestamp({ mode: 'string' }).notNull(),
    endDate: t.timestamp({ mode: 'string' }).notNull(),
    type: appointmentTypeEnum().default('ROUTINE_CHECKUP').notNull(),
    status: appointmentStatusEnum().default('SCHEDULED').notNull(),
    notes: t.text(),
    virtualMeetingLink: t.varchar(),
    ...timestamps
  }),
  (table) => [index('appointment_profile_idx').on(table.profileId), index('appointment_profile_start_idx').on(table.profileId, table.startDate)]
);

export const selectAppointmentSchema = createSelectSchema(appointment);
export const insertAppointmentSchema = createInsertSchema(appointment);
export const updateAppointmentSchema = createInsertSchema(appointment).partial().extend({
  id: z.string().uuid()
});

export type Appointment = typeof appointment.$inferSelect;
export type AppointmentInsert = typeof appointment.$inferInsert;
