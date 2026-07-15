# ADR 0001: Tenant Context and Patient Enrollment

- Status: Accepted
- Date: 2026-07-10
- Decision owners: Product, clinical safety, privacy, engineering
- Plan: `docs/modular-workflow-agent-platform-plan.md`

## Context

Medic.pub already models organizations, clinics, profiles and organization members. The next platform layer must support multiple clinic locations, practitioners assigned to more than one clinic or specialty, and patients receiving care from more than one clinic without treating identity as authorization.

A profile currently carries nullable `organizationId` and `clinicId` fields. That is sufficient for the existing pilot, but a single clinic field cannot describe a patient who is enrolled in multiple clinics in the same organization. It also risks making a shared identity appear automatically accessible everywhere.

## Decision

1. A patient profile is an organization-scoped identity record.
2. A patient's operational relationship with a clinic is represented by an explicit `patient_clinic_enrollment` record.
3. Clinic access requires both an authorized actor relationship/assignment and an active enrollment or another explicit policy grant. Identity alone never grants access.
4. Locations belong to clinics. Practitioner assignments bind a workforce user to an organization, clinic, optional location, specialty and clinic role for an effective period.
5. Every clinical request resolves organization, clinic, patient and purpose server-side. Client-supplied context identifiers are never treated as proof of access.
6. Existing profile `clinicId` remains temporarily as a compatibility/default-clinic field. New multi-clinic behavior reads enrollments, and the compatibility field will be removed or redefined only after migration evidence supports it.
7. Cross-organization sharing is out of scope for the first release. It requires an explicit referral/consent contract and must not reuse organization-local enrollment implicitly.

## Consequences

- One organization can avoid duplicate patient identities while still isolating clinic operations.
- Clinic onboarding and context switching can be implemented without copying patient records.
- Policy checks become slightly more complex because they must evaluate assignment, enrollment and consent separately.
- Tenant IDs must be backfilled and made mandatory on production workflow records before real-data rollout.
- If legal or operational review rejects organization-scoped identity, the fallback is linked clinic-local profiles; enrollment remains useful in either model.

## Verification

- Cross-tenant and cross-clinic ID-substitution tests cover profiles, files, search, workflow, summaries and agent APIs.
- A user assigned to two clinics sees different capability and patient sets after switching context.
- Cloning a clinic blueprint copies no profiles, enrollments, documents, evidence, secrets or encounters.
