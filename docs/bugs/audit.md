# Defensive Security, Production Readiness, and Quality Audit

Last updated: 2026-06-14

Current state: Audit complete for the current auditable inventory. All 506 auditable files are marked `done` in the scan log below. Confirmed findings AUD-001 through AUD-049 are documented with fixes and "How I found this" notes. Final verification passed for dependency audits, database/server/web/shared package typechecks, server tests, and the landing production build. A production-readiness extension pass also reviewed speed, infrastructure, database quality, correctness, maintainability, and architecture alignment concerns against the same source/config/schema boundaries. The latest AI validation, context-package, persistence, reviewed suggestion workflows, Clinical Inbox document-summary/prioritization workflow files, AI transparency UI, worker scaffolding, observability, integration adapter harness, split deployment manifests, staging env/runbook, preflight script, and domain-origin readiness files were added to the living inventory and verified with focused server/web checks.

## Project Understanding

Project root: `/Users/cno/Downloads/medic.pub-main`.

This is a pnpm/Turborepo TypeScript monorepo for Medic.pub, a healthcare/patient-record product. The stack appears to be:

- `apps/web`: Next.js/React application for clinic and patient portal workflows, using localized App Router routes, TanStack Query, @orpc client calls, and shared UI components.
- `apps/server`: Hono HTTP API exposing @orpc routers, Better Auth session handling, Drizzle/PostgreSQL access, S3-compatible object storage, Redis-ready rate limiting, audit/history tracking, file upload validation, medical-device imports, wearable metrics, and clinical workflow APIs.
- `apps/landing`: Next.js marketing/landing site with localized content.
- `packages/database`: Drizzle schema, migrations, database client, and reset script.
- `packages/ui`: shared React UI primitives and Extend-style document/file-system components.
- `packages/email`: React Email templates for account and invitation flows.
- `security-evidence` and `docs`: compliance, deployment, product, and security evidence documents.

Build/package tooling detected: `pnpm-workspace.yaml`, root `package.json`, `turbo.json`, Next.js configs, TypeScript configs, Drizzle config, Vitest config, Dockerfile, and Procfile.

## Entry Points and Untrusted Input Map

Highest-risk input boundaries to audit first:

- HTTP/API requests: `apps/server/src/main.ts`, `apps/server/src/app.ts`, `apps/server/src/lib/create-app.ts`, and every `apps/server/src/router/*.ts` procedure.
- Auth/session and authorization: `apps/server/src/lib/auth.ts`, `context.ts`, `auth-middleware.ts`, `profile-middleware.ts`, `admin-middleware.ts`, web auth pages/hooks, invitation acceptance, profile selection.
- Patient data access: document, diagnosis, appointment, doctor, member, history, search, review-item, device, wearable, stock, and profile routers.
- Files/object storage: `apps/server/src/router/file.ts`, `file-security.ts`, `s3.ts`, `object-storage-config.ts`, web upload hooks and document UI.
- Device/wearable imports: `apps/server/src/router/device.ts`, `device-protocols.ts`, wearable router/hooks, review queues, document linkage.
- Database/schema integrity: `packages/database/schema/**`, `packages/database/drizzle/**`, migration journal, tenant/member/invitation uniqueness and audit append-only constraints.
- Frontend-controlled inputs: Next route params, forms, mutation hooks, demo/local auth fallback, global search, upload controls, file preview components.
- Deployment/config: env validation, Docker/Procfile, CORS, rate limits, logging, object-storage policy, dependency manifests.

## Exclusions

Excluded from line-by-line source inventory and why:

- `node_modules/`, package-local `node_modules/`, `.pnpm-store/`: vendored third-party dependencies; dependency risk belongs to dependency audit rather than source review.
- `dist/`, `.next/`, `.turbo/`, `build/`, `coverage/`: generated build/cache/test artifacts; TypeScript/source files are the auditable truth.
- Static binary media such as `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.ico`, `.heic`, `.pdf`: not executable source; references and upload handling will be audited in code.
- `pnpm-lock.yaml`: excluded from line-by-line source review; dependency vulnerability status is tracked in the dependency audit evidence.
- Drizzle generated snapshot JSON `packages/database/drizzle/meta/*_snapshot.json`: excluded from line-by-line source review; migration SQL and journal are audited.

## Audit Plan

1. Server auth/session/profile/admin middleware, CORS, rate limits, env validation, request context.
2. Patient-data routers and file/storage paths: authorization, tenant/profile scoping, mutation integrity, upload safety, signed URL access.
3. Database schema and migrations: constraints, indexes, append-only audit, tenant uniqueness, migration journal correctness.
4. Web auth/profile/document/member/patient portal flows: route protection, hidden actions matching backend, unsafe client assumptions, demo fallback risks.
5. Shared UI file preview/upload components: unsafe rendering, URL handling, accessibility and data leakage.
6. Email, landing, docs, deployment/config/tooling: secrets, external links, policy consistency, production readiness.
7. Run typechecks/tests and fix high-confidence issues as they are confirmed.

## Completion Summary

- Coverage: 506 / 506 auditable files marked `done`; zero `pending` or `in progress` inventory entries remain.
- Findings documented: 49 total, AUD-001 through AUD-049.
- Severity totals: 1 Critical, 14 High, 21 Medium, 13 Low.
- Dependency status: `pnpm audit --prod` and `pnpm audit` both returned `No known vulnerabilities found` after dependency override/lockfile cleanup.
- Build/type status: `@repo/ui`, `@repo/email`, `server`, and `web` typechecks passed; `landing` production build passed without warnings after final Next.js config/layout cleanup.

## Production-Readiness Category Summary

- Speed/performance: bounded high-growth diagnosis and user list endpoints; documented remaining need for first-class UI pagination on admin/reference screens.
- Infrastructure: production now fails fast without Redis-backed shared rate limiting; root workspace scripts now delegate to package-owned scripts; landing build warning fixes remain in place.
- Database quality: diagnosis bulk import is atomic and capped; earlier database findings cover append-only audit, uniqueness, membership, invitation, document ownership, and stock concurrency protections.
- Security: dependency audits are clean; previous access-control, file-ownership, invitation, email escaping, PDF worker, CSV export, and rate-limit hardening findings remain documented.
- Correctness/code quality: server security regression tests now run from a clean checkout; brittle assertions and test env setup were repaired.
- Alignment: current fixes move the codebase closer to the intended clinic-scale product shape: bounded operational worklists, explicit production infrastructure contracts, auditable imports, and package-local ownership of tooling.

Highest-value next fixes after this audit: add UI-level pagination controls for admin/users/diagnosis, add CI to run server tests and typechecks on every change, introduce worker queues for OCR/device/wearable processing, and add observability for rate-limit, upload, audit insert, and import failures.

## Scan Log and Coverage Checklist

Status legend: `pending`, `in progress`, `done`, `skipped`.

Total auditable files in current inventory: 506.

Inventory reconciliation note, 2026-06-15: a fresh raw source inventory found 524 paths after excluding vendored dependencies, build output, lockfile, and generated Drizzle snapshots. Eighteen of those paths are static binary assets that remain intentionally excluded from line-by-line source audit under the exclusion policy above: landing images, favicons/OpenGraph images, logo assets, demo PDFs, and the server logo. The remaining 506 paths are auditable source/config/docs/deployment files and are represented in this checklist.

### 2026-06-15 staging deployment readiness additions (4)

- [x] done: `.env.staging.example`
- [x] done: `apps/server/src/lib/http-origins.ts`
- [x] done: `docs/staging-deployment-runbook.md`
- [x] done: `scripts/staging-preflight.sh`

### 2026-06-15 AI/infrastructure additions (13)

- [x] done: `apps/server/src/lib/integration-adapters.test.ts`
- [x] done: `apps/server/src/lib/integration-adapters.ts`
- [x] done: `apps/server/src/lib/observability.ts`
- [x] done: `apps/server/src/workers/index.ts`
- [x] done: `apps/server/src/workers/job-contracts.ts`
- [x] done: `apps/web/app/[locale]/(profile)/portal/ai-activity/page.tsx`
- [x] done: `apps/web/features/review-item/use-ai-activity.ts`
- [x] done: `apps/web/features/review-item/use-prioritize-inbox.ts`
- [x] done: `apps/web/features/workflows/patient-ai-activity-page.tsx`
- [x] done: `deploy/Dockerfile.server`
- [x] done: `deploy/Dockerfile.web`
- [x] done: `deploy/Dockerfile.worker`
- [x] done: `deploy/docker-compose.production.yml`

### Root deployment/config/docs (40)

- [x] done: `.env-example`
- [x] done: `.env.test`
- [x] done: `.gitignore`
- [x] done: `.npmrc`
- [x] done: `.prettierrc.json`
- [x] done: `.vscode/settings.json`
- [x] done: `Dockerfile`
- [x] done: `Procfile`
- [x] done: `README.md`
- [x] done: `docs/ai-integration-plan.md`
- [x] done: `docs/ai-research-and-open-source-review.md`
- [x] done: `docs/beachhead-specialty-selection.md`
- [x] done: `docs/bugs/audit.md`
- [x] done: `docs/clinic-demo-script.md`
- [x] done: `docs/clinic-interview-plan.md`
- [x] done: `docs/clinical-interoperability-validation.md`
- [x] done: `docs/data-hosting-architecture.md`
- [x] done: `docs/device-sample-manifest-template.md`
- [x] done: `docs/fhir-evidence-rebac-roadmap.md`
- [x] done: `docs/local-demo-login.md`
- [x] done: `docs/medical-device-interoperability-plan.md`
- [x] done: `docs/product-production-roadmap.md`
- [x] done: `docs/scaling-readiness-plan.md`
- [x] done: `package.json`
- [x] done: `pnpm-workspace.yaml`
- [x] done: `security-evidence/README.md`
- [x] done: `security-evidence/access-control-policy.md`
- [x] done: `security-evidence/backup-restore-plan.md`
- [x] done: `security-evidence/compliance-readiness-checklist.md`
- [x] done: `security-evidence/data-retention-policy.md`
- [x] done: `security-evidence/database-rls-roadmap.md`
- [x] done: `security-evidence/dependency-audit.md`
- [x] done: `security-evidence/deployment-hardening.md`
- [x] done: `security-evidence/encryption-policy.md`
- [x] done: `security-evidence/incident-response-plan.md`
- [x] done: `security-evidence/medical-device-interoperability.md`
- [x] done: `security-evidence/patient-data-access-controls.md`
- [x] done: `security-evidence/security-control-summary.md`
- [x] done: `security-evidence/vendor-risk-review.md`
- [x] done: `turbo.json`

### Server API, auth, storage, workers (71)

- [x] done: `apps/server/.gitignore`
- [x] done: `apps/server/eslint.config.js`
- [x] done: `apps/server/package.json`
- [x] done: `apps/server/src/app.ts`
- [x] done: `apps/server/src/env.ts`
- [x] done: `apps/server/src/index.ts`
- [x] done: `apps/server/src/lib/ai/context-package.test.ts`
- [x] done: `apps/server/src/lib/ai/context-package.ts`
- [x] done: `apps/server/src/lib/ai/gateway.test.ts`
- [x] done: `apps/server/src/lib/ai/gateway.ts`
- [x] done: `apps/server/src/lib/ai/index.ts`
- [x] done: `apps/server/src/lib/ai/inference-contracts.test.ts`
- [x] done: `apps/server/src/lib/ai/inference-contracts.ts`
- [x] done: `apps/server/src/lib/ai/orchestrator.test.ts`
- [x] done: `apps/server/src/lib/ai/orchestrator.ts`
- [x] done: `apps/server/src/lib/ai/output-schemas.test.ts`
- [x] done: `apps/server/src/lib/ai/output-schemas.ts`
- [x] done: `apps/server/src/lib/ai/tasks.test.ts`
- [x] done: `apps/server/src/lib/ai/tasks.ts`
- [x] done: `apps/server/src/lib/access-policy/evaluate.test.ts`
- [x] done: `apps/server/src/lib/access-policy/evaluate.ts`
- [x] done: `apps/server/src/lib/access-policy/index.ts`
- [x] done: `apps/server/src/lib/access-policy/types.ts`
- [x] done: `apps/server/src/lib/auth.ts`
- [x] done: `apps/server/src/lib/clinical-operations.ts`
- [x] done: `apps/server/src/lib/constants.ts`
- [x] done: `apps/server/src/lib/context.ts`
- [x] done: `apps/server/src/lib/create-app.ts`
- [x] done: `apps/server/src/lib/device-protocols.ts`
- [x] done: `apps/server/src/lib/file-security.test.ts`
- [x] done: `apps/server/src/lib/file-security.ts`
- [x] done: `apps/server/src/lib/fhir/index.ts`
- [x] done: `apps/server/src/lib/fhir/mappers.test.ts`
- [x] done: `apps/server/src/lib/fhir/mappers.ts`
- [x] done: `apps/server/src/lib/fhir/types.ts`
- [x] done: `apps/server/src/lib/history-tracker.ts`
- [x] done: `apps/server/src/lib/object-storage-config.ts`
- [x] done: `apps/server/src/lib/orpc.ts`
- [x] done: `apps/server/src/lib/pagination.ts`
- [x] done: `apps/server/src/lib/resend.ts`
- [x] done: `apps/server/src/lib/s3.ts`
- [x] done: `apps/server/src/lib/types.ts`
- [x] done: `apps/server/src/lib/utils.ts`
- [x] done: `apps/server/src/main.ts`
- [x] done: `apps/server/src/middlewares/admin-middleware.ts`
- [x] done: `apps/server/src/middlewares/auth-middleware.ts`
- [x] done: `apps/server/src/middlewares/logger-middleware.ts`
- [x] done: `apps/server/src/middlewares/profile-middleware.ts`
- [x] done: `apps/server/src/middlewares/rate-limit-middleware.ts`
- [x] done: `apps/server/src/router/appointment.ts`
- [x] done: `apps/server/src/router/clinical-session.ts`
- [x] done: `apps/server/src/router/device.ts`
- [x] done: `apps/server/src/router/diagnosis.ts`
- [x] done: `apps/server/src/router/doctor.ts`
- [x] done: `apps/server/src/router/document.ts`
- [x] done: `apps/server/src/router/file.ts`
- [x] done: `apps/server/src/router/history.ts`
- [x] done: `apps/server/src/router/index.ts`
- [x] done: `apps/server/src/router/invitation.ts`
- [x] done: `apps/server/src/router/member.ts`
- [x] done: `apps/server/src/router/profile-diagnosis.ts`
- [x] done: `apps/server/src/router/profile.ts`
- [x] done: `apps/server/src/router/review-item.ts`
- [x] done: `apps/server/src/router/search.ts`
- [x] done: `apps/server/src/router/stock.ts`
- [x] done: `apps/server/src/router/user.ts`
- [x] done: `apps/server/src/router/wearable.ts`
- [x] done: `apps/server/src/scripts/seed-demo.ts`
- [x] done: `apps/server/src/security-regression.test.ts`
- [x] done: `apps/server/tsconfig.json`
- [x] done: `apps/server/vitest.config.ts`

