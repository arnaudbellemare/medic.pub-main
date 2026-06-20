# Dependency Audit Evidence

## Current Status

Both production and full dependency audits are clean as of 2026-06-13 after dependency upgrades and workspace overrides.

## Commands

```bash
pnpm audit --prod
pnpm audit
```

Verified result:

```text
No known vulnerabilities found
```

## Key Upgrades Covered

- Next.js
- Better Auth
- ORPC packages
- Hono packages
- AWS SDK packages
- Transitive XML parser exposure through AWS SDK dependency paths
- Dev/test tooling that was still reported by full audit
- Transitive `shell-quote` exposure through Drizzle/Gel dependency paths
- Transitive `esbuild` exposure through Drizzle tooling dependency paths

## Notes

`pnpm.overrides` is used for selected transitive packages where upstream packages had not yet fully refreshed their dependency ranges. Overrides should be reviewed periodically and removed when upstream dependency trees resolve cleanly without them.
