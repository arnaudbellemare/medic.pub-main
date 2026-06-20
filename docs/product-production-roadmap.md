# Product Production Roadmap

This roadmap captures the next viable build work beyond the security controls already added.

For the next architecture layer, use the [FHIR, evidence graph, ReBAC, and clinical workflow roadmap](fhir-evidence-rebac-roadmap.md) as the guiding design. That roadmap defines how patient timelines, source files, device results, clinical decisions, access policy, and Clinical Inbox workflows should converge into one interoperable system.

## Patient Medical Record Expansion

- Add a full patient timeline for consultations, treatments, documents, lab results, radiology, prescriptions, clinical notes, device imports, and administrative events.
- Evolve the timeline into an evidence graph: timeline events should link to source artifacts, clinical decisions, FHIR projections, and audit history.
- Build structured forms for cardiology, dialysis, ophthalmology, reanimation, and any additional pilot specialties.
- Add guided sessions with required steps, validation, timestamps, author identity, and audit trail entries.

## Patient Portal

- Give patients access to profile-owned documents, appointments, invoices, family profiles, and history views allowed by their member permissions.
- Add stronger login flows with OTP or 2FA before production patient access.
- Keep family management profile-scoped so one account can manage multiple authorized profiles without cross-profile leakage.

## Odoo Integration

- Defer Odoo until clinical interoperability and privacy boundaries are stable.
- Define system ownership before implementation: admissions, billing, stock, purchases, payroll, hospitalizations, and patient identity.
- Build bidirectional sync only with conflict handling, retry logs, audit history, and clear rollback procedures.

## Medical Device Interoperability

- Continue Level 1 imports for PDF, XML, CSV, USB, and manual uploads.
- Validate Level 2 DICOM and HL7 with real site samples, conformance statements, patient identifiers, and failure cases.
- Plan Level 3 connectors only after an on-site audit of device model, firmware, protocol, ports, credentials, licensing, and sample exports.
- Normalize all device adapters into a canonical `DeviceResult` shape that creates review items, evidence nodes, timeline events, and FHIR `Observation` or `DiagnosticReport` projections after review.

## Stock And Pharmacy

- Add inventory items, locations, expiry dates, low-stock alerts, and stock movements.
- Separate pharmacy stock from general consumables.
- Link medical acts to automatic deduction only after permissions, audit logs, and override workflows are in place.

## Hospital Operations

- Add operating room planning with staff, rooms, equipment, and conflict checks.
- Add sterilization tracking for cycles, boxes, instruments, and statistics.
- Add reanimation protocols with pharmacy linkage.
- Add meal/restoration workflows connected to hospitalization, purchases, and stock.

## AI And OCR

- Add OCR extraction for prescriptions, lab results, scanned records, and invoices.
- Keep extraction in a review queue before writing structured clinical data.
- Add inconsistency detection and form prefill after reliable human-reviewed parsers exist.

## Infrastructure And Resilience

- Decide the deployment model per clinic: private cloud, local install, or hybrid sync.
- Implement backup, restore, redundancy, monitoring, alerting, and offline/online synchronization.
- Estimate storage separately for documents, imaging, audit logs, and retention windows.
- Use the [scaling readiness plan](scaling-readiness-plan.md) before expanding beyond pilot clinics.

## Go-To-Market Workflow

Prove one operational workflow before broad module expansion:

- Patient profile.
- Upload/import.
- Review queue.
- Timeline.
- Consultation.
- Patient portal.
- Audit log.

FHIR/evidence graph target for this workflow:

- Uploaded or imported file becomes a source artifact.
- Parser output becomes a pending evidence node.
- Clinical Inbox item gates review.
- Approved evidence creates timeline event and clinical decision.
- Patient-visible share creates portal event.
- Every step writes audit/provenance.

Supporting assets:

- [Clinic demo script](clinic-demo-script.md).
- [Five clinic interview plan](clinic-interview-plan.md).
- [Beachhead specialty selection](beachhead-specialty-selection.md).
