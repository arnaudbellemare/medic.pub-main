#!/bin/sh
set -eu

echo "== Medic.pub staging preflight =="

echo "== Checking package manager =="
pnpm --version >/dev/null

echo "== Server typecheck =="
pnpm --filter server typecheck

echo "== Web typecheck =="
pnpm --filter web check-types

echo "== Database package build =="
pnpm --filter @repo/database build

echo "== Shared UI typecheck =="
pnpm --filter @repo/ui check-types

echo "== Email package typecheck =="
pnpm --filter @repo/email typecheck

echo "== Server tests =="
pnpm --filter server test

echo "== Dependency audit =="
pnpm audit --prod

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

