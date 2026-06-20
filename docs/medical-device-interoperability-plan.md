# Medical Device Interoperability Plan

## Current Scope

Odoo integration is deferred. The viable clinical priority is device interoperability for the on-site equipment list.

Device interoperability should follow the broader [FHIR, evidence graph, ReBAC, and clinical workflow roadmap](fhir-evidence-rebac-roadmap.md). In practice, each validated adapter should produce a canonical `DeviceResult`, a source artifact, a Clinical Inbox review item, and eventually a FHIR `Observation` or `DiagnosticReport` projection after human review.

## Level 1: File And Manual Imports

Supported first:

- PDF reports
- XML exports
- CSV exports
- USB/manual uploads
- Manual entry linked to an uploaded document

Implementation rule: store the uploaded clinical artifact as a profile-scoped document and store only import metadata in `medical_device_import.payload_summary`. Do not store raw PDF/XML/CSV/HL7 payloads in JSON logs.

Minimum workflow:

1. Register the device in `medical_device`.
2. Upload or reference the exported file as a document.
3. Create a Level 1 import log with protocol, source filename, optional patient identifier, row/count metadata, and review status.
4. Mark unmatched imports as `NEEDS_REVIEW` until a user confirms the patient/document match.
5. After approval, create an evidence node and timeline event instead of writing directly into the patient story without provenance.

## Level 2: Standard Medical Protocols

Supported foundation:

- HL7 message summary import
- DICOM metadata summary import
- DICOM Worklist registry support

HL7 requirements before production:

- Confirm message versions used on site.
- Validate MSH, PID, OBR, and OBX segment expectations.
- Map patient identifiers to the local profile identity model.
- Define reject/retry handling for malformed messages.

DICOM requirements before production:

- Confirm whether each modality exports files, pushes to PACS, or requires a DICOM listener.
- Capture AE title, host, port, modality, Study Instance UID, Series Instance UID, SOP Instance UID, and accession number.
- Decide whether this app stores DICOM files directly or references PACS/object storage documents.
- Run conformance tests against representative devices before enabling automated import.

## Level 3: On-Site Audit Required

Level 3 covers proprietary, serial, TCP/IP, video/image export, probes, ECG-specific, and vendor-licensed integrations. These must not be promised as plug-and-play.

Per-device audit checklist:

1. Identify manufacturer, exact model, firmware/software version, department, owner, and clinical workflow.
2. Photograph/export configuration screens where allowed by policy.
3. Confirm available interfaces: DICOM, HL7, USB, Ethernet, serial, SCP-ECG, proprietary SDK, PDF/CSV/XML export, or vendor cloud.
4. Record network requirements: static IP, port, protocol, TLS support, VPN, VLAN, firewall rules, AE title, credentials, and certificate needs.
5. Confirm vendor licensing and maintenance contract requirements.
6. Collect sample non-production exports/messages and conformance statements.
7. Define patient matching rules and manual review fallback.
8. Define failure handling: retry, quarantine, alert, and rollback.
9. Validate privacy controls: least privilege, no shared device credentials, encrypted transport/storage, audit logs, and retention limits.
10. Produce an implementation estimate per device after the audit, not before.

## Security Requirements

- All device reads/writes must be profile-scoped.
- Device import logs must never grant access to another profile's documents.
- Raw clinical payloads should live in document storage, not log JSON.
- Patient matching should default to review when confidence is low.
- Every import create/update should be auditable through access history.
- Every approved import should preserve provenance: source artifact, parser version, reviewer, patient match, clinical decision, and timeline event.
