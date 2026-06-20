# Scaling Readiness Plan

Medic.pub should be designed for a gradual path from pilot clinics to hundreds or thousands of clinics without forcing a rewrite. The main goal is not only higher traffic. The real scaling problem is safe multi-clinic isolation, large clinical files, audit volume, device and wearable ingestion, operational support, and trust.

## Scale Targets

### Pilot

Target:

- 1 to 5 clinics.
- 10 to 100 clinic users.
- Hundreds to low thousands of patients.
- Manual device imports and local demo workflows.

Primary risk:

- Product workflow clarity, data model correctness, and privacy boundaries.

### Early Production

Target:

- 10 to 50 clinics.
- 500 to 2,000 professional users.
- 50,000 to 250,000 patients.
- Thousands of documents and wearable/device summaries per day.

Primary risk:

- Database indexing, object storage policy, audit volume, support workflows, and deployment discipline.

### Growth

Target:

- 100 to 1,000 clinics.
- 10,000+ professional users.
- Millions of patient records.
- High document volume, large imaging payloads, device feeds, wearable feeds, and heavy audit logs.

Primary risk:

- Multi-tenant isolation, operational observability, background processing, database partitioning, compliance evidence, and incident response.

## Current Architecture Fit

The current monorepo shape is a good starting point:

- `apps/web`: Next.js frontend.
- `apps/server`: API, authorization, storage, audit, routers.
- `packages/database`: Drizzle/PostgreSQL schema.
- `packages/ui`: shared UI and document/file-system components.

The product already has useful primitives:

- Profile-scoped authorization.
- Members, clinic roles, and access levels.
- Private file access through backend-issued signed URLs.
- Document source separation.
- Device import registry and review queue.
- Wearable connection and metric summary foundation.
- Audit history and append-only direction.
- Security evidence folder and deployment hardening checklist.
- FHIR/evidence graph/ReBAC roadmap for the next architecture layer: [FHIR, evidence graph, ReBAC, and clinical workflow roadmap](fhir-evidence-rebac-roadmap.md).

The next scaling work is to make those primitives tenant-aware, observable, and operationally durable.

## Multi-Tenant Model

Implementation status:

- Added `organization`, `clinic`, and `organization_member` tables.
- Added nullable `organizationId` and `clinicId` to `profile`, `member`, `invitation`, and `history`.
- Profile middleware now exposes `context.tenant.organizationId` and `context.tenant.clinicId`.
- New object uploads use tenant-aware keys while old demo keys remain readable after document ownership checks.

### Required Direction

Add an explicit organization or clinic tenant layer.

Current profile-level scoping protects patient records, but scaling to many clinics needs a parent boundary:

- `organization`
- `clinic`
- `clinic_location`
- `organization_member`
- `organization_role`
- patient `profile` belongs to an organization or clinic context

This matters because a single physician, patient, billing user, or family helper may have access across multiple profiles and possibly multiple clinics. The system needs a clean boundary above patient profiles.

### Recommended Tenant Strategy

Start with shared application and shared database using strict tenant columns:

- `organizationId`
- `clinicId`
- `profileId`

Then add:

- indexes beginning with `organizationId` or `clinicId`
- tenant-scoped unique constraints
- tenant-aware audit logs
- tenant-aware object keys
- admin screens scoped by organization

Avoid one database per clinic at the beginning. It increases operational complexity too early. Revisit dedicated database or dedicated cluster for large enterprise hospital groups, residency requirements, or strict contract requirements.

## Database Scaling

Implementation status:

- Added first-pass pagination inputs to documents, audit history, device list, device import review queue, clinical review queue, and wearable metrics.
- Added tenant indexes on profile/member/invitation/history.

### Immediate Priorities

Add or verify indexes for:

- profile-scoped records: documents, appointments, diagnoses, history, members
- tenant-scoped records once `organizationId` exists
- audit history by tenant/profile/timestamp
- document source by profile/source
- wearable metrics by profile/kind/date
- device imports by profile/status/device
- review items by profile/status/priority

Use pagination everywhere large lists can grow:

- documents
- audit history
- timeline events
- device imports
- wearable metrics
- review queue
- stock movements

Current UI pages are mostly demo-sized. Production pages should not fetch all records by default.

### Medium-Term Priorities

Partition high-volume tables:

- `history`
- `wearable_metric_daily`
- raw wearable readings if added later
- timeline events
- domain events
- device imports

Partition by time and tenant where appropriate.

Add database read replicas when reporting, audit review, and dashboards become heavy. Keep writes on primary.

### Later

Consider row-level security only after tenant columns and query patterns are mature. RLS can be powerful, but it should not be bolted on before the application-level authorization model is stable.

