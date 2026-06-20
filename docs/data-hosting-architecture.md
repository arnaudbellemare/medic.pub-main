# Data Hosting Architecture

## Decision

Use Fil One or another S3-compatible private object storage provider for file-like clinical data, and keep structured application records in PostgreSQL.

This keeps the app clear about ownership:

- PostgreSQL is the source of truth for clinical records, permissions, workflow state, and audit metadata.
- Object storage is the durable encrypted store for patient files, device exports, imaging payloads, backups, and immutable archives.

## Store In Object Storage

Use private object storage buckets for:

- Patient documents: PDFs, scans, prescriptions, lab reports, discharge summaries, consent forms.
- Device imports: raw CSV, XML, PDF, DICOM, HL7, USB/manual-upload exports.
- Radiology/imaging files and other large binary clinical payloads.
- Encrypted database backup artifacts.
- Immutable audit/export archives.

Object storage access must stay backend-mediated:

- No public buckets for patient data.
- Signed URLs only, with short expiry.
- Profile ownership is checked before a signed URL is issued.
- Uploaded file keys are stored in PostgreSQL records and never treated as authorization by themselves.
- Malware scan status and upload validation evidence are stored as object metadata where available.

## Store In PostgreSQL

Keep structured app data in PostgreSQL:

- Patients and profiles.
- Members, invitations, roles, permissions, and selected profile state.
- Documents metadata and object storage keys.
- Appointments, diagnoses, doctors, history, clinical sessions, prescriptions, billing records, and stock records.
- Device registry records, import status, patient matching, review queue, failure reasons, and payload summaries.
- Audit events: who did what, when, from where, against which profile/resource.

PostgreSQL remains the system of record because it supports transactional integrity, constraints, indexes, profile-scoped authorization checks, audit queries, and clinical workflow state.

## Bucket Model

Recommended production buckets:

- `medic-prod-documents`: patient documents, scans, prescriptions, lab reports.
- `medic-prod-device-imports`: raw device export payloads, DICOM/HL7 files, Level 1 imports.
- `medic-prod-backups`: encrypted database and object snapshot backups.
- `medic-prod-audit-archives`: immutable audit/export archives.

The app supports either a shared object storage bucket or separate buckets through environment variables.

## Environment Variables

Preferred provider-neutral variables:

```text
OBJECT_STORAGE_PROVIDER=fil-one
OBJECT_STORAGE_ENDPOINT=
OBJECT_STORAGE_REGION=eu-west-1
OBJECT_STORAGE_ACCESS_KEY_ID=
OBJECT_STORAGE_SECRET_ACCESS_KEY=
OBJECT_STORAGE_BUCKET=
OBJECT_STORAGE_DOCUMENT_BUCKET=
OBJECT_STORAGE_DEVICE_IMPORT_BUCKET=
OBJECT_STORAGE_BACKUP_BUCKET=
OBJECT_STORAGE_AUDIT_ARCHIVE_BUCKET=
OBJECT_STORAGE_FORCE_PATH_STYLE=true
OBJECT_STORAGE_PUBLIC_ACCESS=false
SIGNED_URL_EXPIRES_SECONDS=300
```

Fil One aliases are also supported:

```text
FIL_ONE_ENDPOINT=
FIL_ONE_REGION=eu-west-1
FIL_ONE_ACCESS_KEY_ID=
FIL_ONE_SECRET_ACCESS_KEY=
FIL_ONE_BUCKET=
FIL_ONE_FORCE_PATH_STYLE=true
```

Legacy DigitalOcean-style variables still work as a fallback for local or existing deployments:

```text
DO_ENDPOINT=
DO_SPACES_KEY=
DO_SPACES_SECRET=
DO_BUCKET=
```

## Production Requirements

Before storing real patient information, collect vendor evidence:

- Data residency statement.
- Encryption at rest and in transit documentation.
- DPA, BAA, or local healthcare data agreement as required by market.
- SOC 2, ISO 27001, or equivalent security evidence.
- Object Lock/WORM retention capabilities for audit archives.
- Backup, durability, deletion, and breach-notification terms.
- Subprocessor list and support escalation path.

## Implementation Notes

- Current upload paths use `apps/server/src/lib/s3.ts`, now backed by provider-neutral object storage config.
- `apps/server/src/router/file.ts` uploads patient documents to object storage and returns short-lived signed URLs.
- `packages/database/schema/document.ts` stores the document metadata and object key.
- `packages/database/schema/device.ts` links device imports to document records for raw payloads.
- `packages/database/schema/history.ts` stores access history in PostgreSQL; immutable archives can later be exported to the audit archive bucket.
