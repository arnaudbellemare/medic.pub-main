import {
  account,
  appointment,
  clinicalSession,
  db,
  diagnosis,
  doctor,
  document,
  eq,
  medicalDevice,
  medicalDeviceImport,
  member,
  profile,
  profileDiagnosis,
  stockItem,
  stockMovement,
  user
} from '@repo/database';
import { hashPassword } from 'better-auth/crypto';
import 'dotenv/config';

const demoEmail = 'demo@medic.pub';
const demoPassword = 'Password123!';
const demoUserId = 'demo-user-local';

const requireLocalOnly = () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo credentials in production.');
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to seed the demo account.');
  }

  const allowedHosts = new Set(['localhost', '127.0.0.1', '::1']);
  const allowRemoteSeed = process.env.ALLOW_REMOTE_DEMO_SEED === 'true';

  try {
    const parsedDatabaseUrl = new URL(databaseUrl);

    if (!allowRemoteSeed && !allowedHosts.has(parsedDatabaseUrl.hostname)) {
      throw new Error(
        'Refusing to seed known demo credentials into a non-local database. Set ALLOW_REMOTE_DEMO_SEED=true only for an intentional disposable environment.'
      );
    }
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('DATABASE_URL must be a valid URL to seed the demo account safely.');
    }

    throw error;
  }
};

const daysFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const isoDaysFromNow = (days: number) => daysFromNow(days).toISOString();

const getOrCreateDemoUser = async () => {
  const now = new Date();
  const passwordHash = await hashPassword(demoPassword);

  const existingUser = await db.query.user.findFirst({
    where: eq(user.email, demoEmail)
  });

  if (existingUser) {
    await db
      .update(user)
      .set({
        emailVerified: true,
        role: 'ADMIN',
        updatedAt: now
      })
      .where(eq(user.id, existingUser.id));

    const existingAccount = await db.query.account.findFirst({
      where(fields, operators) {
        return operators.and(
          operators.eq(fields.userId, existingUser.id),
          operators.eq(fields.providerId, 'credential')
        );
      }
    });

    if (existingAccount) {
      await db
        .update(account)
        .set({
          password: passwordHash,
          updatedAt: now
        })
        .where(eq(account.id, existingAccount.id));
    } else {
      await db.insert(account).values({
        id: crypto.randomUUID(),
        accountId: existingUser.id,
        providerId: 'credential',
        userId: existingUser.id,
        password: passwordHash,
        createdAt: now,
        updatedAt: now
      });
    }

    return existingUser.id;
  }

  await db.insert(user).values({
    id: demoUserId,
    name: 'Demo Clinic Admin',
    email: demoEmail,
    emailVerified: true,
    role: 'ADMIN',
    createdAt: now,
    updatedAt: now
  });

  await db.insert(account).values({
    id: crypto.randomUUID(),
    accountId: demoUserId,
    providerId: 'credential',
    userId: demoUserId,
    password: passwordHash,
    createdAt: now,
    updatedAt: now
  });

  return demoUserId;
};

const getOrCreateDemoProfile = async (userId: string) => {
  const existingMember = await db.query.member.findFirst({
    where: eq(member.userId, userId)
  });

  if (existingMember) {
    await db
      .update(user)
      .set({
        selectedProfileId: existingMember.profileId,
        updatedAt: new Date()
      })
      .where(eq(user.id, userId));
    return existingMember.profileId;
  }

  const [newProfile] = await db
    .insert(profile)
    .values({
      firstName: 'Nadia',
      lastName: 'Demo',
      email: demoEmail,
      dateOfBirth: '1984-04-12',
      address: '100 Demo Clinic Road',
      phoneNumber: '+1 555 0100',
      gender: 'FEMALE',
      notes: 'Local-only demo profile for workflow testing.'
    })
    .returning();

  if (!newProfile) {
    throw new Error('Failed to create demo profile.');
  }

  await db.insert(member).values({
    profileId: newProfile.id,
    userId,
    clinicRole: 'ADMIN',
    documentAccessLevel: 'WRITE',
    doctorAccessLevel: 'WRITE',
    diagnosisAccessLevel: 'WRITE',
    appointmentAccessLevel: 'WRITE',
    profileAccessLevel: 'WRITE',
    historyAccessLevel: 'WRITE',
    memberAccessLevel: 'WRITE',
    relationType: 'OWNER'
  });

  await db
    .update(user)
    .set({
      selectedProfileId: newProfile.id,
      updatedAt: new Date()
    })
    .where(eq(user.id, userId));

  return newProfile.id;
};

