# Backup And Restore Plan Draft

## Backup Scope

- PostgreSQL database.
- Object storage buckets for uploaded patient documents, raw device exports, radiology/imaging files, encrypted database backup artifacts, and immutable audit/export archives.
- Environment configuration and secret inventory, stored outside the repo.

## Restore Testing

Before production, run a timed restore drill:

1. Restore database backup into an isolated environment.
2. Restore a representative object storage snapshot.
3. Verify profile-scoped document access.
4. Verify audit history continuity.
5. Verify device import review queue state.
6. Verify backup and audit archive objects remain encrypted and private.

## Required Metrics

- Recovery point objective.
- Recovery time objective.
- Backup frequency.
- Retention period.
- Last successful restore test date.