### Web app routes, hooks, patient/clinic UI (230)

- [x] done: `apps/web/.gitignore`
- [x] done: `apps/web/README.md`
- [x] done: `apps/web/app/[locale]/(auth)/forgot-password/page.tsx`
- [x] done: `apps/web/app/[locale]/(auth)/invitation/page.tsx`
- [x] done: `apps/web/app/[locale]/(auth)/layout.tsx`
- [x] done: `apps/web/app/[locale]/(auth)/login/page.tsx`
- [x] done: `apps/web/app/[locale]/(auth)/register/page.tsx`
- [x] done: `apps/web/app/[locale]/(auth)/reset-password/page.tsx`
- [x] done: `apps/web/app/[locale]/(auth)/verify-email/page.tsx`
- [x] done: `apps/web/app/[locale]/(private)/layout.tsx`
- [x] done: `apps/web/app/[locale]/(private)/onboarding/page.tsx`
- [x] done: `apps/web/app/[locale]/(private)/profiles/[profileId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(private)/profiles/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/admin/diagnosis/[diagnosisId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/admin/diagnosis/create/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/admin/diagnosis/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/admin/layout.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/admin/users/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/billing-odoo/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/clinical-inbox/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/dashboard/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/documents/[documentId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/documents/create/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/documents/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/history/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/layout.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/appointments/[appointmentId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/appointments/create/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/appointments/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/consultations/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/device-imports/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/diagnosis/[diagnosisId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/diagnosis/create/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/diagnosis/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/doctors/[doctorId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/doctors/create/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/doctors/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/layout.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/specialty-forms/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/timeline/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/medical-data/wearables/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/members/[memberId]/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/members/create/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/members/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/portal/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/portal/security/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/portal/wearables/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/settings/page.tsx`
- [x] done: `apps/web/app/[locale]/(profile)/stock-pharmacy/page.tsx`
- [x] done: `apps/web/app/[locale]/layout.tsx`
- [x] done: `apps/web/app/[locale]/not-found.tsx`
- [x] done: `apps/web/app/[locale]/page.tsx`
- [x] done: `apps/web/app/globals.css`
- [x] done: `apps/web/components/change-locale.tsx`
- [x] done: `apps/web/components/clinical-file-workbench.tsx`
- [x] done: `apps/web/components/delete-confirmation-dialog.tsx`
- [x] done: `apps/web/components/global-search.tsx`
- [x] done: `apps/web/components/medic-design-system.tsx`
- [x] done: `apps/web/components/medical-data-layout.tsx`
- [x] done: `apps/web/components/providers.tsx`
- [x] done: `apps/web/components/sidebar.tsx`
- [x] done: `apps/web/components/tabs.tsx`
- [x] done: `apps/web/components/upload-file-input.tsx`
- [x] done: `apps/web/eslint.config.js`
- [x] done: `apps/web/features/appointment/appointment-form.tsx`
- [x] done: `apps/web/features/appointment/appointment-list-page.tsx`
- [x] done: `apps/web/features/appointment/create-appointment-page.tsx`
- [x] done: `apps/web/features/appointment/update-appointment-page.tsx`
- [x] done: `apps/web/features/appointment/use-appointment-by-id.ts`
- [x] done: `apps/web/features/appointment/use-appointment-status-options.ts`
- [x] done: `apps/web/features/appointment/use-appointment-type-options.ts`
- [x] done: `apps/web/features/appointment/use-appointments.ts`
- [x] done: `apps/web/features/appointment/use-create-appointment.ts`
- [x] done: `apps/web/features/appointment/use-delete-appointment.ts`
- [x] done: `apps/web/features/appointment/use-update-appointment.ts`
- [x] done: `apps/web/features/auth/auth-layout.tsx`
- [x] done: `apps/web/features/auth/forgot-password-page.tsx`
- [x] done: `apps/web/features/auth/login-page.tsx`
- [x] done: `apps/web/features/auth/login-with-google-button.tsx`
- [x] done: `apps/web/features/auth/register-page.tsx`
- [x] done: `apps/web/features/auth/reset-password-page.tsx`
- [x] done: `apps/web/features/auth/use-current-user.ts`
- [x] done: `apps/web/features/auth/use-forgot-password.ts`
- [x] done: `apps/web/features/auth/use-log-out.ts`
- [x] done: `apps/web/features/auth/use-login-with-google.ts`
- [x] done: `apps/web/features/auth/use-login-with-password.ts`
- [x] done: `apps/web/features/auth/use-register.ts`
- [x] done: `apps/web/features/auth/use-reset-password.ts`
- [x] done: `apps/web/features/auth/verify-email-page.tsx`
- [x] done: `apps/web/features/clinical-session/use-clinical-sessions.ts`
- [x] done: `apps/web/features/clinical-session/use-create-clinical-session.ts`
- [x] done: `apps/web/features/clinical-session/use-update-clinical-session.ts`
- [x] done: `apps/web/features/dashboard/checklist-card.tsx`
- [x] done: `apps/web/features/dashboard/dashboard-page.tsx`
- [x] done: `apps/web/features/dashboard/data-section.tsx`
- [x] done: `apps/web/features/dashboard/list-card.tsx`
- [x] done: `apps/web/features/dashboard/medical-data-dashboard-page.tsx`
- [x] done: `apps/web/features/dashboard/number-card.tsx`
- [x] done: `apps/web/features/device/use-device-imports.ts`
- [x] done: `apps/web/features/device/use-device-review-queue.ts`
- [x] done: `apps/web/features/device/use-devices.ts`
- [x] done: `apps/web/features/device/use-mark-device-import-reviewed.ts`
- [x] done: `apps/web/features/diagnosis/create-diagnosis-page.tsx`
- [x] done: `apps/web/features/diagnosis/diagnosis-form.tsx`
- [x] done: `apps/web/features/diagnosis/diagnosis-list-page.tsx`
- [x] done: `apps/web/features/diagnosis/update-diagnosis-page.tsx`
- [x] done: `apps/web/features/diagnosis/upload-diagnosis-csv.tsx`
- [x] done: `apps/web/features/diagnosis/use-create-diagnosis.ts`
- [x] done: `apps/web/features/diagnosis/use-delete-diagnosis.ts`
- [x] done: `apps/web/features/diagnosis/use-diagnonsis.ts`
- [x] done: `apps/web/features/diagnosis/use-diagnosis-by-id.ts`
- [x] done: `apps/web/features/diagnosis/use-search-diagnoses.ts`
- [x] done: `apps/web/features/diagnosis/use-update-diagnosis.ts`
- [x] done: `apps/web/features/doctor/create-doctor-page.tsx`
- [x] done: `apps/web/features/doctor/doctor-form.tsx`
- [x] done: `apps/web/features/doctor/doctor-list-page.tsx`
- [x] done: `apps/web/features/doctor/update-doctor-page.tsx`
- [x] done: `apps/web/features/doctor/use-create-doctor.ts`
- [x] done: `apps/web/features/doctor/use-delete-doctor.ts`
- [x] done: `apps/web/features/doctor/use-doctor-by-id.ts`
- [x] done: `apps/web/features/doctor/use-doctor-speciality-options.ts`
- [x] done: `apps/web/features/doctor/use-doctors.ts`
- [x] done: `apps/web/features/doctor/use-update-doctor.ts`
- [x] done: `apps/web/features/document/create-document-page.tsx`
- [x] done: `apps/web/features/document/document-form.tsx`
- [x] done: `apps/web/features/document/document-list-page.tsx`
- [x] done: `apps/web/features/document/update-document-page.tsx`
- [x] done: `apps/web/features/document/use-create-document.ts`
- [x] done: `apps/web/features/document/use-delete-document.ts`
- [x] done: `apps/web/features/document/use-document-by-id.ts`
- [x] done: `apps/web/features/document/use-document-type-options.ts`
- [x] done: `apps/web/features/document/use-documents.ts`
- [x] done: `apps/web/features/document/use-update-document.ts`
- [x] done: `apps/web/features/history/history-list-page.tsx`
- [x] done: `apps/web/features/history/use-histories.ts`
- [x] done: `apps/web/features/history/use-history-action-options.ts`
- [x] done: `apps/web/features/history/use-history-ressource-type-options.ts`
- [x] done: `apps/web/features/member/clinic-role-access.ts`
- [x] done: `apps/web/features/member/create-invitation-page.tsx`
- [x] done: `apps/web/features/member/invitation-form.tsx`
- [x] done: `apps/web/features/member/invitation-page.tsx`
- [x] done: `apps/web/features/member/member-list-page.tsx`
- [x] done: `apps/web/features/member/update-member-form.tsx`
- [x] done: `apps/web/features/member/update-member-page.tsx`
- [x] done: `apps/web/features/member/use-accept-invitation.ts`
- [x] done: `apps/web/features/member/use-access-level-options.ts`
- [x] done: `apps/web/features/member/use-clinic-role-options.ts`
- [x] done: `apps/web/features/member/use-create-invitation.ts`
- [x] done: `apps/web/features/member/use-current-member.ts`
- [x] done: `apps/web/features/member/use-delete-member.ts`
- [x] done: `apps/web/features/member/use-invitation-by-token.ts`
- [x] done: `apps/web/features/member/use-member-by-id.ts`
- [x] done: `apps/web/features/member/use-members.ts`
- [x] done: `apps/web/features/member/use-relation-type-options.ts`
- [x] done: `apps/web/features/member/use-update-member.ts`
- [x] done: `apps/web/features/profile-diagnosis/create-profile-diagnosis-page.tsx`
- [x] done: `apps/web/features/profile-diagnosis/profile-diagnosis-form.tsx`
- [x] done: `apps/web/features/profile-diagnosis/profile-diagnosis-list-page.tsx`
- [x] done: `apps/web/features/profile-diagnosis/update-profile-diagnosis-page.tsx`
- [x] done: `apps/web/features/profile-diagnosis/use-create-profile-diagnosis.ts`
- [x] done: `apps/web/features/profile-diagnosis/use-delete-profile-diagnosis.ts`
- [x] done: `apps/web/features/profile-diagnosis/use-diagnosis-severity-options.ts`
- [x] done: `apps/web/features/profile-diagnosis/use-diagnosis-status-options.ts`
- [x] done: `apps/web/features/profile-diagnosis/use-profile-diagnoses.ts`
- [x] done: `apps/web/features/profile-diagnosis/use-profile-diagnosis-by-id.ts`
- [x] done: `apps/web/features/profile-diagnosis/use-update-profile-diagnosis.ts`
- [x] done: `apps/web/features/profile/onboarding-page.tsx`
- [x] done: `apps/web/features/profile/profile-avatar.tsx`
- [x] done: `apps/web/features/profile/profile-form.tsx`
- [x] done: `apps/web/features/profile/profile-layout.tsx`
- [x] done: `apps/web/features/profile/profile-navigation.tsx`
- [x] done: `apps/web/features/profile/profiles-page.tsx`
- [x] done: `apps/web/features/profile/update-current-profile-page.tsx`
- [x] done: `apps/web/features/profile/update-profile-page.tsx`
- [x] done: `apps/web/features/profile/use-create-profile.ts`
- [x] done: `apps/web/features/profile/use-current-profile.ts`
- [x] done: `apps/web/features/profile/use-delete-profile.ts`
- [x] done: `apps/web/features/profile/use-profile-by-id.ts`
- [x] done: `apps/web/features/profile/use-profiles.ts`
- [x] done: `apps/web/features/profile/use-select-profile.ts`
- [x] done: `apps/web/features/profile/use-update-profile.ts`
- [x] done: `apps/web/features/review-item/use-review-ai-suggestion.ts`
- [x] done: `apps/web/features/review-item/use-review-items.ts`
- [x] done: `apps/web/features/review-item/use-summarize-document.ts`
- [x] done: `apps/web/features/stock/use-create-stock-item.ts`
- [x] done: `apps/web/features/stock/use-create-stock-movement.ts`
- [x] done: `apps/web/features/stock/use-stock-items.ts`
- [x] done: `apps/web/features/stock/use-stock-movements.ts`
- [x] done: `apps/web/features/user/use-get-users-by-current-profile.ts`
- [x] done: `apps/web/features/user/use-users.ts`
- [x] done: `apps/web/features/user/user-avatar.tsx`
- [x] done: `apps/web/features/user/user-list-page.tsx`
- [x] done: `apps/web/features/wearable/use-update-wearable-sharing.ts`
- [x] done: `apps/web/features/wearable/use-wearable-connections.ts`
- [x] done: `apps/web/features/wearable/use-wearable-metrics.ts`
- [x] done: `apps/web/features/workflows/billing-odoo-plan-page.tsx`
- [x] done: `apps/web/features/workflows/clinical-inbox-page.tsx`
- [x] done: `apps/web/features/workflows/consultation-workflow-page.tsx`
- [x] done: `apps/web/features/workflows/device-import-review-page.tsx`
- [x] done: `apps/web/features/workflows/patient-portal-page.tsx`
- [x] done: `apps/web/features/workflows/patient-timeline-page.tsx`
- [x] done: `apps/web/features/workflows/role-based-dashboard.tsx`
- [x] done: `apps/web/features/workflows/security-privacy-page.tsx`
- [x] done: `apps/web/features/workflows/specialty-forms-page.tsx`
- [x] done: `apps/web/features/workflows/stock-pharmacy-page.tsx`
- [x] done: `apps/web/features/workflows/wearables-page.tsx`
- [x] done: `apps/web/hooks/use-create-file.ts`
- [x] done: `apps/web/hooks/use-file-by-key.ts`
- [x] done: `apps/web/hooks/use-global-search.ts`
- [x] done: `apps/web/lib/auth-client.ts`
- [x] done: `apps/web/lib/demo-auth.ts`
- [x] done: `apps/web/lib/orpc.ts`
- [x] done: `apps/web/locales/client.ts`
- [x] done: `apps/web/locales/en.ts`
- [x] done: `apps/web/locales/fr.ts`
- [x] done: `apps/web/locales/server.ts`
- [x] done: `apps/web/middleware.ts`
- [x] done: `apps/web/next-env.d.ts`
- [x] done: `apps/web/next.config.js`
- [x] done: `apps/web/package.json`
- [x] done: `apps/web/postcss.config.mjs`
- [x] done: `apps/web/public/file-text.svg`
- [x] done: `apps/web/public/globe.svg`
- [x] done: `apps/web/public/next.svg`
- [x] done: `apps/web/public/turborepo-dark.svg`
- [x] done: `apps/web/public/turborepo-light.svg`
- [x] done: `apps/web/public/vercel.svg`
- [x] done: `apps/web/public/window.svg`
- [x] done: `apps/web/tsconfig.json`