const seedClinicalData = async (profileId: string) => {
  let demoDoctor = await db.query.doctor.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.email, 'cardiology.demo@medic.pub')
      );
    }
  });

  if (!demoDoctor) {
    [demoDoctor] = await db
      .insert(doctor)
      .values({
        profileId,
        firstName: 'Amir',
        lastName: 'Cardio',
        specialty: 'CARDIOLOGIST',
        practiceName: 'Demo Cardiology Unit',
        phoneNumber: '+1 555 0101',
        email: 'cardiology.demo@medic.pub',
        isPreferred: true,
        notes: 'Seeded doctor for local demo workflows.'
      })
      .returning();
  }

  const existingAppointment = await db.query.appointment.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.title, 'Demo follow-up consultation')
      );
    }
  });

  let demoAppointment = existingAppointment;
  if (!demoAppointment) {
    [demoAppointment] = await db
      .insert(appointment)
      .values({
        profileId,
        doctorId: demoDoctor?.id,
        title: 'Demo follow-up consultation',
        description: 'Review imported lab result and update treatment plan.',
        location: 'Room 2',
        startDate: isoDaysFromNow(2),
        endDate: isoDaysFromNow(2),
        type: 'CONSULTATION',
        status: 'CONFIRMED'
      })
      .returning();
  }

  let demoDiagnosis = await db.query.diagnosis.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.code, 'DEMO-HTN'), operators.eq(fields.codingSystem, 'ICD-11'));
    }
  });

  if (!demoDiagnosis) {
    [demoDiagnosis] = await db
      .insert(diagnosis)
      .values({
        codingSystem: 'ICD-11',
        code: 'DEMO-HTN',
        name: 'Demo hypertension',
        description: 'Seeded diagnosis for local product workflow testing.'
      })
      .returning();
  }

  if (demoDiagnosis) {
    const existingProfileDiagnosis = await db.query.profileDiagnosis.findFirst({
      where(fields, operators) {
        return operators.and(
          operators.eq(fields.profileId, profileId),
          operators.eq(fields.diagnosisId, demoDiagnosis.id)
        );
      }
    });

    if (!existingProfileDiagnosis) {
      await db.insert(profileDiagnosis).values({
        profileId,
        diagnosisId: demoDiagnosis.id,
        severity: 'MODERATE',
        status: 'MANAGED',
        firstObserved: '2024-01-15',
        diagnosedBy: 'Dr. Amir Cardio',
        personalSymptoms: 'Occasional headaches',
        treatment: 'Lifestyle measures and medication review',
        notes: 'Seeded profile diagnosis.'
      });
    }
  }

  const existingDocument = await db.query.document.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.profileId, profileId), operators.eq(fields.path, 'demo/lab-result.pdf'));
    }
  });

  let demoDocument = existingDocument;
  if (!demoDocument) {
    [demoDocument] = await db
      .insert(document)
      .values({
        profileId,
        title: 'Demo lab result',
        path: 'demo/lab-result.pdf',
        description: 'Seeded document record for timeline and device review.',
        type: 'LAB_RESULT',
        timestamp: isoDaysFromNow(-3)
      })
      .returning();
  }

  const existingSession = await db.query.clinicalSession.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.title, 'Demo cardiology consultation')
      );
    }
  });

  if (!existingSession) {
    await db.insert(clinicalSession).values({
      profileId,
      doctorId: demoDoctor?.id,
      appointmentId: demoAppointment?.id,
      linkedDocumentId: demoDocument?.id,
      title: 'Demo cardiology consultation',
      specialty: 'CARDIOLOGY',
      status: 'NEEDS_REVIEW',
      reasonForVisit: 'Follow-up for blood pressure control.',
      vitals: {
        bloodPressure: '132/84',
        pulse: '74',
        temperature: '36.8 C',
        weight: '74 kg'
      },
      structuredInputs: {
        ecgSummary: 'Sinus rhythm',
        chestPainScore: '0'
      },
      assessment: 'Stable patient, review imported lab result before signing.',
      treatmentPlan: 'Continue current plan and schedule follow-up.',
      prescriptionNotes: 'No medication change in demo seed.',
      followUpInstructions: 'Return in 4 weeks with home BP log.',
      followUpDate: isoDaysFromNow(28)
    });
  }
};

