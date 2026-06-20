# Data Retention Policy Draft

## Draft Position

Clinical records, device imports, audit logs, and uploaded documents should not be deleted casually. Retention periods must be finalized per launch jurisdiction and clinic contract.

## Current Technical State

- Profiles are soft-deleted through `deletedAt`.
- Audit history is append-only through database triggers.
- Uploaded files are profile-owned through linked document records.
- Device import logs preserve status, review state, and failure reasons.

## Required Decisions

- Minimum and maximum retention period for patient records.
- Retention period for audit logs.
- Process for patient deletion/export requests.
- Legal hold procedure.
- Backup retention and purge process.

## Recommended Next Step

Create a jurisdiction-specific retention matrix before any pilot with real patient data.