### Landing app (30)

- [x] done: `apps/landing/.gitignore`
- [x] done: `apps/landing/README.md`
- [x] done: `apps/landing/eslint.config.mjs`
- [x] done: `apps/landing/next-env.d.ts`
- [x] done: `apps/landing/next.config.ts`
- [x] done: `apps/landing/package.json`
- [x] done: `apps/landing/postcss.config.mjs`
- [x] done: `apps/landing/src/app/[locale]/layout.tsx`
- [x] done: `apps/landing/src/app/[locale]/page.tsx`
- [x] done: `apps/landing/src/app/globals.css`
- [x] done: `apps/landing/src/app/layout.tsx`
- [x] done: `apps/landing/src/components/change-locale.tsx`
- [x] done: `apps/landing/src/components/checklist.tsx`
- [x] done: `apps/landing/src/components/container.tsx`
- [x] done: `apps/landing/src/components/cta.tsx`
- [x] done: `apps/landing/src/components/faq.tsx`
- [x] done: `apps/landing/src/components/features.tsx`
- [x] done: `apps/landing/src/components/footer.tsx`
- [x] done: `apps/landing/src/components/header.tsx`
- [x] done: `apps/landing/src/components/hero.tsx`
- [x] done: `apps/landing/src/components/landing-tail.tsx`
- [x] done: `apps/landing/src/components/product.tsx`
- [x] done: `apps/landing/src/components/sponsors.tsx`
- [x] done: `apps/landing/src/data/links.ts`
- [x] done: `apps/landing/src/locales/client.ts`
- [x] done: `apps/landing/src/locales/en.ts`
- [x] done: `apps/landing/src/locales/fr.ts`
- [x] done: `apps/landing/src/locales/server.ts`
- [x] done: `apps/landing/src/middleware.ts`
- [x] done: `apps/landing/tsconfig.json`

### Database package (39)

- [x] done: `packages/database/db.ts`
- [x] done: `packages/database/drizzle.config.ts`
- [x] done: `packages/database/drizzle/0000_lucky_the_santerians.sql`
- [x] done: `packages/database/drizzle/0001_fine_reaper.sql`
- [x] done: `packages/database/drizzle/0002_outgoing_crusher_hogan.sql`
- [x] done: `packages/database/drizzle/0003_medical_device_interop.sql`
- [x] done: `packages/database/drizzle/0004_security_constraints_indexes.sql`
- [x] done: `packages/database/drizzle/0005_append_only_history.sql`
- [x] done: `packages/database/drizzle/0006_invitation_expiry_safe_permission_defaults.sql`
- [x] done: `packages/database/drizzle/0007_clinic_roles.sql`
- [x] done: `packages/database/drizzle/0008_clinical_sessions_stock.sql`
- [x] done: `packages/database/drizzle/0009_device_import_duplicate_status.sql`
- [x] done: `packages/database/drizzle/0010_clinical_operations_spine.sql`
- [x] done: `packages/database/drizzle/0011_document_source.sql`
- [x] done: `packages/database/drizzle/0012_wearables.sql`
- [x] done: `packages/database/drizzle/0013_tenant_layer.sql`
- [x] done: `packages/database/drizzle/0014_document_profile_required.sql`
- [x] done: `packages/database/drizzle/0015_wearable_soft_delete_uniqueness.sql`
- [x] done: `packages/database/drizzle/0016_ai_ready_evidence_graph.sql`
- [x] done: `packages/database/drizzle/meta/_journal.json`
- [x] done: `packages/database/index.ts`
- [x] done: `packages/database/operators.ts`
- [x] done: `packages/database/package.json`
- [x] done: `packages/database/schema/appointment.ts`
- [x] done: `packages/database/schema/auth.ts`
- [x] done: `packages/database/schema/clinical-operations.ts`
- [x] done: `packages/database/schema/clinical-session.ts`
- [x] done: `packages/database/schema/device.ts`
- [x] done: `packages/database/schema/diagnosis.ts`
- [x] done: `packages/database/schema/doctor.ts`
- [x] done: `packages/database/schema/document.ts`
- [x] done: `packages/database/schema/history.ts`
- [x] done: `packages/database/schema/index.ts`
- [x] done: `packages/database/schema/member.ts`
- [x] done: `packages/database/schema/profile-diagnosis.ts`
- [x] done: `packages/database/schema/profile.ts`
- [x] done: `packages/database/schema/stock.ts`
- [x] done: `packages/database/schema/tenant.ts`
- [x] done: `packages/database/schema/wearable.ts`
- [x] done: `packages/database/scripts/reset.ts`
- [x] done: `packages/database/tsconfig.json`
- [x] done: `packages/database/utils/timestamps.ts`

### Shared UI package (53)

- [x] done: `packages/ui/components.json`
- [x] done: `packages/ui/eslint.config.mjs`
- [x] done: `packages/ui/package.json`
- [x] done: `packages/ui/src/components/avatar.tsx`
- [x] done: `packages/ui/src/components/badge.tsx`
- [x] done: `packages/ui/src/components/blocks/e-signature.tsx`
- [x] done: `packages/ui/src/components/blocks/file-system-block.tsx`
- [x] done: `packages/ui/src/components/blocks/layout-blocks-block.tsx`
- [x] done: `packages/ui/src/components/button.tsx`
- [x] done: `packages/ui/src/components/card.tsx`
- [x] done: `packages/ui/src/components/carousel.tsx`
- [x] done: `packages/ui/src/components/checkbox.tsx`
- [x] done: `packages/ui/src/components/command.tsx`
- [x] done: `packages/ui/src/components/container.tsx`
- [x] done: `packages/ui/src/components/data-table.tsx`
- [x] done: `packages/ui/src/components/dialog.tsx`
- [x] done: `packages/ui/src/components/document-viewer-sidebar.tsx`
- [x] done: `packages/ui/src/components/docx-viewer.tsx`
- [x] done: `packages/ui/src/components/dropdown-menu.tsx`
- [x] done: `packages/ui/src/components/file-system.tsx`
- [x] done: `packages/ui/src/components/file-thumbnail.tsx`
- [x] done: `packages/ui/src/components/file-upload.tsx`
- [x] done: `packages/ui/src/components/form.tsx`
- [x] done: `packages/ui/src/components/input.tsx`
- [x] done: `packages/ui/src/components/label.tsx`
- [x] done: `packages/ui/src/components/layout-blocks.tsx`
- [x] done: `packages/ui/src/components/loading-spinner.tsx`
- [x] done: `packages/ui/src/components/logo.tsx`
- [x] done: `packages/ui/src/components/pdf-block-resizable-shell.tsx`
- [x] done: `packages/ui/src/components/pdf-viewer.tsx`
- [x] done: `packages/ui/src/components/popover.tsx`
- [x] done: `packages/ui/src/components/resizable.tsx`
- [x] done: `packages/ui/src/components/scroll-area.tsx`
- [x] done: `packages/ui/src/components/select.tsx`
- [x] done: `packages/ui/src/components/separator.tsx`
- [x] done: `packages/ui/src/components/skeleton.tsx`
- [x] done: `packages/ui/src/components/spinner.tsx`
- [x] done: `packages/ui/src/components/switch.tsx`
- [x] done: `packages/ui/src/components/table.tsx`
- [x] done: `packages/ui/src/components/tabs.tsx`
- [x] done: `packages/ui/src/components/textarea.tsx`
- [x] done: `packages/ui/src/components/toast.tsx`
- [x] done: `packages/ui/src/components/toaster.tsx`
- [x] done: `packages/ui/src/components/tooltip.tsx`
- [x] done: `packages/ui/src/components/typography.tsx`
- [x] done: `packages/ui/src/components/xlsx-viewer.tsx`
- [x] done: `packages/ui/src/hooks/use-debounce.ts`
- [x] done: `packages/ui/src/hooks/use-is-mobile.ts`
- [x] done: `packages/ui/src/hooks/use-toast.ts`
- [x] done: `packages/ui/src/icons/google.tsx`
- [x] done: `packages/ui/src/index.ts`
- [x] done: `packages/ui/src/lib/utils.ts`
- [x] done: `packages/ui/tsconfig.json`

### Email package (14)

- [x] done: `packages/email/components/button.ts`
- [x] done: `packages/email/components/card.ts`
- [x] done: `packages/email/components/divider.ts`
- [x] done: `packages/email/components/image.ts`
- [x] done: `packages/email/components/providers.ts`
- [x] done: `packages/email/components/sanitize.ts`
- [x] done: `packages/email/components/typography.ts`
- [x] done: `packages/email/emails/email-verification.ts`
- [x] done: `packages/email/emails/invitation.ts`
- [x] done: `packages/email/emails/reset-password.ts`
- [x] done: `packages/email/emails/welcome.ts`
- [x] done: `packages/email/index.ts`
- [x] done: `packages/email/package.json`
- [x] done: `packages/email/tsconfig.json`

### Tooling packages (9)

- [x] done: `packages/eslint-config/README.md`
- [x] done: `packages/eslint-config/base.js`
- [x] done: `packages/eslint-config/next.js`
- [x] done: `packages/eslint-config/package.json`
- [x] done: `packages/eslint-config/react-internal.js`
- [x] done: `packages/typescript-config/base.json`
- [x] done: `packages/typescript-config/nextjs.json`
- [x] done: `packages/typescript-config/package.json`
- [x] done: `packages/typescript-config/react-library.json`

## Verification Log