const seedDeviceData = async (profileId: string) => {
  let device = await db.query.medicalDevice.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.profileId, profileId), operators.eq(fields.name, 'Demo lab analyzer'));
    }
  });

  if (!device) {
    [device] = await db
      .insert(medicalDevice)
      .values({
        profileId,
        name: 'Demo lab analyzer',
        manufacturer: 'DemoMed',
        model: 'DX-100',
        department: 'Laboratory',
        protocol: 'CSV',
        integrationLevel: 'LEVEL_1',
        status: 'READY',
        connectionMode: 'Manual CSV export',
        notes: 'Seeded device for import review queue.'
      })
      .returning();
  }

  if (!device) {
    return;
  }

  const existingImport = await db.query.medicalDeviceImport.findFirst({
    where(fields, operators) {
      return operators.and(
        operators.eq(fields.profileId, profileId),
        operators.eq(fields.sourceFilename, 'demo-lab-export.csv')
      );
    }
  });

  if (!existingImport) {
    await db.insert(medicalDeviceImport).values({
      profileId,
      deviceId: device.id,
      sourceFilename: 'demo-lab-export.csv',
      sourceProtocol: 'CSV',
      status: 'NEEDS_REVIEW',
      patientIdentifier: 'DEMO-PATIENT-001',
      payloadSummary: {
        rowCount: 12,
        measurementCount: 6,
        sourceLocation: 'LOCAL_EXPORT'
      }
    });
  }
};

const seedStockData = async (profileId: string, userId: string) => {
  let item = await db.query.stockItem.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.profileId, profileId), operators.eq(fields.name, 'Demo saline 0.9%'));
    }
  });

  if (!item) {
    [item] = await db
      .insert(stockItem)
      .values({
        profileId,
        name: 'Demo saline 0.9%',
        sku: 'DEMO-SALINE',
        category: 'PHARMACY',
        location: 'Pharmacy',
        quantityOnHand: 8,
        reorderPoint: 10,
        unit: 'bag',
        expiryDate: isoDaysFromNow(60),
        supplier: 'Demo supplier',
        notes: 'Seeded low-stock item.'
      })
      .returning();
  }

  if (!item) {
    return;
  }

  const existingMovement = await db.query.stockMovement.findFirst({
    where(fields, operators) {
      return operators.and(operators.eq(fields.profileId, profileId), operators.eq(fields.itemId, item.id));
    }
  });

  if (!existingMovement) {
    await db.insert(stockMovement).values({
      profileId,
      itemId: item.id,
      performedBy: userId,
      type: 'RECEIVE',
      quantity: 8,
      reason: 'Initial local demo stock',
      reference: 'DEMO-SEED'
    });
  }
};

const main = async () => {
  requireLocalOnly();

  const userId = await getOrCreateDemoUser();
  const profileId = await getOrCreateDemoProfile(userId);

  await seedClinicalData(profileId);
  await seedDeviceData(profileId);
  await seedStockData(profileId, userId);

  console.log('Demo account ready:');
  console.log(`  Email: ${demoEmail}`);
  console.log(`  Password: ${demoPassword}`);
};

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
