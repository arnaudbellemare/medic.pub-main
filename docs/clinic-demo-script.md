# Clinic Demo Script

## Goal

Run a seven-minute clinic sales demo that proves one complete workflow:

Patient profile -> upload/import -> review -> timeline -> consultation -> patient portal -> audit log.

The demo should sell outcomes, not storage.

## Demo Setup

- Login: `demo@medic.pub`
- Password: `Password123!`
- Role: Admin command center
- Demo patient: Nadia Demo
- Primary specialty story: cardiology follow-up with imported lab/device result.

## Seven-Minute Flow

### 0:00-0:45 Login As Admin

Show the admin dashboard and explain the worklist:

- Needs review.
- Recently imported.
- Upcoming consultations.
- Unsigned notes.
- Patient documents pending approval.

Message:

> The clinic starts the day from a patient-prep worklist, not a generic dashboard.

### 0:45-1:45 Show Patient Timeline

Open the patient timeline. Show documents, diagnoses, appointments, device imports, consultations, and audit events organized around the patient.

Message:

> The patient timeline is the clinical source of context before anyone starts a consultation.

### 1:45-2:45 Upload Or Import Lab PDF/CSV

Show the documents area or device import area. Explain that Level 1 imports are handled first:

- PDF.
- CSV.
- XML.
- USB/manual upload.

Message:

> Clinics can start with real exports they already have before deeper DICOM or HL7 integration.

### 2:45-4:00 Review Device Import

Open the device import review queue. Show each decision:

- Match patient.
- Open or attach source file.
- Approve import.
- Mark duplicate.
- Reject with reason.
- Link to consultation.

Message:

> The review queue prevents raw device files from entering the patient record without human confirmation.

### 4:00-5:15 Doctor Opens Consultation

Open the consultation workflow. Show required sections:

- Reason for visit.
- Vitals.
- Assessment.
- Treatment plan.
- Follow-up.
- Sign/review status.

Message:

> The doctor sees imported context before writing the note, then signs a structured clinical session.

### 5:15-6:15 Patient Sees Approved Document

Open the patient portal. Show approved documents, upcoming appointments, family profile access, and health history.

Message:

> Patients see what has been approved for them, without getting access to staff-only review workflows.

### 6:15-7:00 Admin Sees Audit Log

Open history/audit. Show user, profile, resource, action, timestamp, and success/failure.

Message:

> The clinic can prove who accessed or changed patient information.

## Closing Outcome

Use this close:

> Medic.pub helps clinics prepare patient files faster, reduce missing documents, review device results safely, and give patients controlled access without replacing the whole hospital system on day one.

## Demo Success Criteria

- The viewer understands the patient-prep workflow in under two minutes.
- The review queue feels operationally necessary.
- The patient portal feels controlled, not risky.
- The audit story feels credible.
- The buyer can imagine one department using this before a full hospital rollout.