- 2026-06-12: Step 0 inventory generated with `rg --files` exclusions.
- 2026-06-12: `pnpm --filter @repo/database build`, `pnpm --filter server typecheck`, and `pnpm --filter web check-types` passed after AUD-010 through AUD-014 fixes.
- 2026-06-12: `pnpm --filter @repo/database build` passed after AUD-015 schema-index alignment.
- 2026-06-12: `pnpm --filter @repo/database build`, `pnpm --filter server typecheck`, and `pnpm --filter web check-types` passed after AUD-016/AUD-017 fixes.
- 2026-06-12: `pnpm --filter server typecheck` passed after AUD-018 clinical-operations idempotency fix.
- 2026-06-12: `pnpm --filter server typecheck` passed after AUD-019 demo seed guard.
- 2026-06-12: `pnpm install --lockfile-only` and `pnpm install` completed after package dependency cleanup; `pnpm --filter @repo/database build` and `pnpm --filter server typecheck` passed after AUD-020 through AUD-022 fixes.
- 2026-06-12: At this intermediate point, `pnpm --filter web check-types` failed on pre-existing React/icon/ref typing errors in `components/global-search.tsx`, auth/profile forms, and `packages/ui` components after dependency reinstall; no error pointed to the AUD-023 permission-data change.
- 2026-06-12: `pnpm --filter server typecheck` passed after AUD-025 document API input hardening. At this intermediate point, `pnpm --filter web check-types` remained blocked by the same React/icon/ref typing errors already noted.
- 2026-06-13: At this intermediate point, `pnpm --filter web check-types` remained blocked by the same React/icon/ref typing cluster in `components/global-search.tsx`, auth/profile forms, `packages/ui/src/components/command.tsx`, `file-system.tsx`, and `spinner.tsx`.
- 2026-06-13: `pnpm --filter server typecheck` passed after AUD-031 API input hardening. At this intermediate point, `pnpm --filter web check-types` remained blocked by the same pre-existing React/icon/ref typing cluster and did not report new appointment/doctor/diagnosis form errors.
- 2026-06-13: `pnpm --filter @repo/ui check-types`, `pnpm --filter web check-types`, and `pnpm --filter server typecheck` all passed after AUD-033/AUD-034 fixes.
- 2026-06-13: `pnpm --filter web check-types` passed after AUD-035 global-search threshold alignment.
- 2026-06-13: `pnpm --filter @repo/ui check-types`, `pnpm --filter web check-types`, and `pnpm --filter server typecheck` all passed after AUD-036 stock write-role UI alignment.
- 2026-06-13: Initial `pnpm audit --prod` and `pnpm audit` found 2 vulnerabilities: critical `shell-quote` and high `esbuild`. After override/lockfile updates, both commands returned `No known vulnerabilities found`.
- 2026-06-13: Final verification pass: sandboxed `pnpm audit --prod` and `pnpm audit` initially failed with npm registry DNS `ENOTFOUND`; rerunning with approved network access returned `No known vulnerabilities found` for both production and full audits.
- 2026-06-13: Final type/build verification passed: `pnpm --filter @repo/ui check-types`, `pnpm --filter @repo/email typecheck`, `pnpm --filter server typecheck`, `pnpm --filter web check-types`, and `pnpm --filter landing build`.
- 2026-06-13: `apps/landing/next.config.ts` now sets `outputFileTracingRoot`, and `apps/landing/src/app/layout.tsx` provides root `metadataBase`; final landing build no longer reports the prior workspace-root or `metadataBase` warnings.
- 2026-06-13: Final confidence recheck passed: audit checklist has no unchecked entries; `pnpm audit --prod`, `pnpm audit`, `pnpm --filter @repo/database build`, `pnpm --filter @repo/ui check-types`, `pnpm --filter @repo/email typecheck`, `pnpm --filter server typecheck`, `pnpm --filter web check-types`, and `pnpm --filter landing build` all passed.
- 2026-06-13: Production-readiness extension pass added AUD-044 through AUD-048 for performance, database integrity, infrastructure, maintainability/alignment, and test-quality issues. Patched diagnosis/user pagination, atomic diagnosis bulk import, production Redis rate-limit enforcement, root workspace scripts, `.env-example` rate-limit documentation, and reproducible server test env setup.
- 2026-06-13: `pnpm --filter landing build` initially failed with `ENOSPC` while writing `.next/trace`; cleared generated Next build caches with approval, reran the build, and it passed. Final disk check showed approximately 2.6 GiB available.
- 2026-06-13: `pnpm --filter server test` initially exposed missing test env setup and a brittle string assertion; after AUD-048 fixes, the server test suite passed: 2 files, 20 tests.
- 2026-06-13: Final production-readiness verification passed after all new fixes: `pnpm audit --prod`, `pnpm audit`, `pnpm --filter @repo/database build`, `pnpm --filter @repo/ui check-types`, `pnpm --filter @repo/email typecheck`, `pnpm --filter server typecheck`, `pnpm --filter web check-types`, `pnpm --filter server test`, and `pnpm --filter landing build`.
- 2026-06-13: Completion-audit reconciliation reran the source/config inventory with hidden files included. Added 11 omitted config/type files to the checklist, raising current coverage to 462 / 462, and fixed AUD-049 package-manager drift in `.npmrc`.
- 2026-06-13: Final completion proof: hidden-file-aware inventory comparison returned `listed: 462`, `current: 462`, `missing: []`, `extra: []`. Final verification commands passed: `pnpm audit --prod`, `pnpm audit`, `pnpm --filter @repo/database build`, `pnpm --filter @repo/ui check-types`, `pnpm --filter @repo/email typecheck`, `pnpm --filter server typecheck`, `pnpm --filter web check-types`, `pnpm --filter server test`, and `pnpm --filter landing build`.
- 2026-06-14: Added and reviewed `docs/fhir-evidence-rebac-roadmap.md` as a new architecture artifact; coverage is now 463 / 463 auditable files.
- 2026-06-14: Implemented first FHIR/ReBAC roadmap slice: FHIR mapping helpers/tests and access-policy evaluator/tests. Added the 8 new server source/test files to the checklist; coverage is now 471 / 471 auditable files. Verification passed: `pnpm --filter server test`, `pnpm --filter server typecheck`, `pnpm --filter web check-types`, and `pnpm --filter @repo/database build`.
- 2026-06-14: Implemented AI-ready infrastructure slice: evidence graph tables, review item transition history, hash-chain audit integrity table, AI inference run/evidence/suggestion tables, inference context contracts, and hash helpers. Added 4 new auditable files to the checklist; coverage is now 475 / 475. Verification passed: `pnpm --filter @repo/database build`, `pnpm --filter server typecheck`, and `pnpm --filter server test` with 5 files / 31 tests.
- 2026-06-14: Implemented AI provider integration foundation: provider env config, OpenRouter/OpenAI-compatible/Ollama/Perplexity/Anthropic gateway, orchestration helper, clinical task prompt builders, mocked provider/orchestration tests, and `docs/ai-integration-plan.md`. Added 7 new auditable files to the checklist; coverage is now 482 / 482. Verification passed: `pnpm --filter server typecheck` and `pnpm --filter server test` with 8 files / 41 tests.
- 2026-06-14: Added AI research and open-source review covering FHIR-native summarization, FHIRPath-style retrieval, evidence-constrained RAG, MCP/FHIR tooling, DICOM/DICOMweb, wearable integration, and recommended OSS references. Added 1 new auditable file to the checklist; coverage is now 483 / 483.
- 2026-06-14: Implemented strict AI output validation schemas, ClinicalContextPackage builder, AI persistence helper for inference runs/evidence/suggestions, and the first Clinical Inbox document-summary workflow. AI_OUTPUT evidence nodes are intentionally deferred until a future explicit human approval action. Added 5 new auditable files to the checklist; coverage is now 488 / 488. Verification passed: `pnpm --filter server typecheck`, `pnpm --filter web check-types`, and `pnpm --filter server test` with 10 files / 46 tests.
- 2026-06-14: Expanded AI workflows with live reviewed suggestion endpoints for inbox prioritization, duplicate document detection, patient-match suggestions, stock reorder suggestions, pre-consultation briefs, patient reminder drafts, wearable trend summaries, and analytics/export planning. Added human accept/reject review for AI suggestions; accepted suggestions create AI_OUTPUT evidence nodes and GENERATED_BY_AI evidence edges. Added 1 new auditable hook file; coverage is now 489 / 489. Verification passed: `pnpm --filter server typecheck`, `pnpm --filter web check-types`, and `pnpm --filter server test` with 10 files / 46 tests.

## Findings

### AUD-001: Drizzle migration journal does not include latest migrations

- Severity: High
- Confidence: High
- File path and line numbers:
  - `packages/database/drizzle/meta/_journal.json:61-68`
  - `packages/database/drizzle/0009_device_import_duplicate_status.sql:1`
  - `packages/database/drizzle/0010_clinical_operations_spine.sql:1`
- What the problem is:
  The migration directory contains `0009_device_import_duplicate_status.sql` and `0010_clinical_operations_spine.sql`, but `_journal.json` only lists migrations through `0008_clinical_sessions_stock`. Drizzle migration runners use the journal metadata to know which migrations exist. If the journal is stale, production may not apply the duplicate-status enum update or the new clinical operations tables, while the TypeScript code assumes those database objects exist.
- Concrete fix:
  Add journal entries for `0009_device_import_duplicate_status` and `0010_clinical_operations_spine`, then run a migration dry run or staging migration.
- How I found this:
  I compared the actual SQL files in `packages/database/drizzle/*.sql` against `packages/database/drizzle/meta/_journal.json`. The file listing showed `0009` and `0010`; the journal ended at `idx: 8` / `0008`. I ruled out generated `dist` as the source of truth because `drizzle.config.ts` points migrations to `./drizzle`.

### AUD-002: Review item update route accepts system-controlled fields

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/review-item.ts:98-111`
  - `packages/database/schema/clinical-operations.ts:216-220`
- What the problem is:
  The `reviewItem.update` route used `updateReviewItemSchema`, which is generated from the full insert schema. After removing only `profileId`, the route still allowed callers with write access to modify fields that should be system-controlled, including source identity, kind, resolved metadata, deleted timestamp, and audit/evidence linkage metadata. That can corrupt the clinical inbox/evidence trail even if profile scoping is correct.
- Concrete fix:
  Replace the generated broad schema with a narrow API input schema that only allows editable queue fields such as `title`, `summary`, open workflow `status`, `priority`, `assignedRole`, `dueAt`, and `metadata`. Resolved fields should only be set by the dedicated `resolve` procedure, which stamps `resolvedBy` from the current session.
- How I found this:
  I read the router code and traced the input schema import back to `createInsertSchema(reviewItem).partial()`. The `update` handler spread `...updates` directly into `db.update(reviewItem).set(...)`, so any accepted field became writable. I confirmed profile ownership was enforced in the `where` clause, so the issue is not cross-profile access; it is integrity of system-controlled review/evidence fields.

### AUD-003: Evidence graph stores decision/audit links without foreign keys

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `packages/database/schema/clinical-operations.ts:141-160`
  - `packages/database/drizzle/0010_clinical_operations_spine.sql:50-67`
- What the problem is:
  `timeline_event.clinicalDecisionId` and `timeline_event.auditEventId` were plain UUID columns. The product concept depends on a timeline event linking to the source file, clinician/device, audit trail, and resulting decision. Without foreign keys, rows can point to non-existent clinical decisions or audit records, creating broken evidence trails.
- Concrete fix:
  Add foreign-key references from timeline events to `clinical_decision.id` and `history.id` with `ON DELETE SET NULL`, keeping historical timeline rows while preventing invalid pointers.
- How I found this:
  I reviewed the new clinical operations schema and migration line-by-line after the migration journal issue. Source artifacts had a foreign key, but decision and audit links did not. I checked the event emitter and confirmed it inserts `clinicalDecisionId`, so this is an actual persisted relationship, not a placeholder field.

### AUD-004: Member update can modify identity fields and remove the last admin

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/member.ts:51-80`
  - `apps/server/src/router/member.ts:83-101`
  - `packages/database/schema/member.ts:196-200`
- What the problem is:
  `member.update` used the generated database update schema and spread accepted fields directly into the update. That allows mutation of fields that should not be user-editable after membership creation, especially `userId`, `invitationId`, and soft-delete/system timestamps. The delete/update paths also did not protect against demoting or deleting the last `ADMIN` member for a profile, which can lock a clinic out of member/admin management.
- Concrete fix:
  Use a narrow member update input schema containing only role/access/relation fields. Before changing an admin to a non-admin role or deleting an admin, count remaining admins in the active profile and block the operation if it would remove the last admin.
- How I found this:
  I traced `member.update` from router input to `updateMemberSchema`, then checked the schema generated from `createInsertSchema(member).partial()`. The handler strips only `profileId`, leaving `userId` and other identity/system fields writable. I then checked `destroy` and found it deletes any profile-scoped member without checking last-admin invariants.

### AUD-005: Document update/delete can audit success when no row changed

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/document.ts:41-70`
  - `apps/server/src/router/document.ts:73-91`
- What the problem is:
  `document.update` returns `updatedDocument` without checking whether the update matched a row. `document.destroy` deletes by profile-scoped ID but does not check whether a row was actually deleted. Both paths then write success audit events. This can create misleading audit history and make callers believe a patient document changed when it did not.
- Concrete fix:
  Use `.returning()` for mutations and throw `NOT_FOUND` when no row is returned before writing the audit event.
- How I found this:
  While reviewing file/document access as a patient-data path, I compared `getById`'s explicit not-found handling with `update`/`destroy`. The update query used `.returning()` but skipped the not-found check; delete did not return or inspect affected rows at all.

### AUD-006: Multiple clinical routers report successful mutations without verifying affected rows

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/appointment.ts:41-93`
  - `apps/server/src/router/doctor.ts:41-91`
  - `apps/server/src/router/profile-diagnosis.ts:41-93`
  - `apps/server/src/router/diagnosis.ts:23-48`
- What the problem is:
  Several update/delete routes perform profile-scoped or admin mutations but do not verify that a row was actually changed before returning success and/or writing audit history. This creates incorrect client state and misleading audit trails for patient-facing clinical records.
- Concrete fix:
  Use `.returning()` and throw `NOT_FOUND` when no row is returned before writing audit events or returning success.
- How I found this:
  After identifying the document mutation issue, I searched the remaining server routers for the same update/delete pattern. I confirmed `getById` routes generally had not-found checks, while corresponding mutations often did not.

### AUD-007: Profile user list endpoint lacks member-access authorization

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/user.ts:32-47`
- What the problem is:
  `user.getCurrentUsersByCurrentProfile` uses `profileMiddleware`, so the caller must be a member of the current profile, but it does not check `memberAccessLevel`. Any profile member, including roles with no member/admin permission, can retrieve the user records for everyone attached to that profile. That can expose emails, names, and account metadata beyond the intended member-management audience.
- Concrete fix:
  Require `context.member.memberAccessLevel !== 'NONE'` or `context.member.historyAccessLevel !== 'NONE'` before returning profile users, and return an empty array safely when no members exist. History access is allowed because the audit UI needs to resolve actor names for already-authorized audit rows.
- How I found this:
  While reviewing user/global routes after confirming admin gating on `getAll` and `getById`, I compared `getCurrentUsersByCurrentProfile` to the `member.getAll` route. `member.getAll` blocks `memberAccessLevel === 'NONE'`; the user route did not.

### AUD-008: Global search queries unauthorized modules before filtering results

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/search.ts:17-83`
- What the problem is:
  Global search queried documents, doctors, appointments, and profile diagnoses before checking whether the current member has access to each module. The response filters unauthorized categories to `[]`, but the server still reads patient data that the caller is not authorized to view. This increases unnecessary data exposure inside the process and wastes database work.
- Concrete fix:
  Check module permissions before each query. If the caller lacks access, skip the query entirely. Also avoid `inArray` queries when the source ID list is empty.
- How I found this:
  I read the global search handler and noticed the permission checks happen only in the returned object. I traced the code above the return and confirmed all module queries are executed unconditionally.

### AUD-009: Stock read authorization allows non-stock roles with profile access

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/stock.ts:20-24`
  - `apps/web/features/stock/use-stock-items.ts:14-18`
  - `apps/web/features/stock/use-stock-movements.ts:14-18`
- What the problem is:
  The server stock read guard used `if (!stockReadRoles.has(role) && profileAccessLevel === 'NONE')`, which only rejects users who both lack a stock-readable role and have no profile access. A patient or receptionist with profile read access but no stock role could still call stock read endpoints. The frontend hooks also enable stock queries for any current member, making accidental calls more likely.
- Concrete fix:
  Deny stock reads whenever `clinicRole` is not in the explicit stock-readable role set. The role list is already defined and should be the source of truth for stock access.
- How I found this:
  During the web hook pass, I saw stock queries are enabled for any loaded current member. I then traced the backend `stock.getItems`/`getMovements` authorization and checked the boolean condition. The `&&` made profile access an unintended bypass for stock module access.

### AUD-010: Rate limiter trusted spoofable proxy headers by default

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/middlewares/rate-limit-middleware.ts:27-31`
  - Fixed at `apps/server/src/middlewares/rate-limit-middleware.ts:27-35`
  - `apps/server/src/env.ts:26-33`
- What the problem is:
  The rate limiter used `X-Forwarded-For` or `X-Real-IP` as the client key unconditionally. If the API is reachable directly or a proxy does not sanitize these headers, a client can rotate a request header and receive a fresh rate-limit bucket, weakening both the normal API and auth rate limits.