## File And Object Storage Scaling

Keep structured records in PostgreSQL and large files in private object storage.

Object keys should become tenant-aware:

```text
org/{organizationId}/profile/{profileId}/documents/{documentId}/{filename}
org/{organizationId}/profile/{profileId}/device-imports/{importId}/{filename}
org/{organizationId}/profile/{profileId}/imaging/{studyId}/{filename}
org/{organizationId}/audit/{yyyy}/{mm}/{archiveId}.jsonl.enc
```

Required controls:

- private buckets only: partially implemented with startup policy checks
- short-lived signed URLs: implemented with capped signed URL expiry
- server-side profile and tenant ownership checks before signing: profile ownership is implemented; full tenant verification should become mandatory once all profiles are backfilled
- malware scan status before file is available to clinic/patient users: upload metadata exists; asynchronous scanner and blocking status still need worker implementation
- object metadata for content type, checksum, scan status, uploader, source, and retention class
- lifecycle policy for raw imports and archives

For imaging and DICOM, never assume regular document preview patterns are enough. Imaging needs separate storage estimates, metadata extraction, and viewer strategy.

## Background Jobs And Queues

The app should not process large or unreliable work inside request/response handlers.

Recommended first worker services:

- `file-worker`: malware scan, thumbnail generation, OCR extraction, document metadata extraction.
- `device-worker`: CSV/XML/PDF/HL7/DICOM parsing, duplicate detection, patient matching suggestions.
- `wearable-worker`: provider sync, cursor management, daily aggregation, sync failure reporting.
- `audit-worker`: immutable JSONL archive export, checksum generation, cold-storage lifecycle transition.
- `notification-worker`: patient portal notifications, import-review alerts, appointment reminders.

Move these into background jobs:

- malware scanning
- OCR extraction
- document thumbnail generation
- HL7/DICOM parsing
- device import matching
- wearable sync
- audit archive export
- notification delivery
- backup verification
- domain event processing

Recommended queue model:

- `domain_event` remains the source of internal events.
- Add a worker service for jobs.
- Add retry counts, dead-letter status, idempotency keys, and operational dashboards.

At scale, the Clinical Inbox OS should be powered by generated review items from these events, not by every page recomputing work.

The next model should treat Clinical Inbox as a workflow engine:

- `review_item` stores the current task state.
- Future `review_item_transition` records state changes.
- `domain_event` triggers worker-generated tasks.
- Approved work creates evidence nodes and timeline events.
- FHIR `Task` is the interoperability projection for inbox items.

## API And App Scaling

### Current Risk

The rate limiter now has a shared-store-ready abstraction. Local/test can use memory, while production can use a Redis REST store through `RATE_LIMIT_STORE=redis`, `REDIS_REST_URL`, and `REDIS_REST_TOKEN`.

Before production scale:

- verify Redis rate-limit deployment in staging
- rate limit by IP, user, tenant, route class, and auth state
- separate stricter auth limits from normal API limits

### Stateless API

The API should remain stateless:

- no local filesystem dependency for patient files
- no in-memory sessions
- no in-memory job state
- no in-memory rate-limit state
- no single-instance assumptions

Scale app servers horizontally behind a load balancer once shared state is externalized.

## Wearable And Device Scaling

### Wearables

Keep the first production version summary-based:

- daily summaries
- latest values
- trends
- source confidence
- sharing status

Avoid storing raw high-frequency streams until there is a clear clinical need and retention policy.

FHIR alignment:

- Wearable daily summaries should map to FHIR `Observation`.
- Device import summaries should map to `Observation` or `DiagnosticReport`.
- Source files should map to `DocumentReference`.
- Approved results should link to evidence graph nodes and timeline events.

Required for real provider integrations:

- provider OAuth token encryption
- provider-specific sync cursors
- consent scopes
- patient-visible sharing controls
- disconnect/revoke flow
- sync failure dashboard
- background sync workers
- clinical disclaimer and device validation status

### Medical Devices

Device integrations should scale through connector profiles:

- parser registry
- sample validation suite
- conformance statements
- local agent or folder watcher where needed
- retryable upload to cloud
- duplicate detection
- patient matching review

The app should not rely on custom engineering for every new device. Build connector templates by protocol and specialty.

## Audit And Compliance Scaling

Implementation status:

- Audit history has tenant fields and profile/resource indexes.
- Access tracking records user, session, action, resource, profile, tenant scope, IP/user-agent when provided, success, failure reason, and changes.
- Next production step is an append-only archive worker that emits signed, checksummed JSONL batches to immutable object storage.

Operational requirements:

- Recent logs stay searchable in PostgreSQL by organization, clinic, profile, timestamp, resource, and action.
- Older logs should be exported to immutable encrypted archives with checksums.
- Support access should always create audit events before and after access.
- Audit insert failures should be observable and alertable, because missing logs are a production incident.

Audit logs will become one of the largest and most important datasets.

Requirements:

- append-only audit table or append-only audit path
- no normal user update/delete access
- failed access attempts recorded
- user, tenant, profile, resource, action, timestamp, IP, user-agent, result
- immutable archive exports to object storage
- searchable recent audit logs in PostgreSQL
- cold archive for long retention

At scale, separate operational logs from PHI-sensitive audit logs. Request logs must not include medical payloads.

## Observability

Add dashboards and alerts for:

- API latency and error rate
- database connection pool saturation
- slow queries
- failed auth spikes
- failed authorization spikes
- signed URL issuance failures
- upload/malware scan failures
- device import failure rate
- wearable sync failure rate
- audit insert failures
- queue backlog
- worker retry/dead-letter count
- storage growth by tenant
- backup success and restore test status

Every clinic-facing SLA needs the matching internal metric.

## Deployment Model

### Recommended First Production Model

Use a managed private cloud style deployment:

- managed PostgreSQL
- private object storage
- stateless web/API services
- worker service
- Redis or managed cache for rate limiting and queues
- monitored backups
- environment-specific secrets

### Hybrid Or Local Clinic Model

Only add local/hybrid sync when a clinic explicitly needs it for:

- unreliable internet
- device network isolation
- data residency
- local PACS/LIS constraints

Hybrid sync is a product of its own. It needs conflict resolution, local encryption, delayed upload, local user auth, and support procedures.

## Product Scaling

At 100+ clinics, the biggest product risk is not traffic. It is complexity.

Keep workflows role-specific:

- patient: documents, appointments, wearables, helpers, security/privacy
- physician: timeline, consultation, diagnosis, imported results, wearable context
- nurse: tasks, appointments, vitals, documents needing review
- technician: device import queue, matching, failures
- admin: members, audit, clinic settings, billing handoff
- stock manager: inventory, expiry, reorder, movements

Avoid making every user see every module.

## Support And Operations

Scaling clinics requires support tooling:

- tenant search
- user/profile lookup by authorized support role
- impersonation or support access with strict approval and audit
- clinic health page
- integration status page
- failed sync dashboard
- resend invitation flow
- revoke sessions
- export audit package
- backup restore drill records

Support access must be more restricted and more audited than clinic access.

## Scaling Roadmap

### Before First Real Clinic

- Apply all migrations.
- Move secrets into managed secret storage.
- Verify private bucket policy.
- Run dependency audit and security regression tests.
- Add shared rate limiter.
- Add backup and restore test.
- Add monitoring for API errors and audit insert failures.
- Document incident response and data retention policy.

### Before 10 Clinics

- Add organization/clinic tenant model.
- Add tenant-scoped indexes and constraints.
- Paginate audit, documents, timeline, and review queues.
- Add worker queue for malware scanning, OCR, imports, and wearable sync.
- Add clinic admin settings and support tooling.
- Add production evidence folder per deployment.

### Before 100 Clinics

- Add read replicas or reporting path.
- Partition audit and wearable/event tables.
- Add queue backlog monitoring and dead-letter handling.
- Add immutable audit archive export.
- Add tenant storage usage reports.
- Add integration status dashboards.
- Formalize SLA and on-call process.

### Before 1,000 Clinics

- Evaluate regional deployment cells.
- Support enterprise tenant isolation where contractually required.
- Add automated capacity planning.
- Add per-tenant throttles and quotas.
- Add data residency controls.
- Add disaster recovery runbooks with tested RTO/RPO.

## Highest Priority Engineering Work

1. Add explicit `organization` / `clinic` tenant layer.
2. Replace in-memory rate limiting with shared Redis-backed limits.
3. Add pagination to high-growth list APIs.
4. Add background worker and queue system.
5. Add object storage scan/status lifecycle for files.
6. Add audit archive export and monitoring.
7. Add production observability dashboards.
8. Add support/admin tools with strict audit controls.

## Investor/Partner Summary

Medic.pub can scale if it is treated as a multi-tenant clinical operating system, not only a patient record app. The foundation should be:

- PostgreSQL for structured clinical state.
- Private object storage for large clinical files.
- Strong tenant/profile authorization.
- Short-lived signed file access.
- Append-only audit trail and immutable archives.
- Background workers for imports, scans, OCR, wearable sync, and events.
- Role-specific workspaces to keep the product usable as modules grow.
- Clear patient-facing security and privacy controls.

The hardest scaling problems are not the React UI. They are tenant isolation, audit volume, file lifecycle, integration reliability, support access, and compliance evidence.
