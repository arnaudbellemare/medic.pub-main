# Modular Platform Migration And Reconciliation Runbook

This runbook covers migrations `0018` through `0021`. It does not authorize applying them to production.

## Before Migration

1. Assign migration owner, clinical validation owner and rollback decision owner.
2. Record backup identifier, source row counts and maintenance window.
3. Restore the backup into an isolated environment and prove it is usable.
4. Run `pnpm ops:reconcile` against the restored copy. Report mode never writes data.
5. Resolve all legacy null tenant identifiers and scope mismatches with an approved, reviewed backfill.

## Staging Gate

1. Apply migrations with `pnpm db:migrate` in staging only after approval.
2. Run `pnpm ops:reconcile:strict`; archive the JSON output.
3. Compare identifiers and counts for organizations, clinics, profiles, enrollments, module installations, workflow runs and agent records.
4. Sample signed encounters and clinical content with the clinical validation owner.
5. Exercise workflow transitions, overdue scans, context refresh, webhook retry/dead-letter handling and tenant denial monitoring.

## Production Execution

Use the same immutable application and migration artifacts validated in staging. Stop immediately if migration output differs, reconciliation is not 100%, or monitoring/audit capture is unavailable. Never invent missing tenant or patient mappings during the window.

## Rollback

The safe rollback is service rollback plus database restore to the verified pre-migration backup. Do not manually reverse immutable workflow records or delete audit history. Record recovery point, recovery time, lost writes (if any), reconciliation output and the decision owner.

## Evidence

- Migration artifact hashes and operator approvals
- Pre/post counts and strict reconciliation JSON
- Sampled clinical-content validation
- Backup identifier and restore-drill report
- Start/end timestamps, incidents and rollback decision