- Concrete fix:
  Add a validated `TRUST_PROXY_HEADERS` setting defaulting to `false`. Only read forwarded IP headers when that flag is explicitly enabled for a trusted reverse-proxy deployment. Otherwise use a non-spoofable fallback bucket.

```ts
const getClientKey = (context: Context) => {
  if (env.TRUST_PROXY_HEADERS !== 'true') {
    return 'direct';
  }

  const forwarded = context.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = context.req.header('x-real-ip');
  return forwarded || realIp || 'unknown';
};
```

- How I found this:
  I read the API perimeter batch starting with `app.ts` and traced the rate-limit middleware used on `/api/v1/*` and `/auth/*`. The keying function accepted proxy headers without checking deployment trust. I ruled out an existing trusted-proxy guard by checking `env.ts` and the middleware constructor; no such setting existed before the fix.

### AUD-011: Production-critical secrets and integration URLs were read outside env validation

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/lib/auth.ts:10-96`
  - `apps/server/src/lib/resend.ts:1-3`
  - `apps/server/src/router/invitation.ts:84-91`
  - `apps/server/src/lib/file-security.ts:89-96`
  - `apps/server/src/lib/s3.ts:20-26`
  - Fixed in `apps/server/src/env.ts:26-96` and the files above.
- What the problem is:
  Several production-critical values were read directly from `process.env` instead of the validated env schema: Resend API key/from address, Stripe webhook secret, malware scan URL, signed URL expiry, and legacy storage public-access flags. That can let production start with missing email/webhook configuration or malformed scan URLs, only failing later during sensitive flows like password reset, invitation delivery, malware scanning, or Stripe webhooks.
- Concrete fix:
  Add these settings to `env.ts`, require Resend and Stripe webhook secrets in production, validate optional URLs/booleans, and update auth, invitation, file-security, S3, and storage config code to read from the validated `env` object.

```ts
if (value.NODE_ENV === 'production') {
  if (!value.RESEND_API_KEY || !value.RESEND_FROM_EMAIL) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Production email flows require RESEND_API_KEY and RESEND_FROM_EMAIL.',
      path: ['RESEND_API_KEY']
    });
  }

  if (!value.STRIPE_WEBHOOK_SECRET) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Production Stripe integration requires STRIPE_WEBHOOK_SECRET.',
      path: ['STRIPE_WEBHOOK_SECRET']
    });
  }
}
```

- How I found this:
  During the auth/storage perimeter pass, I searched server source for `process.env` after reading `env.ts`. The search showed direct reads in auth, invitation, resend, file-security, S3, and object-storage config. I compared those variables against the schema and confirmed several were absent from validation before the fix. I did not include generic object-storage values already represented in the schema as separate findings; the concrete risk was unvalidated production secrets and integration URLs.

### AUD-012: Profile create/update accepted client-supplied tenant fields

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/profile.ts:34-38` before fix used `insertProfileSchema` directly.
  - `apps/server/src/router/profile.ts:126-134` before fix used broad `updateProfileSchema` input.
  - Fixed in `apps/server/src/router/profile.ts:10-25`, `apps/server/src/router/profile.ts:45-47`, and `apps/server/src/router/profile.ts:140-157`.
- What the problem is:
  The profile API used database insert/update schemas directly. After the tenant layer was added, those schemas included `organizationId` and `clinicId`. A normal authenticated user could create a profile with arbitrary tenant ids, or a profile editor could move an existing profile between tenants if they knew ids. That undermines the clinic/organization boundary above patient profiles.
- Concrete fix:
  Add narrow API schemas that omit tenant and system fields from create/update input. Tenant assignment must be done by trusted onboarding/admin flows, not by patient/profile form payloads.

```ts
const createProfileInputSchema = insertProfileSchema.omit({
  id: true,
  organizationId: true,
  clinicId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});
```

- How I found this:
  I read `profile.ts` after the middleware and storage pass because profile selection controls all profile-scoped routers. The create handler accepted `insertProfileSchema` and the update handler accepted `updateProfileSchema`, so I traced those schemas back to `packages/database/schema/profile.ts` and confirmed they include the new tenant columns. I ruled out middleware protection as sufficient because create uses only `authMiddleware`, and update was spreading client-provided fields into `db.update(profile).set(updates)`.

### AUD-013: Member mutations could report success without a changed row

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/member.ts:104-122` before fix did not check `updatedMember` before auditing success.
  - `apps/server/src/router/member.ts:133-145` before fix deleted without `.returning()`.
  - Fixed in `apps/server/src/router/member.ts:104-126` and `apps/server/src/router/member.ts:137-151`.
- What the problem is:
  The member update route could return `undefined` and still write a successful audit event if the row was missing by the time the update ran. The delete route verified existence before deletion through `assertNotLastAdmin`, but a concurrent change between the check and delete could still produce a success response/audit without confirming the delete actually happened.
- Concrete fix:
  Check mutation results with `.returning()` and throw `NOT_FOUND` before audit logging when no row changed.

```ts
const [updatedMember] = await db
  .update(member)
  .set({ ...updates, updatedAt: new Date().toISOString() })
  .where(and(eq(member.id, id), eq(member.profileId, context.profile.id)))
  .returning();

if (!updatedMember) {
  throw new ORPCError('NOT_FOUND', { message: 'Member not found' });
}
```

- How I found this:
  I re-read `member.ts` while revalidating the older AUD-004 finding. The schema broadness had already been narrowed, but the update handler still audited before checking the returned row and delete did not inspect the mutation result. I confirmed the issue was about audit/correctness rather than cross-profile access because the mutation predicates still included `profileId = context.profile.id`.

### AUD-014: Stock quantity updates were race-prone under concurrent movements

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/stock.ts:149-181` before fix read quantity, calculated `nextQuantity`, then wrote the calculated value.
  - Fixed in `apps/server/src/router/stock.ts:162-184`.
- What the problem is:
  Stock movements used a read-calculate-write pattern inside a transaction without row locking or an atomic conditional update. Under concurrent dispense/reserve requests, two transactions can read the same `quantityOnHand`, both pass the negative-stock check, and then overwrite each other’s result. That can produce incorrect pharmacy inventory and allow practical over-dispensing.
- Concrete fix:
  Update quantity atomically in the database using `quantityOnHand = quantityOnHand + delta`, and include a conditional `quantityOnHand >= abs(delta)` predicate for negative movements. If the update returns no row, reject the movement as making stock negative.

```ts
const [updatedItem] = await tx
  .update(stockItem)
  .set({
    quantityOnHand: sql`${stockItem.quantityOnHand} + ${delta}`,
    updatedAt: new Date().toISOString()
  })
  .where(and(...updateFilters))
  .returning();

if (!updatedItem) {
  throw new ORPCError('BAD_REQUEST', { message: 'Stock movement would make quantity negative' });
}
```

- How I found this:
  I read the stock router as part of the high-risk operational data pass. The transaction first selected `foundItem`, computed `nextQuantity`, inserted a movement, then updated the stock item to that precomputed value. I considered whether the transaction alone prevented the race; with normal Postgres read-committed semantics it does not unless the row is locked or the update is conditional/atomic. The fixed code removes the stale write pattern.

### AUD-015: Drizzle schema did not model protective partial unique indexes

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `packages/database/schema/member.ts:151-157` before fix omitted the active invitation partial unique index.
  - `packages/database/schema/tenant.ts:75-79` before fix omitted the organization-member partial unique indexes.
  - `packages/database/drizzle/0004_security_constraints_indexes.sql:7`
  - `packages/database/drizzle/0013_tenant_layer.sql:53-55`
- What the problem is:
  The SQL migrations contained important partial unique indexes for active invitations and organization members, but the Drizzle schema did not model them. That creates schema/migration drift: future schema generation or refactoring can miss these protections, especially around nullable `clinicId` where a normal unique index does not protect `NULL` rows the way many people expect.
- Concrete fix:
  Add matching partial unique indexes to the Drizzle schema for active invitations and organization-member org-wide/clinic-scoped uniqueness.

```ts
uniqueIndex('organization_member_org_user_unique_idx')
  .on(table.organizationId, table.userId)
  .where(sql`"clinicId" IS NULL AND "deletedAt" IS NULL`);
```

- How I found this:
  During the database pass, I compared `packages/database/schema/tenant.ts` and `packages/database/schema/member.ts` against the existing SQL migrations. The migration had the partial indexes, but the schema only had broad normal indexes/unique indexes. I confirmed the risk by noting that nullable `clinicId` weakens a plain composite unique index for org-wide membership rows.

### AUD-016: Documents could exist without a patient profile owner

- Severity: High
- Confidence: High
- File path and line numbers:
  - `packages/database/schema/document.ts:40-53` before fix defined `profileId` as nullable.
  - `packages/database/drizzle/0000_lucky_the_santerians.sql:136-143` created `"profileId" uuid` without `NOT NULL`.
  - Fixed in `packages/database/schema/document.ts:50-53` and `packages/database/drizzle/0014_document_profile_required.sql:1-4`.
- What the problem is:
  The server’s document authorization model assumes every document row belongs to exactly one active patient profile. But the database allowed `document.profileId` to be `NULL`. An orphan document metadata row cannot be safely authorized by profile ownership, can bypass uniqueness semantics around `(profileId, path)` because `NULL` behaves specially, and can leave patient files in storage without a clear owner.
- Concrete fix:
  Make `document.profileId` non-null with `ON DELETE CASCADE`, and add a migration that deletes orphan document metadata before enforcing the constraint.

```sql
DELETE FROM "document" WHERE "profileId" IS NULL;
ALTER TABLE "document" ALTER COLUMN "profileId" SET NOT NULL;
ALTER TABLE "document" ADD CONSTRAINT "document_profileId_profile_id_fk"
  FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;
```

- How I found this:
  While auditing schema files after the router pass, I compared `document.ts` to the file and document routers. The routers always filter by `context.profile.id`, which showed the intended invariant. Then I searched the original migration and confirmed production DDL had the same nullable column. I ruled out this being an intentional global document table because document paths are unique per profile and file signing requires a profile-owned document row.

### AUD-017: Clinical-session and device APIs accepted generated database fields

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/clinical-session.ts:20-33`
  - `apps/server/src/router/device.ts:39-69`
  - Fixed in `apps/server/src/router/clinical-session.ts:20-33`, `apps/server/src/router/clinical-session.ts:174-199`, `apps/server/src/router/device.ts:39-69`, `apps/server/src/router/device.ts:256-271`, and `apps/server/src/router/device.ts:605-627`.
- What the problem is:
  Clinical-session and medical-device routes were built around generated Drizzle insert/update schemas. That pattern can accidentally expose system-controlled columns such as `profileId`, timestamps, soft-delete fields, import processing timestamps, and linked profile fields whenever the table schema grows. In a profile-scoped healthcare app, these fields must be assigned by trusted server code, not by client payloads.
- Concrete fix:
  Use narrow route input schemas that omit tenant/profile ownership and system-managed columns, then keep all writes scoped to `context.profile.id`. Linked records such as doctors, appointments, documents, devices, and matched profiles must be verified against the active profile before writing.

```ts
const updateMedicalDeviceImportInputSchema = updateMedicalDeviceImportSchema.omit({
  profileId: true,
  processedAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});
```

- How I found this:
  I re-read the clinical-session and device routers after the profile schema finding because these routes handle high-risk patient timeline, DICOM/HL7, and device import data. The route handlers spread accepted `updates` directly into database writes, so any field accepted by the generated schema became writable. I confirmed the current code now omits ownership/system fields, validates linked profile-owned records, scopes mutations by `context.profile.id`, and passes server/web typechecks after the change.

### AUD-018: Retried clinical operations events could duplicate timeline evidence

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/lib/clinical-operations.ts:79-101` before fix inserted a domain event with `onConflictDoNothing()` but did not stop when the idempotency insert was skipped.
  - Fixed in `apps/server/src/lib/clinical-operations.ts:81-97`.
- What the problem is:
  `emitClinicalOperationsEvent` used `domainEvent.idempotencyKey` to deduplicate the main event, but then continued to create review items, source artifacts, clinical decisions, and timeline events even if the domain event already existed. A retry of the same consultation/device/stock event could therefore create duplicate timeline evidence or artifacts even though the event itself was deduplicated.
- Concrete fix:
  Return the inserted event id from the `domainEvent` insert. If `onConflictDoNothing()` returns no row, exit the transaction before creating dependent rows.

```ts
const [insertedEvent] = await tx
  .insert(domainEvent)
  .values({ profileId, type, aggregateType, aggregateId, idempotencyKey, payload })
  .onConflictDoNothing()
  .returning({ id: domainEvent.id });

if (!insertedEvent) {
  return;
}
```

- How I found this:
  While auditing the clinical operations spine, I traced the transaction order from domain event insert through review item and timeline creation. The presence of a unique `domain_event_idempotency_key_idx` showed retry protection was intended. However, `onConflictDoNothing()` was not checked, and source artifact/timeline inserts had no matching idempotency constraint. I confirmed the fix by making the insert return a row only on first insert and rerunning `pnpm --filter server typecheck`.

### AUD-019: Demo seed could create known admin credentials in non-local databases

- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/scripts/seed-demo.ts:26-34` before fix only rejected `NODE_ENV=production`.
  - Fixed in `apps/server/src/scripts/seed-demo.ts:26-55`.
- What the problem is:
  The demo seeding script creates or resets `demo@medic.pub` with the known password `Password123!` and admin-level access. Before the fix, it only blocked `NODE_ENV=production`. A staging, demo, or shared database running with `NODE_ENV=development` or unset could accidentally receive a known admin credential.
- Concrete fix:
  Keep the production guard, require `DATABASE_URL`, parse the database URL, and refuse non-local database hosts unless the operator explicitly sets `ALLOW_REMOTE_DEMO_SEED=true` for an intentional disposable environment.

```ts
const allowedHosts = new Set(['localhost', '127.0.0.1', '::1']);
const allowRemoteSeed = process.env.ALLOW_REMOTE_DEMO_SEED === 'true';

