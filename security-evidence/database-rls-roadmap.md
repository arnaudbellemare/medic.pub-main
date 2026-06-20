# Database Row-Level Security Roadmap

Row-level security can add defense-in-depth for patient-owned records, but it should be introduced only after the app has a reliable way to set the active profile/user context for every database transaction.

## Candidate Tables

- `document`
- `appointment`
- `doctor`
- `profile_diagnosis`
- `history`
- `member`
- `medical_device`
- `medical_device_import`

## Required Design Before Enabling

- Database session variables for authenticated user ID and active profile ID.
- A migration-safe policy rollout plan.
- Admin/service-role bypass rules for migrations and background jobs.
- Tests proving cross-profile reads/writes fail at the database layer.
- Performance review for profile-scoped indexes and policies.

## Current Position

Application-level profile scoping and database indexes/constraints are implemented now. RLS remains a recommended next defense layer after database session context is standardized.
