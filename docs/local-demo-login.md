# Local Demo Login

Use this only for local development.

## Credentials

```text
Email: demo@medic.pub
Password: Password123!
```

## Required Setup

Create a local `.env` with at least:

```env
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/medicpub
BETTER_AUTH_SECRET=local-demo-secret-change-me
BETTER_AUTH_URL=http://localhost:5000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SERVER_URL=http://localhost:5000
SERVER_PORT=5000
LOG_LEVEL=debug
STRIPE_SECRET_KEY=sk_test_local_placeholder
STRIPE_WEBHOOK_SECRET=replace-with-local-stripe-webhook-secret
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
DO_ENDPOINT=http://localhost:9000
DO_SPACES_SECRET=local-placeholder
DO_SPACES_KEY=local-placeholder
DO_BUCKET=local
DO_CDN_ENDPOINT=http://localhost:9000
```

Then run:

```bash
pnpm db:migrate
pnpm seed:demo
pnpm --filter server dev
pnpm --filter web dev
```

The seed is idempotent. Re-running it refreshes the demo password, marks the account email as verified, creates an owner profile, and adds demo clinical, device import, and stock/pharmacy records.

## Safety

The seed script refuses to run when `NODE_ENV=production`.