if (!allowRemoteSeed && !allowedHosts.has(parsedDatabaseUrl.hostname)) {
  throw new Error('Refusing to seed known demo credentials into a non-local database.');
}
```

- How I found this:
  I read the server scripts batch after the router pass because demo/local auth has caused earlier login confusion in this project. The script hard-codes the email/password and grants broad write permissions, so I checked the environment guard before the first write. The guard only checked `NODE_ENV`, which is not enough to distinguish local from staging. I confirmed the fix by adding database-host validation and rerunning `pnpm --filter server typecheck`.

### AUD-020: Database reset script could drop a non-local database by mistake

- Severity: Critical
- Confidence: High
- File path and line numbers:
  - `packages/database/scripts/reset.ts:4-38` before fix dropped all public tables/enums without checking the target database.
  - Fixed in `packages/database/scripts/reset.ts:4-26`.
- What the problem is:
  The `db:reset` script executes dynamic SQL that drops every table and enum in the public schema. Before the fix, it only depended on whatever `DATABASE_URL` was present. A misconfigured shell or CI job could point it at staging/production and wipe healthcare data.
- Concrete fix:
  Require `DATABASE_URL`, parse the host, allow only `localhost`, `127.0.0.1`, or `::1` by default, and require an explicit `ALLOW_REMOTE_DB_RESET=true` override for intentional disposable remote environments.

```ts
if (!allowedHosts.has(parsedDatabaseUrl.hostname)) {
  throw new Error('Refusing to reset a non-local database.');
}
```

- How I found this:
  I read the database tooling batch after finishing server source. The reset script’s SQL uses `DROP TABLE IF EXISTS ... CASCADE` for every table and `DROP TYPE IF EXISTS ... CASCADE` for every enum, so I looked for an environment/host confirmation before execution. None existed. I confirmed the fix by adding the guard and rerunning the database build.

### AUD-021: Unused external `database` dependency created dependency-confusion risk

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `packages/database/package.json:23-30` before fix included `"database": "^0.0.2"`.
  - `apps/server/package.json:17-43` before fix included `"database": "*"`.
  - Fixed in both package manifests and refreshed `pnpm-lock.yaml`.
- What the problem is:
  The workspace package is named `@repo/database`, but both the database package and server package also depended on an external package named `database`. The source code imports `@repo/database`, not `database`. Keeping an unused generic package name in healthcare backend manifests increases supply-chain confusion and can pull unnecessary third-party code into installs.
- Concrete fix:
  Remove the unused `database` dependency from both manifests and refresh the lockfile.
- How I found this:
  While auditing package manifests, the generic dependency name stood out because the local workspace package is scoped as `@repo/database`. I searched the source for imports from bare `database` and found none outside docs/audit references. I removed the dependency entries, ran `pnpm install --lockfile-only`, restored dependencies after pnpm’s failed offline prompt removed `node_modules`, and verified with `pnpm --filter @repo/database build` and `pnpm --filter server typecheck`.

### AUD-022: Wearable uniqueness ignored soft deletes

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `packages/database/schema/wearable.ts:68-104` before fix used unconditional unique indexes.
  - `packages/database/drizzle/0012_wearables.sql:49-54` created unconditional unique indexes.
  - Fixed in `packages/database/schema/wearable.ts:69-105`, `packages/database/drizzle/0015_wearable_soft_delete_uniqueness.sql:1-4`, and `packages/database/drizzle/meta/_journal.json`.
- What the problem is:
  Wearable connections and daily metrics support soft deletion through `deletedAt`, but the unique indexes did not filter out soft-deleted rows. A deleted Apple Health/Fitbit/Garmin connection could block reconnecting the same provider for the same patient profile, and soft-deleted metric rows could block reimporting corrected daily metrics.
- Concrete fix:
  Convert the wearable connection and daily metric unique indexes to partial unique indexes where `"deletedAt" IS NULL`, and add a migration that drops/recreates the indexes accordingly.

```ts
uniqueIndex('wearable_connection_profile_provider_unique_idx')
  .on(table.profileId, table.provider)
  .where(sql`"deletedAt" IS NULL`);
```

- How I found this:
  During the migration pass, I compared `0012_wearables.sql` against `schema/wearable.ts`. Both had uniqueness by profile/provider and profile/kind/date/provider, while the shared timestamp helper adds `deletedAt` to both tables. I confirmed this was a lifecycle/data-integrity issue because the product goal includes users managing wearable connections over time, including revocation/reconnection.

### AUD-023: Patient demo persona exposed clinic-style permissions

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/web/lib/demo-auth.ts:177-196` before fix gave the patient demo member `documentAccessLevel: 'WRITE'` and `memberAccessLevel: 'WRITE'`.
  - Fixed in `apps/web/lib/demo-auth.ts:177-196`.
- What the problem is:
  The local patient demo persona is meant to represent a patient portal user, separate from the clinic/professional workspace. Its demo member permissions granted document write and member write access, which can make local patient testing show or allow clinic-management actions that should not be part of the patient-only experience. Even though this is local demo data and backend authorization remains the production control, misleading demo permissions can hide product boundary bugs during testing.
- Concrete fix:
  Change the patient demo member to read-only document access, no member-management access, and profile write access for patient self-management.

```ts
export const patientDemoMember = {
  clinicRole: 'PATIENT',
  documentAccessLevel: 'READ',
  profileAccessLevel: 'WRITE',
  memberAccessLevel: 'NONE'
};
```

- How I found this:
  I started the web pass with auth/session/profile code and traced `patient@medic.pub` from `login-page.tsx` to `use-login-with-password.ts` and `demo-auth.ts`. The login route correctly sends the patient persona to `/portal`, but the member object still had clinic-style write permissions. I ruled this as demo-only rather than production authz because real permissions come from the server, but it directly affects local validation of the patient/clinic separation the product needs.

### AUD-024: Profile form reused generated insert schema with tenant/system fields

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/web/features/profile/profile-form.tsx:29-35` before fix extended `insertProfileSchema` directly.
  - Fixed in `apps/web/features/profile/profile-form.tsx:29-43`.
- What the problem is:
  The profile form used the generated database insert schema directly. After the tenant layer, that schema includes fields such as `organizationId`, `clinicId`, `id`, and timestamps. The rendered form did not expose those fields and the backend now rejects them, so this was not a direct authorization bypass, but it kept the client validation type broader than the public API and could encourage future hidden-field or form-state mistakes.
- Concrete fix:
  Omit tenant and system-managed fields from the client form schema so the frontend form shape matches the public create/update profile API.

```ts
const formSchema = insertProfileSchema.omit({
  id: true,
  organizationId: true,
  clinicId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});
```

- How I found this:
  While auditing the profile web batch, I traced `ProfileForm` submissions into `useCreateProfile` and `useUpdateProfile`, then compared the form schema to the server-side profile schema fix in AUD-012. The backend was already hardened, but the client still imported the broad generated schema. I narrowed the form schema and noted that current `web` typecheck remains blocked by unrelated React/icon typing errors documented in the verification log.

### AUD-025: Document create/update accepted generated system fields

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/document.ts:10-13` before fix omitted only `id`, `profileId`, and `source` from create input.
  - `apps/server/src/router/document.ts:43-52` before fix omitted only `source` from update input and destructured client-supplied `profileId`.
  - `apps/web/features/document/document-form.tsx:22-57` before fix used `insertDocumentSchema` directly and defaulted `profileId` from the current user.
  - Fixed in `apps/server/src/router/document.ts:10-24`, `apps/server/src/router/document.ts:55-64`, and `apps/web/features/document/document-form.tsx:22-61`.
- What the problem is:
  Document ownership and source classification are server-controlled patient-data boundaries. The server already set `profileId` from `context.profile.id` and `source` from the member role, but the generated input schemas still accepted additional system fields such as timestamps and soft-delete fields. The client form also carried `profileId` in form state. This increases the chance of future metadata corruption and keeps sensitive ownership fields in client-controlled payload shapes.
- Concrete fix:
  Define narrow document create/update schemas that omit profile ownership, source, and timestamp/soft-delete fields. Match the web form schema to the same public input shape and remove the current-user lookup used only to set `profileId`.

```ts
const updateDocumentInputSchema = updateDocumentSchema.omit({
  profileId: true,
  source: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});
```

- How I found this:
  During the document web pass, `DocumentForm` imported `insertDocumentSchema` directly and set `profileId` from `currentUser.selectedProfileId`. I traced that to the server document router and found the update route also accepted generated fields beyond the intended editable metadata. I confirmed the backend fix with `pnpm --filter server typecheck`; the web typecheck remains blocked by unrelated React/icon/ref errors already logged.

### AUD-026: Password reset and verification redirects used unsafe or malformed client URLs

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/web/features/auth/use-forgot-password.ts:3-11`
  - `apps/web/features/auth/use-register.ts:17-20`
- What the problem is:
  The password reset hook depended directly on `NEXT_PUBLIC_APP_URL` without a safe production fallback, and registration pushed the raw email into the verify-email query string. A missing app URL can produce broken reset links, and unencoded emails can break the verification URL or accidentally alter query parsing.
- Concrete fix:
  Use a deterministic production fallback for the app URL and encode the email before placing it in a URL.

```ts
const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.medic.pub';
router.push(`/verify-email?email=${encodeURIComponent(email)}`);
```

- How I found this:
  I audited the auth client hooks after the server auth pass because password reset and email verification are externally reachable flows. I traced the redirect construction in `useForgotPassword` and `useRegister`, checked whether values were validated or encoded elsewhere, and found they were used directly before the fix. I ruled this out as a backend authorization issue; the concrete risk is account-flow reliability and malformed URLs.

### AUD-027: Forgot-password page could show success after an error

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/web/features/auth/forgot-password-page.tsx:20-35`
- What the problem is:
  The forgot-password submit handler displayed an error toast when Better Auth returned an error, but then continued to display the success toast and clear the email. That gives users false confidence that a reset email was sent.
- Concrete fix:
  Return immediately after showing the error toast.

```ts
if (result.error) {
  return toast({
    title: t('common.error'),
    description: result.error.message
  });
}
```

- How I found this:
  I read the page component line-by-line and followed the submit control flow. The mutation result error branch showed a toast but lacked an early return before the success branch. I confirmed the fixed handler now returns from the error branch.

### AUD-028: Invitation acceptance navigated before confirming server success

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/web/features/member/invitation-page.tsx:12-25`
  - `apps/web/features/member/invitation-page.tsx:47-56`
  - `apps/web/features/member/use-invitation-by-token.ts:43-47`
  - `apps/web/app/[locale]/(auth)/invitation/page.tsx:1-9`
- What the problem is:
  The invitation page could call the token lookup with a missing token and the accept button navigated to `/profiles` without awaiting the acceptance mutation. A failed or missing-token invitation could therefore look accepted from the UI, leaving the membership unchanged while moving the user away from the error context.
- Concrete fix:
  Normalize the route token to a string, disable the token query when no token exists, show an invalid-token message for missing tokens, and await `acceptInvitation.mutateAsync` before navigation.

```tsx
await acceptInvitation.mutateAsync({ token });
router.push('/profiles');
```

- How I found this:
  I traced the invitation route from the localized App Router page into `InvitationPage`, then into `useInvitationByToken` and `useAcceptInvitation`. The route param could be `string[] | undefined`, the query still received an empty fallback token, and the accept click did not wait for mutation completion. I confirmed the backend already enforces single-use/expiry/email rules, so the issue was frontend correctness and user feedback.

### AUD-029: Invitation and member forms reused generated schemas with system/identity fields

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/web/features/member/invitation-form.tsx:70-81`
  - `apps/web/features/member/update-member-form.tsx:22-33`
- What the problem is:
  The invitation form schema was generated from the database insert schema and had to explicitly omit server-managed fields, including soft-delete metadata. The update-member form previously followed the same broad generated-schema pattern and could carry identity/system fields such as `userId`, `profileId`, invitation linkage, and timestamps through client form state. Backend hardening blocks those fields, but the frontend shape should match the public API so future hidden inputs or spread operations do not reintroduce metadata corruption.
- Concrete fix:
  Omit `deletedAt` and all invitation system fields from invitation create form input, and replace the update-member generated schema with a narrow schema containing only role/access/relation fields plus the member id.

```ts
const updateMemberFormSchema = z.object({
  id: z.string().uuid(),
  clinicRole: z.enum(clinicRoleEnum.enumValues),
  documentAccessLevel: z.enum(accessLevelEnum.enumValues),
  doctorAccessLevel: z.enum(accessLevelEnum.enumValues),
  diagnosisAccessLevel: z.enum(accessLevelEnum.enumValues),
  appointmentAccessLevel: z.enum(accessLevelEnum.enumValues),
  profileAccessLevel: z.enum(accessLevelEnum.enumValues),
  historyAccessLevel: z.enum(accessLevelEnum.enumValues),
  memberAccessLevel: z.enum(accessLevelEnum.enumValues),
  relationType: z.enum(relationTypeEnum.enumValues)
});
```

- How I found this:
  After the backend member/invitation audit, I checked the corresponding web forms for the same generated-schema leakage pattern seen in profile and document forms. The invitation form imported `insertInvitationSchema`, and the member update form needed a narrow public schema. I verified the current forms no longer include soft-delete or identity linkage fields in their validation shape.

### AUD-030: Admin user role filter used the wrong enum value

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/web/features/user/user-list-page.tsx:84-90`
- What the problem is:
  The admin user table role filter used `user` instead of the actual enum value `USER`. That makes the filter silently fail for standard users, which is confusing in an admin/support workflow and can hide users from operational review.
- Concrete fix:
  Use the same enum casing rendered by the table and stored in user records.

```ts
options: [
  { value: 'ADMIN', label: t('users.roles.ADMIN') },
  { value: 'USER', label: t('users.roles.USER') }
]
```

- How I found this:
  I audited the admin user list after reviewing the server admin user routes. The table rendering compared `row.original.role === 'ADMIN'` and otherwise rendered `USER`, while the filter option used a lowercase value before the fix. I ruled out translation labels as the cause because the filter value is the raw table value.

### AUD-031: Clinical appointment/doctor/diagnosis routes and forms accepted generated system fields

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/appointment.ts:9-22`
  - `apps/server/src/router/doctor.ts:9-22`
  - `apps/server/src/router/profile-diagnosis.ts:9-22`
  - `apps/server/src/router/diagnosis.ts:9-20`
  - `apps/web/features/appointment/appointment-form.tsx:20-26`
  - `apps/web/features/doctor/doctor-form.tsx:19-25`
  - `apps/web/features/profile-diagnosis/profile-diagnosis-form.tsx:27-33`
  - `apps/web/features/diagnosis/diagnosis-form.tsx:18-23`
