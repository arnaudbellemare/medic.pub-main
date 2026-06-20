# Deployment Hardening Checklist

## Environment Variables

Required production review:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET` or equivalent auth secret configuration
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `RESEND_API_KEY`
- `DO_ENDPOINT`
- `DO_BUCKET`
- `DO_SPACES_KEY`
- `DO_SPACES_SECRET`
- `DO_BUCKET_PUBLIC_ACCESS=false`
- `SIGNED_URL_EXPIRES_SECONDS<=900`
- `MALWARE_SCAN_URL`
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX_REQUESTS`
- `AUTH_RATE_LIMIT_WINDOW_MS`
- `AUTH_RATE_LIMIT_MAX_REQUESTS`

## Controls

- Rate limiting is enabled for `/api/v1/*` and `/auth/*`.
- CORS allowlist must match production domains only.
- Request logging must not include request bodies or PHI payloads.
- Object storage must be private; files should be accessed through short-lived signed URLs.
- Database migrations must run as a controlled deployment step.
- Monitoring must alert on failed auth spikes, 5xx spikes, malware scan failures, and audit insert failures.

## Pre-Production Gate

Run:

```bash
pnpm audit
pnpm audit --prod
pnpm --filter server test
pnpm --filter server build
pnpm --filter @repo/database build
```
