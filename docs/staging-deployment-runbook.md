# Medic.pub Staging Deployment Runbook

This runbook prepares Medic.pub for development testing on a real domain with fake/demo data.

## Goal

Deploy a staging environment where clinic and patient users can log in, test the main workflows, and decide whether the product is presentable before real production onboarding.

Use staging for:

- Clinic admin, doctor, nurse, technician, and patient portal testing.
- Document upload, preview, and signed URL testing.
- Clinical Inbox, AI suggestion review, and patient AI transparency testing.
- Device import review, stock/pharmacy, wearable sharing, and audit visibility testing.

Do not use real patient data in staging.

## Required Services

- Web app host for `https://staging.medic.pub`
- API host for `https://api-staging.medic.pub`
- Postgres database dedicated to staging
- Redis REST/shared Redis for production-mode rate limits
- Private S3-compatible object storage, preferably Fil One
- Email provider account or sandbox sender
- HTTPS/TLS certificates
- Optional AI provider key after baseline flows are stable

## Environment Setup

Use [.env.staging.example](/Users/cno/Downloads/medic.pub-main/.env.staging.example) as the source of truth for staging secrets.

Minimum production-mode staging requirements:

- `NODE_ENV=production`
- `NEXT_PUBLIC_APP_URL=https://staging.medic.pub`
- `NEXT_PUBLIC_SERVER_URL=https://api-staging.medic.pub`
- `BETTER_AUTH_URL=https://api-staging.medic.pub`
- `CORS_ORIGINS=https://staging.medic.pub,https://api-staging.medic.pub`
- `DATABASE_URL`
- `RATE_LIMIT_STORE=redis`
- `REDIS_REST_URL`
- `REDIS_REST_TOKEN`
- private object storage variables
- `OBJECT_STORAGE_PUBLIC_ACCESS=false`
- `SIGNED_URL_EXPIRES_SECONDS=300`

Start with:

```env
AI_FEATURES_ENABLED=false
```

Enable AI only after login, profile selection, uploads, file preview, patient portal, and storage are stable.

## Preflight Before Push

Run:

```bash
pnpm verify:staging
```

This checks:

- server typecheck
- web typecheck
- database build
- shared UI typecheck
- email typecheck
- server tests
- production dependency audit
- obvious committed secret patterns
- required modular/workflow/agent/operations migration artifacts

With an approved staging database available, also run:

```bash
RUN_DATABASE_READINESS=1 pnpm verify:staging
```

This adds strict, read-only tenant/scope reconciliation. Archive the JSON output; do not use this flag against production until the migration window is approved.

## Deployment Units

The staging deployment should separate:

- Web: [deploy/Dockerfile.web](/Users/cno/Downloads/medic.pub-main/deploy/Dockerfile.web)
- API server: [deploy/Dockerfile.server](/Users/cno/Downloads/medic.pub-main/deploy/Dockerfile.server)
- Worker: [deploy/Dockerfile.worker](/Users/cno/Downloads/medic.pub-main/deploy/Dockerfile.worker)
- Scheduler: same worker image, separate process

Reference compose file:

[deploy/docker-compose.production.yml](/Users/cno/Downloads/medic.pub-main/deploy/docker-compose.production.yml)

For first development testing, deploy web and API first. Add worker/scheduler after baseline testing or when background OCR/device/wearable/AI jobs are wired to a real queue.

## DNS

Recommended staging DNS:

- `staging.medic.pub` -> web app
- `api-staging.medic.pub` -> API server

Then set:

```env
NEXT_PUBLIC_APP_URL=https://staging.medic.pub
NEXT_PUBLIC_SERVER_URL=https://api-staging.medic.pub
BETTER_AUTH_URL=https://api-staging.medic.pub
CORS_ORIGINS=https://staging.medic.pub,https://api-staging.medic.pub
```

## Health Checks

API:

- `GET https://api-staging.medic.pub/health`
- `GET https://api-staging.medic.pub/ready`

Expected:

```json
{ "ok": true }
```

## Database

Run migrations against the staging database:

```bash
pnpm db:migrate
```

Then seed demo users:

```bash
pnpm seed:demo
```

Demo accounts should include at least:

- clinic admin
- doctor
- nurse or technician
- patient
- family/helper user

## Staging Acceptance Script

1. Open `https://staging.medic.pub`.
2. Login as clinic admin.
3. Confirm dashboard loads.
4. Select or create a demo patient profile.
5. Upload a PDF document.
6. Open Documents and verify preview/signing URL works.
7. Open Clinical Inbox.
8. Confirm document/import/session/stock items appear.
9. If AI is enabled, run AI document summary and AI prioritize.
10. Accept/reject the AI suggestion.
11. Open patient timeline/evidence view.
12. Login as patient.
13. Open Patient Portal.
14. Confirm clinic-only tools are hidden.
15. Open `/portal/ai-activity`.
16. Confirm AI usage is visible to the patient.
17. Test wearable sharing.
18. Confirm patient cannot access clinic/admin/stock/device routes.
19. Login as doctor/nurse/technician and verify role-specific access.
20. Check API logs for errors, upload failures, auth failures, and CORS/cookie issues.

## Presentation Readiness

Before showing Medic.pub externally, verify these pages:

- `/login`
- `/dashboard`
- `/clinical-inbox`
- `/documents`
- `/medical-data`
- `/medical-data/timeline`
- `/medical-data/device-imports`
- `/stock-pharmacy`
- `/portal`
- `/portal/ai-activity`
- `/portal/security`

Best demo story:

Clinic login -> patient profile -> upload/import -> Clinical Inbox -> AI suggestion -> human approval -> patient portal transparency.