- What the problem is:
  Appointment, doctor, profile-diagnosis, and global-diagnosis APIs were still built from generated database insert/update schemas. The profile-scoped routes stripped `profileId`, but still accepted timestamp and soft-delete metadata. The matching web forms also used generated insert schemas and carried `profileId` in appointment, doctor, and profile-diagnosis form state. Backend ownership checks prevented direct cross-profile access, but accepting database-shaped payloads keeps system metadata under browser control and makes future schema growth risky.
- Concrete fix:
  Define narrow API input schemas for create/update that omit ownership and system-managed columns, and align web form schemas to those public payload shapes.

```ts
const createAppointmentInputSchema = insertAppointmentSchema.omit({
  id: true,
  profileId: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true
});
```

- How I found this:
  I continued the web patient-data audit after documents/profile/member and searched for the same generated-schema pattern. The appointment, doctor, and profile-diagnosis forms imported `insert*Schema` and set `profileId` from the selected profile. I then traced those payloads into the server routers and confirmed the routers accepted generated update schemas. I ruled out an immediate cross-profile exploit because mutations are scoped by `context.profile.id`, but confirmed the metadata-integrity issue because accepted `deletedAt`, `createdAt`, and `updatedAt` fields were spread into database writes before the fix.

### AUD-032: Diagnosis CSV import crashed on incomplete column mappings

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/web/features/diagnosis/upload-diagnosis-csv.tsx:158-167`
- What the problem is:
  The diagnosis CSV importer called `.trim()` on `diagnosis.code` and `diagnosis.name` after mapping rows from user-selected CSV columns. If an admin forgot to map either field, or the CSV row did not contain a value, the import flow could throw at runtime instead of skipping invalid rows and letting the user correct the mapping.
- Concrete fix:
  Normalize mapped values to strings before filtering, and filter out rows missing required code/name values.

```ts
const result = mappedDiagnoses
  .map((diagnosis) => ({
    code: typeof diagnosis.code === 'string' ? diagnosis.code.trim() : '',
    name: typeof diagnosis.name === 'string' ? diagnosis.name.replaceAll('- ', '').trim() : '',
    isCategory: !diagnosis.isCategory
  }))
  .filter((diagnosis) => diagnosis.code.length > 0 && diagnosis.name.length > 0);
```

- How I found this:
  While reading the global diagnosis admin import screen, I followed `handleSubmit` from the CSV column mapping state into `mappedDiagnoses`. The intermediate object is a partial record, so required fields may be missing depending on the mapping. The original filter called `diagnosis.code.trim()` and `diagnosis.name.trim()` unconditionally. I confirmed the fixed code now handles unmapped or empty values without throwing.

### AUD-033: Dashboard checklist could render NaN percent for empty lists

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/web/features/dashboard/checklist-card.tsx:21-22`
- What the problem is:
  The checklist percentage divided the completed count by `list.length` without guarding the empty-list case. If permissions or future configuration hide all checklist items, the dashboard can render `NaN%` and a `NaN%` progress width, which looks broken in a first-run clinical dashboard.
- Concrete fix:
  Return `0` when the visible checklist is empty.

```ts
const percentage = list.length > 0 ? (completedCount / list.length) * 100 : 0;
```

- How I found this:
  During the dashboard UI/code pass, I read `ChecklistCard` and traced the derived values from the `list` prop. The component accepts an arbitrary array, and nothing in the component required at least one item. I confirmed the bug by reasoning through `0 / 0`, then patched the percentage guard and verified the app typecheck passes.

### AUD-034: Shared UI type boundaries broke standalone package and app typechecks

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `packages/ui/src/components/command.tsx:11-168`
  - `packages/ui/src/components/pdf-block-resizable-shell.tsx:266-315`
  - `packages/ui/src/components/xlsx-viewer.tsx:187-214`
  - `packages/ui/src/components/xlsx-viewer.tsx:803`
- What the problem is:
  The shared UI package had several React type-identity mismatches across `cmdk`, Radix/resizable panels, and Extend spreadsheet viewer integration points. This did not expose patient data directly, but it blocked `@repo/ui` and `web` typechecks, which weakens production readiness because real security fixes become harder to verify.
- Concrete fix:
  Add portable local prop types to the `cmdk` wrapper exports, keep third-party viewer casts at explicit integration boundaries, and preserve the supported `CommandInput` `onValueChange` API used by the web app.

```tsx
type CommandInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onValueChange" | "value"
> & {
  onValueChange?: (search: string) => void;
  value?: string;
};
```

- How I found this:
  I continued from the failing audit verification state and ran `pnpm --filter @repo/ui check-types`. The first failures pointed at ReactNode/CSSProperties mismatches in the PDF/XLSX viewers; after those were fixed, TypeScript reported non-portable inferred exports in `command.tsx`. I inspected the wrappers, confirmed the runtime behavior was just prop forwarding to third-party UI primitives, and fixed the type surface without changing viewer behavior. I then ran `pnpm --filter @repo/ui check-types`, `pnpm --filter web check-types`, and `pnpm --filter server typecheck`; all passed.

### AUD-035: Global search showed no-results state before running a search

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/web/components/global-search.tsx:69-73`
  - `apps/web/components/global-search.tsx:138-140`
  - `apps/web/hooks/use-global-search.ts:12-16`
- What the problem is:
  The global search dialog told users to enter at least two characters and rendered the no-results state for queries of length two or more, but the hook did not actually execute the search until four characters. A two- or three-character search therefore looked empty even though the app had never queried the server.
- Concrete fix:
  Align the hook threshold with the dialog threshold.

```ts
enabled: debouncedQuery.length >= 2
```

- How I found this:
  While auditing the shared navigation/search components, I compared the user-visible conditions in `GlobalSearch` with the query enable condition in `useGlobalSearch`. The mismatch was clear: the component used `query.length >= 2`, while the hook used `debouncedQuery.length >= 4`. I checked `apps/server/src/router/search.ts` and confirmed the server accepts `query: z.string().min(1).max(100)`, so lowering the client threshold to two characters matches the existing UI without violating server validation.

### AUD-036: Stock page showed write controls to read-only stock roles

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/stock.ts:18-29`
  - `apps/web/features/workflows/stock-pharmacy-page.tsx:139-140`
  - `apps/web/features/workflows/stock-pharmacy-page.tsx:244-254`
  - `apps/web/features/workflows/stock-pharmacy-page.tsx:469-477`
  - `apps/web/features/workflows/stock-pharmacy-page.tsx:686-707`
- What the problem is:
  The backend correctly allows stock reads for `ADMIN`, `DOCTOR`, `NURSE`, `FINANCE`, `STOCK_MANAGER`, and `TECHNICIAN`, but allows writes only for `ADMIN`, `STOCK_MANAGER`, and `TECHNICIAN`. The stock/pharmacy page previously blocked only `PATIENT`, so read-only stock users could see add-item and movement controls that would fail with `UNAUTHORIZED`. This is not a backend bypass, but it creates a confusing clinical operations workflow and encourages repeated unauthorized mutation attempts.
- Concrete fix:
  Derive `canWriteStock` from the same write role set used by the backend, disable the top-level record-stock action, hide movement and add-item forms for read-only roles, and show a read-only explanation instead.

```ts
const canWriteStock = currentRole
  ? ['ADMIN', 'STOCK_MANAGER', 'TECHNICIAN'].includes(currentRole)
  : false;
```

- How I found this:
  While auditing `stock-pharmacy-page.tsx`, I saw the UI only returned a blocked state for `clinicRole === 'PATIENT'` while still rendering stock movement and add-item controls for all other roles. I checked `apps/server/src/router/stock.ts` and confirmed the backend has a narrower `stockWriteRoles` set. Because the server already denies unauthorized writes, I classified this as a frontend permission/UX correctness bug rather than a data security bypass, then aligned the UI controls with the backend write roles and verified the web typecheck passed.

### AUD-037: Docker build baked the full build environment into the web image

- Severity: High
- Confidence: High
- File path and line numbers:
  - `Dockerfile:1-12`
  - `package.json:53-55`
- What the problem is:
  The Dockerfile previously ran `printenv > /app/apps/web/.env` for web builds. If CI/CD or a developer built the image with production environment variables present, secrets such as database URLs, object-storage credentials, Stripe keys, Resend keys, or auth secrets could be written into an image layer. That makes secret rotation and image distribution much riskier.
- Concrete fix:
  Remove the `printenv` write entirely, rely on runtime/deployment environment variables, use Corepack-managed pnpm instead of global npm installation, and align the runtime baseline with Node 22.

```dockerfile
FROM node:22-alpine
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate
```

- How I found this:
  During the remaining deployment/config pass, I read the Dockerfile before the docs because image build behavior can leak secrets even when application code is sound. The `printenv > .env` line was a direct red flag: it captured all environment variables, not a whitelist of public build-time values. I removed it and then updated the root `engines` field so local/CI tooling does not drift back to the older Node baseline.

### AUD-038: Dependency evidence claimed clean audits while transitive critical/high vulnerabilities remained

- Severity: High
- Confidence: High
- File path and line numbers:
  - `package.json:29-50`
  - `security-evidence/dependency-audit.md:3-32`
  - `pnpm-lock.yaml`
- What the problem is:
  The dependency evidence said full and production audits should be clean, but running `pnpm audit --prod` and `pnpm audit` found a critical `shell-quote` advisory and a high `esbuild` advisory through transitive Drizzle/Gel/tooling dependency paths. In a healthcare app, stale dependency evidence can mislead partners and hide actual production-readiness risk.
- Concrete fix:
  Add root `pnpm.overrides` for patched `shell-quote` and `esbuild`, refresh the lockfile, rerun both audits, and update the evidence file with the verified clean result.

```json
"overrides": {
  "esbuild": "^0.28.1",
  "shell-quote": "^1.8.4"
}
```

- How I found this:
  While reading `security-evidence/dependency-audit.md`, I noticed the wording was expectation-based rather than evidence-based. I ran `pnpm audit --prod` and `pnpm audit`; the sandbox first blocked network access, so I reran with approved registry access. Both audits reported the same two vulnerabilities. I checked the patched `esbuild` version with `pnpm view`, updated overrides and the lockfile with `pnpm install --lockfile-only`, reran both audits, and confirmed both now return `No known vulnerabilities found`.

### AUD-039: Landing hero opened an external app link without noopener

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `apps/landing/src/components/hero.tsx:28-33`
- What the problem is:
  The landing hero link opened `https://app.medic.pub` in a new tab without `rel="noopener noreferrer"`. Modern browsers mitigate much of the reverse-tabnabbing risk, but this is still the correct defensive default for external new-tab links and keeps the landing app consistent with safer link hygiene.
- Concrete fix:
  Add the defensive `rel` attribute to the external new-tab link.

```tsx
<a href="https://app.medic.pub" target="_blank" rel="noopener noreferrer">
```

- How I found this:
  During the landing app pass, I read every landing component and checked external link behavior. The hero CTA was the only direct `target="_blank"` path in the audited landing components that lacked the explicit `rel` protection. I patched that link and then marked the landing app files done after confirming no other landing file accepted sensitive input or exposed authenticated data.

### AUD-040: PDF previews depended on public CDN-hosted PDF.js assets by default

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `packages/ui/src/components/pdf-viewer.tsx:96-101`
  - `packages/ui/src/components/pdf-viewer.tsx:172-190`
  - `packages/ui/src/components/pdf-viewer.tsx:652-759`
  - `packages/ui/src/components/pdf-viewer.tsx:942-949`
- What the problem is:
  The shared medical document viewer hardcoded its PDF.js worker, CMaps, and standard-font assets to `unpkg.com`. The PDF bytes were still fetched from the signed file URL, so this was not a direct document upload to a third party. But in a healthcare app it creates a production privacy/compliance and reliability problem: every PDF preview depends on a public CDN, tight CSP rules become harder, and a CDN outage or asset compromise can break or influence patient-document rendering.
- Concrete fix:
  Bundle the PDF.js worker locally by default, remove the default remote asset base, and add explicit `pdfWorkerSrc` / `pdfAssetBaseUrl` props for deployments that intentionally provide their own private/static PDF assets.

```ts
function getDefaultPdfWorkerSrc() {
  return new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString()
}
```

- How I found this:
  While auditing the shared file preview components, I searched for URL/file handling patterns such as `fetch`, `window.open`, `dangerouslySetInnerHTML`, `workerSrc`, and `unpkg`. The PDF viewer was the only component that loaded executable rendering infrastructure from an external public host by default. I confirmed the app already has `pdfjs-dist` installed locally, patched the default worker to use the bundled package asset, made remote CMap/font assets opt-in, and verified `pnpm --filter @repo/ui check-types` passes.

### AUD-041: Shared DataTable export leaked rows to console and allowed CSV formula injection

- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `packages/ui/src/components/data-table.tsx:66-73`
  - `packages/ui/src/components/data-table.tsx:141-164`
- What the problem is:
  The generic table export helper previously logged `data[0]` to the browser console before generating CSV. Because this table is used across clinical/admin surfaces, the first exported row can contain patient identifiers or other PHI. The same export also wrote cell values directly into CSV, so values beginning with spreadsheet formula prefixes such as `=`, `+`, `-`, or `@` could execute as formulas when opened in Excel/LibreOffice.
- Concrete fix:
  Remove the console log, centralize CSV escaping, and prefix formula-like values with a single quote before download.

