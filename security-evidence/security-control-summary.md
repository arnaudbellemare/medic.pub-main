# Security Control Summary

## Implemented Controls

- Profile-scoped authorization on patient-owned records.
- File retrieval requires active profile document ownership.
- Profile update/delete rejects mismatched supplied profile IDs.
- Global user routes are admin-gated.
- Global diagnosis mutation/import routes are admin-gated.
- Invitation acceptance is email-bound, duplicate-safe, and atomically claimed in a transaction.
- Medical device import updates verify active profile ownership of linked devices/documents.
- Upload validation includes extension allowlist, MIME allowlist, size limit, signature checks, and optional malware scan hook.
- Production and full dependency audits currently return no known vulnerabilities.

## Technical Evidence

- Authorization regression tests: `apps/server/src/security-regression.test.ts`
- Upload validation tests: `apps/server/src/lib/file-security.test.ts`
- Database constraints/index migration: `packages/database/drizzle/0004_security_constraints_indexes.sql`
- Upload security module: `apps/server/src/lib/file-security.ts`
- Device import review queue: `apps/server/src/router/device.ts`
- Next architecture security model: [`docs/fhir-evidence-rebac-roadmap.md`](../docs/fhir-evidence-rebac-roadmap.md)
