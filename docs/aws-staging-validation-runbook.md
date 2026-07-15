# AWS staging validation runbook

Run these drills only against the synthetic staging environment. Record timestamps, operators, AWS resource IDs, observed recovery times, CloudWatch alarms, and evidence links for every run.

## Preconditions

- AWS account, region, BAA/data-residency decision, and named incident owner approved.
- Terraform plan reviewed and applied.
- Runtime secret populated; migrations completed by a one-off ECS task.
- `CONFIRM_SYNTHETIC_DATA=true`, `ALLOW_SYNTHETIC_SEED=true`, and a unique 16+ character `SYNTHETIC_PASSWORD` are supplied only to the one-off seed task.
- No real patient data exists in the staging account.

## Dataset gates

Pilot:

```bash
pnpm seed:synthetic:pilot
```

Scale:

```bash
pnpm seed:synthetic:scale
```

Confirm one organization, expected clinic count, exactly 200 synthetic patient profiles per clinic, matching memberships, active enrollments, and zero tenant mismatches with `pnpm ops:reconcile:strict`.

## Authorization isolation

1. Authenticate as Clinic 1's synthetic administrator and select a Clinic 1 patient.
2. Capture identifiers for a Clinic 2 profile, document, workflow run and enrollment using a Clinic 2 session.
3. Attempt read and mutation requests for each Clinic 2 identifier using only the Clinic 1 session.
4. Repeat with organization, clinic and profile IDs independently substituted.
5. Pass criterion: every request is `403` or indistinguishable `404`, no response body contains foreign PHI, and an auditable policy denial is emitted.

The local tenant mismatch tests must pass before this drill. Do not automate storage of session cookies in the repository.

## Load test

Start with health/readiness, then use a short-lived synthetic session cookie for representative authenticated read endpoints:

```bash
node scripts/load-test.mjs --url=https://staging.example.com --path=/health --requests=1000 --concurrency=25 --p95-ms=500
LOAD_TEST_COOKIE='short-lived-cookie' node scripts/load-test.mjs --url=https://staging.example.com --path=/api/v1/... --requests=5000 --concurrency=50 --p95-ms=500
```

Pass criterion: under 1% failures, p95 read latency below 500 ms, no tenant leakage, no exhausted database connections, and stable ECS/RDS memory and CPU. Use representative oRPC requests captured from synthetic browser traffic rather than testing only `/health`.

## Malware upload

1. Confirm a valid PDF is accepted into quarantine and remains unavailable until scan status is `CLEAN`.
2. Upload an EICAR test file through the approved scanner test path. Never use live malware.
3. Simulate scanner timeout and `5xx` responses.
4. Pass criterion: unsafe, failed and timed-out scans fail closed; no signed download URL is issued; failures alert and remain auditable.

## Backup and restore

1. Record an RDS automated snapshot identifier and S3 object/version counts.
2. Restore the snapshot to an isolated DB instance in private subnets with no application traffic.
3. Run migrations in validation mode and `pnpm ops:reconcile:strict` against the restored endpoint.
4. Compare organization, clinic, profile, membership, enrollment, document and audit counts/checksums.
5. Verify representative S3 object versions can be decrypted by the isolated restore role.
6. Destroy the isolated restore only after evidence is approved.

Pass criterion: approved RPO/RTO are demonstrated, reconciliation has zero unexplained mismatches, and restored data is never attached to production traffic.

## RDS failover

1. Announce the staging drill and start continuous `/ready` plus representative workflow reads.
2. Reboot the Multi-AZ DB instance with failover through the AWS console or approved CLI change procedure.
3. Measure API unavailability, connection recovery, lost/duplicated requests and worker recovery.
4. Confirm readiness returns `503` while dependencies are unavailable and returns `200` after recovery.

Pass criterion: no committed workflow transition is lost or duplicated, clients receive controlled errors, workers resume without manual data repair, and measured recovery meets the approved RTO.

## Expansion gate

Do not expand from one clinic/200 patients to five clinics/1,000 patients until authorization, malware, restore and failover drills pass for the pilot. Repeat load and cross-clinic isolation tests after expansion and archive results under the security evidence process.
