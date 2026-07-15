import {
  account,
  clinic,
  db,
  eq,
  inArray,
  member,
  organization,
  organizationMember,
  patientClinicEnrollment,
  profile,
  user
} from '@repo/database';
import { hashPassword } from 'better-auth/crypto';
import 'dotenv/config';

const readPositiveInt = (name: string, fallback: number) => {
  const marker = `--${name}=`;
  const raw = process.argv.find((value) => value.startsWith(marker))?.slice(marker.length);
  const value = raw ? Number(raw) : fallback;
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer.`);
  return value;
};

const clinicCount = readPositiveInt('clinics', 1);
const patientsPerClinic = readPositiveInt('patients-per-clinic', 200);
const syntheticPassword = process.env.SYNTHETIC_PASSWORD;

const assertSafeTarget = () => {
  if (process.env.CONFIRM_SYNTHETIC_DATA !== 'true') {
    throw new Error('Set CONFIRM_SYNTHETIC_DATA=true to acknowledge that this writes synthetic records.');
  }
  if (!syntheticPassword || syntheticPassword.length < 16) {
    throw new Error('SYNTHETIC_PASSWORD must contain at least 16 characters.');
  }
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_SYNTHETIC_SEED !== 'true') {
    throw new Error('Refusing to seed a production-mode environment without ALLOW_SYNTHETIC_SEED=true.');
  }
};

const getOrCreateOrganization = async () => {
  const existing = await db.query.organization.findFirst({ where: eq(organization.slug, 'synthetic-pilot') });
  if (existing) return existing;
  const [created] = await db.insert(organization).values({
    name: 'Medic.pub Synthetic Pilot',
    slug: 'synthetic-pilot',
    status: 'ACTIVE',
    region: process.env.AWS_REGION ?? 'ca-central-1',
    dataResidencyRegion: process.env.AWS_REGION ?? 'ca-central-1',
    notes: 'SYNTHETIC DATA ONLY'
  }).returning();
  if (!created) throw new Error('Synthetic organization could not be created.');
  return created;
};

const getOrCreateClinicAdmin = async (organizationId: string, clinicId: string, clinicIndex: number) => {
  const email = `synthetic-admin-${clinicIndex}@example.invalid`;
  let admin = await db.query.user.findFirst({ where: eq(user.email, email) });
  if (!admin) {
    const id = crypto.randomUUID();
    const now = new Date();
    [admin] = await db.insert(user).values({
      id,
      name: `Synthetic Clinic ${clinicIndex} Admin`,
      email,
      emailVerified: true,
      role: 'ADMIN',
      createdAt: now,
      updatedAt: now
    }).returning();
    if (!admin) throw new Error(`Synthetic admin ${clinicIndex} could not be created.`);
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: 'credential',
      userId: id,
      password: await hashPassword(syntheticPassword!),
      createdAt: now,
      updatedAt: now
    });
  }

  await db.insert(organizationMember).values({
    organizationId,
    clinicId,
    userId: admin.id,
    role: 'CLINIC_ADMIN'
  }).onConflictDoNothing();
  return admin;
};

const seedClinicPatients = async (
  organizationId: string,
  clinicRecord: typeof clinic.$inferSelect,
  adminUserId: string,
  clinicIndex: number
) => {
  const emails = Array.from({ length: patientsPerClinic }, (_, index) =>
    `synthetic-patient-${clinicIndex}-${String(index + 1).padStart(4, '0')}@example.invalid`
  );
  const existing = await db.select({ email: profile.email }).from(profile).where(inArray(profile.email, emails));
  const existingEmails = new Set(existing.map((item) => item.email));

  for (let offset = 0; offset < emails.length; offset += 100) {
    const batch = emails.slice(offset, offset + 100).filter((email) => !existingEmails.has(email));
    if (batch.length === 0) continue;
    const createdProfiles = await db.insert(profile).values(batch.map((email, batchIndex) => {
      const patientNumber = offset + batchIndex + 1;
      return {
        organizationId,
        clinicId: clinicRecord.id,
        firstName: `Synthetic${clinicIndex}`,
        lastName: `Patient${String(patientNumber).padStart(4, '0')}`,
        email,
        dateOfBirth: `19${70 + (patientNumber % 25)}-01-15`,
        address: `${patientNumber} Synthetic Test Avenue`,
        phoneNumber: `+1-555-${String(clinicIndex).padStart(3, '0')}-${String(patientNumber).padStart(4, '0')}`,
        gender: patientNumber % 2 === 0 ? 'FEMALE' : 'MALE',
        notes: 'SYNTHETIC DATA ONLY — safe for staging load and isolation tests.'
      };
    })).returning();

    await db.insert(member).values(createdProfiles.map((patient) => ({
      profileId: patient.id,
      organizationId,
      clinicId: clinicRecord.id,
      userId: adminUserId,
      clinicRole: 'ADMIN' as const,
      documentAccessLevel: 'WRITE' as const,
      doctorAccessLevel: 'WRITE' as const,
      diagnosisAccessLevel: 'WRITE' as const,
      appointmentAccessLevel: 'WRITE' as const,
      profileAccessLevel: 'WRITE' as const,
      historyAccessLevel: 'WRITE' as const,
      memberAccessLevel: 'WRITE' as const,
      relationType: 'OTHER' as const
    }))).onConflictDoNothing();

    await db.insert(patientClinicEnrollment).values(createdProfiles.map((patient) => ({
      organizationId,
      clinicId: clinicRecord.id,
      profileId: patient.id,
      status: 'ACTIVE' as const,
      consentState: 'GRANTED' as const,
      primaryPractitionerUserId: adminUserId,
      enrolledAt: new Date().toISOString(),
      notes: 'SYNTHETIC DATA ONLY'
    }))).onConflictDoNothing();
  }

  return db.select({ id: profile.id }).from(profile).where(eq(profile.clinicId, clinicRecord.id));
};

const main = async () => {
  assertSafeTarget();
  const org = await getOrCreateOrganization();
  const summary: Array<{ clinic: string; patients: number; adminEmail: string }> = [];

  for (let index = 1; index <= clinicCount; index += 1) {
    const slug = `synthetic-clinic-${index}`;
    let clinicRecord = await db.query.clinic.findFirst({
      where(fields, operators) {
        return operators.and(operators.eq(fields.organizationId, org.id), operators.eq(fields.slug, slug));
      }
    });
    if (!clinicRecord) {
      [clinicRecord] = await db.insert(clinic).values({
        organizationId: org.id,
        name: `Synthetic Clinic ${index}`,
        slug,
        timezone: 'America/Toronto',
        status: 'ACTIVE'
      }).returning();
    }
    if (!clinicRecord) throw new Error(`Synthetic clinic ${index} could not be created.`);
    const admin = await getOrCreateClinicAdmin(org.id, clinicRecord.id, index);
    const patients = await seedClinicPatients(org.id, clinicRecord, admin.id, index);
    summary.push({ clinic: clinicRecord.name, patients: patients.length, adminEmail: admin.email });
  }

  console.log(JSON.stringify({ organizationId: org.id, requested: { clinicCount, patientsPerClinic }, summary }, null, 2));
};

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
