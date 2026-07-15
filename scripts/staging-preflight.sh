#!/bin/sh
set -eu

echo "== Medic.pub staging preflight =="

echo "== Checking package manager =="
pnpm --version >/dev/null

echo "== Database package build =="
pnpm --filter @repo/database build

echo "== Server typecheck =="
pnpm --filter server typecheck

echo "== Web typecheck =="
pnpm --filter web check-types

echo "== Modular platform migration sources =="
for migration in \
  packages/database/drizzle/0018_modular_platform_foundation.sql \
  packages/database/drizzle/0019_versioned_workflow_runtime.sql \
  packages/database/drizzle/0020_agent_context_webhooks.sql \
  packages/database/drizzle/0021_operational_readiness.sql \
  packages/database/drizzle/0022_mandatory_tenant_assignments.sql \
  packages/database/drizzle/0023_user_clinic_context.sql \
  packages/database/drizzle/0024_immutable_signed_forms.sql \
  packages/database/drizzle/0025_hospital_hierarchy_modules.sql \
  packages/database/drizzle/0026_scoped_workflow_events.sql; do
  test -s "$migration" || { echo "Missing migration source: $migration" >&2; exit 1; }
done

echo "== Shared UI typecheck =="
pnpm --filter @repo/ui check-types

echo "== Email package typecheck =="
pnpm --filter @repo/email typecheck

echo "== Server tests =="
pnpm --filter server test

if [ "${RUN_DATABASE_READINESS:-0}" = "1" ]; then
  echo "== Database reconciliation (strict, read-only) =="
  pnpm --filter server ops:reconcile:strict
else
  echo "== Database reconciliation skipped (set RUN_DATABASE_READINESS=1 with DATABASE_URL to enable) =="
fi

echo "== Dependency audit =="
node scripts/dependency-audit.mjs

echo "== Secret pattern scan =="
if command -v rg >/dev/null 2>&1; then
  if rg -n --hidden \
    -g '!node_modules/**' \
    -g '!**/node_modules/**' \
    -g '!.git/**' \
    -g '!**/dist/**' \
    -g '!pnpm-lock.yaml' \
    -e 'sk-or-v1-[A-Za-z0-9_-]+' \
    -e 'sk_live_[A-Za-z0-9_]+' \
    -e 'whsec_[A-Za-z0-9_]+' \
    -e 'AKIA[0-9A-Z]{16}' \
    -e '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----' \
    .; then
    echo "Potential secret material found. Review the matches above before pushing." >&2
    exit 1
  fi
else
  echo "ripgrep not found; skipping secret scan."
fi

echo "== Staging preflight passed =="