```ts
function escapeCsvCell(value: unknown) {
  const rawValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
  const safeValue = /^[=+\-@\t\r]/.test(rawValue) ? `'${rawValue}` : rawValue;
  return `"${safeValue.replace(/"/g, '""')}"`;
}
```

- How I found this:
  During the shared UI package pass, I read `data-table.tsx` because export/import components are common data-exfiltration edges. The direct `console.log('Data structure:', data[0])` was a clear PHI leakage risk, and the manual CSV builder did not treat formula prefixes specially. I removed the log, added formula neutralization, kept the existing semicolon-delimited export behavior, and reran the UI typecheck successfully.

### AUD-042: Signed-PDF export parsed failed fetch responses as PDFs

- Severity: Low
- Confidence: High
- File path and line numbers:
  - `packages/ui/src/components/blocks/e-signature.tsx:406-448`
- What the problem is:
  The e-signature block fetched the source PDF and immediately parsed the response body with `pdf-lib` without checking `response.ok`. If a signed URL expired or authorization failed, the component could try to parse an HTML/JSON error response as a PDF and fail with a confusing parser error. The generated download link also lacked the same `rel="noopener"` hygiene used elsewhere.
- Concrete fix:
  Check the fetch status before parsing and apply safe download-link attributes.

```ts
const response = await fetch(file)
if (!response.ok) {
  throw new Error(`Failed to fetch PDF (${response.status})`)
}
```

- How I found this:
  After the PDF/file-system pass, I searched the UI package for `fetch(file)` and `createObjectURL` paths. The signature block was the remaining PDF fetch path that did not validate HTTP status before processing bytes. I added the status guard, delayed object-URL revocation until after the click task, and verified the shared UI package typecheck still passes.

### AUD-043: Transactional emails interpolated unescaped user-controlled text and URLs

- Severity: High
- Confidence: High
- File path and line numbers:
  - `packages/email/components/button.ts:1-18`
  - `packages/email/components/image.ts:1-27`
  - `packages/email/components/providers.ts:1-73`
  - `packages/email/components/sanitize.ts:1-23`
  - `packages/email/components/typography.ts:1-41`
  - `packages/email/emails/email-verification.ts:6-34`
  - `packages/email/emails/invitation.ts:6-40`
  - `packages/email/emails/reset-password.ts:6-38`
  - `packages/email/emails/welcome.ts:6-30`
- What the problem is:
  The email package built HTML strings by interpolating names, invitation target names, preview text, link URLs, language attributes, and image attributes directly into markup. If a profile/clinic/user display name or URL ever contained HTML-special characters, the generated email could be malformed or inject attacker-controlled HTML into a transactional email. For invitation/reset flows, unvalidated `href` values also make phishing-style `javascript:` or malformed links possible if a calling path passes a bad URL.
- Concrete fix:
  Add centralized HTML escaping and safe URL validation for email rendering, then use those helpers in the shared email components.

```ts
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
```

- How I found this:
  During the email package pass, I read the rendering components before the templates because every template flows through them. The button, image, provider, and typography helpers inserted strings directly into HTML attributes or element bodies. I traced the template inputs and confirmed they include user-controlled names and generated URLs. I added escaping for text/attributes, restricted email URLs to HTTPS plus local development HTTP, and verified `pnpm --filter @repo/email typecheck` passes.

### AUD-044: Diagnosis catalog endpoints were unbounded and bulk import was not atomic

- Category: performance, database, correctness
- Severity: High
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/diagnosis.ts:1-2`
  - `apps/server/src/router/diagnosis.ts:89-101`
  - `apps/server/src/router/diagnosis.ts:121-143`
  - `apps/web/features/diagnosis/use-diagnonsis.ts:1-7`
- Why it matters:
  The diagnosis catalog is a global clinical reference table that can grow into thousands or tens of thousands of rows after CSV imports. Returning the entire table for every admin list request and importing large CSVs in independent chunks makes the system slower and risks partial catalog state if one chunk fails.
- What the problem is technically:
  `diagnosis.getAll` previously used `findMany({})` without `limit` or `offset`. `bulkCreate` accepted an unbounded array and inserted chunks outside a transaction, so an error after chunk N would leave chunks 1 through N committed. It also logged progress from the request handler, which adds noisy operational output and can leak import volume patterns.
- Concrete fix:
  Reuse the shared pagination helper on `getAll`, cap bulk imports at 10,000 rows, and run chunked inserts inside one database transaction.

```ts
const getAll = o
  .use(profileMiddleware)
  .input(paginationInputSchema)
  .handler(async ({ input }) => {
    const { limit, offset } = paginationFields(input);
    return await db.query.diagnosis.findMany({
      limit,
      offset,
      orderBy: (fields, { asc }) => asc(fields.name)
    });
  });
```

- Expected benefit:
  Faster admin/reference list loads, bounded memory/payload size, atomic imports, cleaner logs, and safer database consistency.
- Risk if left unfixed:
  Large clinics or imported catalog packs could make admin pages slow or unstable, and failed CSV imports could leave partially written diagnosis data that looks complete to users.
- Remediation tracking:
  Recommended fix order: high, because it touches a global clinical reference dataset. Safe to patch directly. Recheck `diagnosis-list-page`, CSV import, global search, and any future server-side pagination UI.
- How I found this:
  In the production-readiness pass, I searched for `findMany({})`, unbounded `findMany`, and bulk write loops in high-growth server routers. `diagnosis.ts` stood out because `getAll` returned the whole table while `search` already had a `limit: 20`, showing the intended safer pattern. I then read the CSV bulk import path and confirmed chunks were committed one by one without a transaction. The patched code typechecks in both `server` and `web`.

### AUD-045: Admin/profile user lists were unbounded

- Category: performance, database, maintainability
- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/router/user.ts:1-2`
  - `apps/server/src/router/user.ts:26-69`
  - `apps/web/features/user/use-users.ts:1-7`
  - `apps/web/features/user/use-get-users-by-current-profile.ts:1-19`
- Why it matters:
  User and member lists start small in a demo, but they become hot operational views once the product supports many clinics, helpers, family members, staff, and support/admin workflows.
- What the problem is technically:
  `user.getAll` and `user.getCurrentUsersByCurrentProfile` previously returned every matching row. The profile route also loaded every member before fetching users, which could create large payloads and slow `IN (...)` queries as a clinic grows.
- Concrete fix:
  Add the shared optional pagination input to both routes and pass bounded list requests from the current web hooks.

```ts
const users = await db.query.user.findMany({
  limit,
  offset,
  orderBy: (fields, { desc }) => desc(fields.createdAt)
});
```

- Expected benefit:
  Bounded payloads, lower database pressure, and a consistent route contract for future server-side pagination in admin and profile member screens.
- Risk if left unfixed:
  Admin screens could become slow or memory-heavy as user counts grow, and the API would keep encouraging unbounded list patterns in new features.
- Remediation tracking:
  Recommended fix order: medium. Safe to patch directly. Follow-up should add real UI pagination controls to `user-list-page` and member/profile user selectors rather than relying only on the first 100 rows.
- How I found this:
  I searched server routers for `findMany` without pagination and then traced each route into its web hook. `user.ts` had both global admin and profile-scoped list routes with no `limit` or `offset`. Existing large-list routers already used `paginationInputSchema`, so I applied that local pattern and verified `pnpm --filter server typecheck` and `pnpm --filter web check-types`.

### AUD-046: Production could silently run per-process in-memory rate limits

- Category: infrastructure, performance, security
- Severity: Medium
- Confidence: High
- File path and line numbers:
  - `apps/server/src/env.ts:92-107`
  - `.env-example:17-25`
- Why it matters:
  Rate limiting is an availability and abuse-control boundary. In a multi-instance deployment, in-memory counters are split per process and reset on restart, so production traffic can exceed intended limits and incidents become harder to reason about.
- What the problem is technically:
  The rate-limit middleware supported Redis, but `RATE_LIMIT_STORE` defaulted to `memory` and production env validation did not require Redis. That means a production deploy could accidentally ship with local-only rate limiting even when multiple API instances are running.
- Concrete fix:
  Keep memory rate limits available for local/test, but fail production env validation unless `RATE_LIMIT_STORE=redis` with Redis credentials is configured. Document the variables in `.env-example`.

```ts
if (value.NODE_ENV === 'production' && value.RATE_LIMIT_STORE !== 'redis') {
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: 'Production API rate limiting requires RATE_LIMIT_STORE=redis so limits are shared across instances.',
    path: ['RATE_LIMIT_STORE']
  });
}
```

- Expected benefit:
  Shared limits across API instances, fewer deployment footguns, and a clearer operational contract for staging/production.
- Risk if left unfixed:
  Abuse controls would look enabled in code but behave inconsistently under horizontal scaling, especially during login/API bursts.
- Remediation tracking:
  Recommended fix order: medium before production or any multi-instance staging environment. Safe to patch directly, but deployment owners must set `RATE_LIMIT_STORE=redis`, `REDIS_REST_URL`, and `REDIS_REST_TOKEN`.
- How I found this:
  The broader infrastructure pass reviewed env validation and the rate-limit middleware together. The middleware already had a Redis abstraction, while `env.ts` allowed production to keep the memory default. I patched the validation layer because it is the earliest and most explicit place to prevent a bad production boot.

### AUD-047: Root workspace auth/email scripts drifted from package boundaries

- Category: infrastructure, maintainability, alignment
- Severity: Low
- Confidence: High
- File path and line numbers:
  - `package.json:4-17`
- Why it matters:
  Workspace scripts are part of the operational interface for developers. Broken or misleading scripts slow down setup, code generation, and incident fixes.
- What the problem is technically:
  The root `auth:generate` script changed into `apps/server` and then passed `--config ./apps/server/src/lib/auth.ts`, which resolves to `apps/server/apps/server/src/lib/auth.ts` from that working directory. `email:dev` also mixed `cd apps/server` with a workspace filter. The server package already owns the correct scripts, so the root should delegate to the workspace package instead of duplicating paths.
- Concrete fix:
  Replace path-sensitive root scripts with workspace-filter delegation.

```json
"auth:generate": "dotenv -- pnpm --filter server auth:generate",
"email:dev": "dotenv -- pnpm --filter server email:dev"
```

- Expected benefit:
  More reliable local/dev tooling, cleaner monorepo boundaries, and less drift between root and package scripts.
- Risk if left unfixed:
  Developers could hit confusing codegen failures or use different manual commands, increasing setup friction and making generated auth artifacts harder to reproduce.
- Remediation tracking:
  Recommended fix order: low. Safe to patch directly. Recheck any README/onboarding docs that mention these scripts if the developer workflow is documented elsewhere.
- How I found this:
  During the infrastructure/tooling pass, I read the root `package.json` and compared root scripts with `apps/server/package.json`. The server-local script used `./src/lib/auth.ts`, while the root script changed directories and still used a root-relative path. Delegating to `pnpm --filter server` removes the path mismatch and matches the existing package boundary.

### AUD-048: Server security tests were not reproducible from a clean checkout

- Category: maintainability, correctness
- Severity: Low
- Confidence: High
- File path and line numbers:
  - `.env.test:1-18`
  - `apps/server/src/lib/file-security.ts:90-92`
  - `apps/server/src/security-regression.test.ts:34-39`
- Why it matters:
  Security and file-upload regression tests are only useful if another developer or CI runner can execute them from the repository. A test suite that exits during env loading creates false confidence because the tests cannot continuously protect the hardening work.
- What the problem is technically:
  `file-security.test.ts` imported `file-security.ts`, which imported `env.ts` at module load. Without a root `.env.test`, env validation called `process.exit(1)` before tests could run. The malware scanner test also attempted to stub `MALWARE_SCAN_URL` after module import, while the parsed env object was already fixed. Separately, the profile authorization regression test asserted a stale exact substring, even though the current code uses the safer `and(eq(...), isNull(...))` predicate.
- Concrete fix:
  Add a non-secret `.env.test` with local dummy values, allow the malware scan hook to see a test-stubbed `process.env.MALWARE_SCAN_URL`, and update the regression assertion to match the current protected predicate shape.

```ts
const scanUrl = process.env.MALWARE_SCAN_URL || env.MALWARE_SCAN_URL;
```

- Expected benefit:
  Reproducible server tests, working malware-scan hook coverage, and less brittle authorization regression coverage.
- Risk if left unfixed:
  CI or new developers could fail before running tests, and future authorization changes could be blocked by formatting-sensitive assertions rather than actual behavior.
- Remediation tracking:
  Recommended fix order: low, but important for continuous hardening. Safe to patch directly. Follow-up should add this server test command to CI once CI is introduced or restored.
- How I found this:
  After the production-readiness fixes, I ran `pnpm --filter server test` instead of relying only on typechecks. Vitest failed before `file-security.test.ts` could execute because env validation exited, and the security regression suite failed on an exact string that no longer matched the source. I added local test env defaults, made the malware scan URL test-stubbable, replaced the brittle exact assertion with a regex for the current protected predicate, and confirmed `pnpm --filter server test` passes with 2 files and 20 tests.

### AUD-049: Workspace package manager pin contradicted the root manifest

- Category: infrastructure, maintainability, alignment
- Severity: Low
- Confidence: High
- File path and line numbers:
  - `.npmrc:1`
  - `package.json:44-47`
- Why it matters:
  Package-manager drift causes different developers and CI runners to install with different pnpm behavior. That is especially risky in a monorepo where lockfile resolution, workspace protocol handling, and dependency overrides are part of the security and reproducibility story.
- What the problem is technically:
  The root `package.json` declares `packageManager: pnpm@9.0.0` and engines requiring `pnpm >=9`, but `.npmrc` pinned `package-manager=pnpm@8.15.4`. Tools that honor `.npmrc` could select pnpm 8 while other tooling selects pnpm 9.
- Concrete fix:
  Align `.npmrc` with the root package manager declaration.

```ini
package-manager=pnpm@9.0.0
```

- Expected benefit:
  More reproducible installs and fewer lockfile/tooling mismatches across local, CI, and deployment environments.
- Risk if left unfixed:
  Dependency audits and lockfile updates could differ by machine, making vulnerability remediation evidence less reliable.
- Remediation tracking:
  Recommended fix order: low. Safe to patch directly. Recheck package-manager pins whenever the repo upgrades pnpm.
- How I found this:
  During the completion audit, I reran the file inventory with `--hidden` and found dotfiles missing from the checklist. Reading `.npmrc` alongside the already-audited root `package.json` showed the version contradiction immediately. I updated `.npmrc` to match the manifest and added the previously omitted hidden config files to the coverage checklist.
