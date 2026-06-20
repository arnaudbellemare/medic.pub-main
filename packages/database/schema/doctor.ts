import { timestamps } from '../utils/timestamps';
import { profile } from './profile';
import { index, pgEnum, pgTable } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

export const doctorSpecialtyEnum = pgEnum('doctor_specialty', [
  'GENERAL_PRACTITIONER',
  'PEDIATRICIAN',
  'CARDIOLOGIST',
  'DERMATOLOGIST',
  'NEUROLOGIST',
  'PSYCHIATRIST',
  'GYNECOLOGIST',
  'OPHTHALMOLOGIST',
  'ORTHOPEDIST',
  'DENTIST',
  'OTHER'
]);

export const doctor = pgTable(
  'doctor',
  (t) => ({
    id: t.uuid().primaryKey().defaultRandom(),
    profileId: t
      .uuid()
      .notNull()
      .references(() => profile.id),
    firstName: t.varchar().notNull(),
    lastName: t.varchar().notNull(),
    specialty: doctorSpecialtyEnum().default('OTHER'),
    practiceName: t.varchar(),
    address: t.varchar(),
    city: t.varchar(),
    state: t.varchar(),
    zipCode: t.varchar(),
    phoneNumber: t.varchar(),
    email: t.varchar(),
    licenseNumber: t.varchar(),
    acceptsInsurance: t.boolean().default(true),
    acceptedInsurances: t.text(),
    officeHours: t.text(),
    notes: t.text(),
    isPreferred: t.boolean().default(false),
    rating: t.integer(),
    website: t.varchar(),
    ...timestamps
  }),
  (table) => [index('doctor_profile_idx').on(table.profileId)]
);

export const selectDoctorSchema = createSelectSchema(doctor);
export const insertDoctorSchema = createInsertSchema(doctor);
export const updateDoctorSchema = createInsertSchema(doctor).partial().extend({
  id: z.string().uuid()
});

export type Doctor = typeof doctor.$inferSelect;
export type DoctorInsert = typeof doctor.$inferInsert;
