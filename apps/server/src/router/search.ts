import { o } from '../lib/orpc';
import { profileMiddleware } from '../middlewares/profile-middleware';
import { and, db, eq, ilike, inArray, or } from '@repo/database';
import { appointment, diagnosis, doctor, document, profileDiagnosis } from '@repo/database';
import { z } from 'zod';

const global = o
  .use(profileMiddleware)
  .input(
    z.object({
      query: z.string().min(1).max(100)
    })
  )
  .handler(async ({ input, context }) => {
    const searchTerm = `%${input.query}%`;
    const canReadDocuments = context.member.documentAccessLevel !== 'NONE';
    const canReadDoctors = context.member.doctorAccessLevel !== 'NONE';
    const canReadAppointments = context.member.appointmentAccessLevel !== 'NONE';
    const canReadDiagnoses = context.member.diagnosisAccessLevel !== 'NONE';

    // Recherche dans les documents
    const documents = canReadDocuments
      ? await db.query.document.findMany({
          where: and(
            eq(document.profileId, context.profile.id),
            or(ilike(document.title, searchTerm), ilike(document.description, searchTerm))
          ),
          limit: 10
        })
      : [];

    // Recherche dans les docteurs
    const doctors = canReadDoctors
      ? await db.query.doctor.findMany({
          where: and(
            eq(doctor.profileId, context.profile.id),
            or(
              ilike(doctor.firstName, searchTerm),
              ilike(doctor.lastName, searchTerm),
              ilike(doctor.practiceName, searchTerm)
            )
          ),
          limit: 10
        })
      : [];

    // Recherche dans les rendez-vous
    const appointments = canReadAppointments
      ? await db.query.appointment.findMany({
          where: and(
            eq(appointment.profileId, context.profile.id),
            or(
              ilike(appointment.title, searchTerm),
              ilike(appointment.description, searchTerm),
              ilike(appointment.location, searchTerm)
            )
          ),
          limit: 10
        })
      : [];

    // Recherche dans les diagnostics par nom
    const diagnosisByName = canReadDiagnoses
      ? await db.query.diagnosis.findMany({
          where: ilike(diagnosis.name, searchTerm),
          limit: 20
        })
      : [];

    // Recherche dans les diagnostics de profil avec les informations du diagnostic
    const diagnosisIds = diagnosisByName.map((d) => d.id);
    const profileDiagnosisFilters = [
      ilike(profileDiagnosis.diagnosedBy, searchTerm),
      ilike(profileDiagnosis.personalSymptoms, searchTerm),
      ilike(profileDiagnosis.treatment, searchTerm),
      ilike(profileDiagnosis.notes, searchTerm)
    ];

    if (diagnosisIds.length > 0) {
      profileDiagnosisFilters.push(inArray(profileDiagnosis.diagnosisId, diagnosisIds));
    }

    const profileDiagnoses = canReadDiagnoses
      ? await db.query.profileDiagnosis.findMany({
          where: and(eq(profileDiagnosis.profileId, context.profile.id), or(...profileDiagnosisFilters)),
          limit: 10
        })
      : [];

    const profileDiagnosisIds = profileDiagnoses.map((pd) => pd.diagnosisId);
    const diagnosisResults =
      canReadDiagnoses && profileDiagnosisIds.length > 0
        ? await db.query.diagnosis.findMany({
            where: inArray(diagnosis.id, profileDiagnosisIds)
          })
        : [];

    return {
      documents:
        canReadDocuments
          ? documents.map((doc) => ({
              id: doc.id,
              title: doc.title,
              description: doc.description || '',
              type: 'document' as const,
              href: `/documents/${doc.id}`,
              createdAt: doc.createdAt
            }))
          : [],
      doctors:
        canReadDoctors
          ? doctors.map((doc) => ({
              id: doc.id,
              title: `${doc.firstName} ${doc.lastName}`,
              description: doc.practiceName || doc.specialty || '',
              type: 'doctor' as const,
              href: `/medical-data/doctors/${doc.id}`,
              createdAt: doc.createdAt
            }))
          : [],
      appointments:
        canReadAppointments
          ? appointments.map((apt) => ({
              id: apt.id,
              title: apt.title,
              description: apt.description || apt.location || '',
              type: 'appointment' as const,
              href: `/medical-data/appointments/${apt.id}`,
              createdAt: apt.createdAt
            }))
          : [],
      diagnoses:
        canReadDiagnoses
          ? profileDiagnoses.map((pd) => ({
              id: pd.id,
              title: diagnosisResults.find((d) => d.id === pd.diagnosisId)?.name || 'Diagnostic',
              description:
                pd.personalSymptoms || diagnosisResults.find((d) => d.id === pd.diagnosisId)?.description || '',
              type: 'diagnosis' as const,
              href: `/medical-data/diagnosis/${pd.id}`,
              createdAt: pd.createdAt
            }))
          : []
    };
  });

export const searchRouter = {
  global
};
