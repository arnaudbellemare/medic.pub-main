# Security And Compliance Evidence

This folder collects partner/investor-ready evidence for the current healthcare-readiness work. It is not a legal compliance attestation; it is a technical evidence pack showing controls implemented, controls planned, and verification commands.

## Current Evidence

- [Security control summary](./security-control-summary.md)
- [Dependency audit evidence](./dependency-audit.md)
- [Patient data access controls](./patient-data-access-controls.md)
- [Medical device interoperability evidence](./medical-device-interoperability.md)
- [Compliance readiness checklist](./compliance-readiness-checklist.md)
- [Access control policy](./access-control-policy.md)
- [Data retention policy draft](./data-retention-policy.md)
- [Incident response plan draft](./incident-response-plan.md)
- [Backup and restore plan draft](./backup-restore-plan.md)
- [Deployment hardening checklist](./deployment-hardening.md)
- [Vendor risk review draft](./vendor-risk-review.md)
- [Encryption policy draft](./encryption-policy.md)
- [Database RLS roadmap](./database-rls-roadmap.md)
- [Product production roadmap](../docs/product-production-roadmap.md)

## Verification Commands

Run from the repository root:

```bash
pnpm audit
pnpm audit --prod
pnpm --filter server test
pnpm --filter server typecheck
pnpm --filter server lint
pnpm --filter @repo/database build
```
