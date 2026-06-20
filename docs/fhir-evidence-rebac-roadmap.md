# FHIR, Evidence Graph, ReBAC, And Clinical Workflow Roadmap

This document turns the next-level architecture direction for Medic.pub into an implementation roadmap. The goal is to keep the patient portal and clinic workspace simple for users while making the platform interoperable, auditable, and scalable under the hood.

## Strategic Position

Medic.pub should become a secure patient-centered clinical workspace with:

- a FHIR-aligned clinical data backbone
- an evidence graph and timeline for every patient
- role and relationship-aware access control
- a Clinical Inbox workflow engine
- device and wearable adapters that produce reviewable evidence
- audit transparency for clinics, patients, families, and trusted helpers

The product should not expose raw FHIR complexity to ordinary users. FHIR is the interoperability contract and internal mapping layer; the UI remains a focused patient and clinic experience.

## Current Foundation In The Codebase

The current system already has useful primitives:

- `profile`: current patient/family profile boundary.
- `member`: profile membership, clinic role, relation type, and module access levels.
- `organization` / `clinic`: tenant layer foundation.
- `document`: profile-scoped clinical documents and source separation.
- `medicalDevice` / `medicalDeviceImport`: device registry and import logs.
- `reviewItem`: Clinical Inbox work items.
- `sourceArtifact`: source file/import/event artifact.
- `timelineEvent`: patient timeline events.
- `clinicalDecision`: decision attached to evidence/timeline.
- `domainEvent`: internal event spine for future workers.
- `history`: append-only audit history direction.

The next architecture work should make these primitives explicit, interoperable, and policy-driven instead of growing route-by-route checks and page-specific workflows.

## Target Architecture

```mermaid
flowchart LR
  Patient["Patient / family / helper portal"]
  Clinic["Clinic workspace"]
  FHIR["FHIR mapping layer"]
  Policy["RBAC + ReBAC + consent policy engine"]
  Inbox["Clinical Inbox workflow engine"]
  Graph["Evidence graph + timeline"]
  Store["PostgreSQL operational store"]
  Objects["Private object storage"]
  Adapters["Device / wearable / EHR adapters"]
  Audit["Append-only audit + integrity ledger"]

  Patient --> Policy
  Clinic --> Policy
  Policy --> Inbox
  Policy --> Graph
  Adapters --> FHIR
  FHIR --> Graph
  Inbox --> Graph
  Graph --> Store
  Graph --> Objects
  Graph --> Audit
  Inbox --> Audit
  Policy --> Audit
```

## 1. FHIR-Native Backbone

### Principle

Use FHIR as the canonical interoperability language and mapping contract. Medic.pub can keep local tables for performance and product fit, but every major clinical object should have a defined FHIR mapping.

### Initial FHIR Mapping

| Medic.pub concept | Current table/module | FHIR resource direction |
| --- | --- | --- |
| Patient profile | `profile` | `Patient` |
| Clinic / organization | `clinic`, `organization` | `Organization`, `Location` |
| Appointment | `appointment` | `Appointment` |
| Consultation/session | `clinicalSession` | `Encounter`, `Composition` |
| Diagnosis catalog | `diagnosis` | `Condition`, `CodeSystem`, `ValueSet` |
| Patient diagnosis | `profileDiagnosis` | `Condition` |
| Document | `document`, `sourceArtifact` | `DocumentReference`, `Binary` |
| Device registry | `medicalDevice` | `Device` |
| Device result/import | `medicalDeviceImport` | `Observation`, `DiagnosticReport`, `DocumentReference` |
| Wearable daily metric | `wearableMetricDaily` | `Observation` |
| Prescription/future medication | future medication module | `MedicationRequest`, `MedicationStatement` |
| Audit history | `history` | `AuditEvent`, `Provenance` |
| Timeline event | `timelineEvent` | `Provenance`, `Encounter`, `Observation`, `DocumentReference` views |
| Review task | `reviewItem` | `Task` |

### Implementation Plan

1. Add a `fhirResource` projection layer, not a full FHIR server first.
2. Store `fhirResourceType`, `fhirId`, `fhirVersion`, and `fhirPayload` on selected evidence/projection tables only after local mappings are stable.
3. Create serializer functions:
   - `profile -> Patient`
   - `document/sourceArtifact -> DocumentReference`
   - `medicalDeviceImport -> DiagnosticReport/Observation`
   - `appointment -> Appointment`
   - `history -> AuditEvent`
4. Add import/export tests with stable fixture JSON.
5. Only expose external FHIR API endpoints after authentication scopes and tenant/profile access policies are settled.

### First Engineering Slice

Create `apps/server/src/lib/fhir/` with pure mapping helpers and tests. Do not migrate storage yet.

Suggested files:

- `apps/server/src/lib/fhir/types.ts`
- `apps/server/src/lib/fhir/profile-to-patient.ts`
- `apps/server/src/lib/fhir/document-to-document-reference.ts`
- `apps/server/src/lib/fhir/device-import-to-diagnostic-report.ts`
- `apps/server/src/lib/fhir/audit-to-audit-event.ts`

## 2. Evidence Graph And Timeline

### Principle

The timeline should not be only a flat list. It should be a role-aware view over evidence, source artifacts, clinical decisions, and audit provenance.

### Core Model

```text
SourceArtifact
  -> EvidenceNode
    -> TimelineEvent
      -> ClinicalDecision
        -> AuditEvent / Provenance
```

The current `sourceArtifact`, `timelineEvent`, and `clinicalDecision` tables are close to this. The missing concept is a first-class `evidenceNode` or clearer graph edge table.

### Proposed Tables

```text
evidence_node
- id
- profileId
- organizationId
- clinicId
- evidenceType
- fhirResourceType
- fhirResourceId
- sourceArtifactId
- documentId
- deviceImportId
- wearableMetricId
- authorUserId
- confidence
- signedAt
- hash
- metadata
- createdAt / updatedAt / deletedAt

evidence_edge
- id
- profileId
- fromEvidenceNodeId
- toEvidenceNodeId
- relationship
- createdBy
- createdAt
```

Example relationships:

- `SOURCE_OF`
- `SUPPORTS`
- `SUPERSEDES`
- `DERIVED_FROM`
- `REVIEWED_BY`
- `PUBLISHED_TO_PORTAL`
- `REJECTED_AS_DUPLICATE`

### Timeline Event Rule

Every timeline event should answer:

- What happened?
- When did it happen?
- Who or what produced it?
- What source artifact supports it?
- What clinical decision resulted from it?
- Who can see it?
- What audit events prove the access/change history?

### Patient And Clinic Views

Patient portal timeline:

- approved/shared documents
- appointments
- patient-visible results
- wearable summaries
- who accessed my data

Clinic timeline:

- full role-authorized evidence graph
- source files
- device imports
- clinical decisions
- unsigned/signed notes
- audit context

## 3. RBAC + ReBAC + Consent

### Principle

Medic.pub should evaluate access through a central policy layer that combines:

- RBAC: what role the person has
- ReBAC: what relationship connects the person to the patient/clinic
- consent: what the patient or clinic has explicitly allowed
- context: current clinic, profile, resource, action, sensitivity, and emergency state

### Current State

The current `member` table includes:

- `clinicRole`
- module access levels
- `relationType`
- `organizationId`
- `clinicId`
- `profileId`

This is a good starting point, but relationship and consent are not first-class enough for patient/family/helper workflows.

### Proposed Relationship Edges

Add a relationship table after the current member model stabilizes:

```text
access_relationship
- id
- subjectUserId
- objectProfileId
- organizationId
- clinicId
- relationshipType
- grantedByUserId
- startsAt
- expiresAt
- status
- metadata
```

Relationship types:

- `SELF`
- `GUARDIAN_OF`
- `CAREGIVER_FOR`
- `FAMILY_HELPER_FOR`
- `ASSIGNED_DOCTOR_OF`
- `ASSIGNED_NURSE_OF`
- `CLINIC_STAFF_FOR`
- `BILLING_FOR`
- `SUPPORT_FOR`

### Policy Templates

| Actor | Relationship/role | Allowed by default | Restricted by default |
| --- | --- | --- | --- |
| Patient | `SELF` | own portal documents, appointments, shared timeline, wearable sharing | clinic admin tools, internal notes not shared |
| Guardian | `GUARDIAN_OF` | dependent profile portal view, uploads, appointments | sensitive notes unless explicitly shared |
| Family helper | `FAMILY_HELPER_FOR` | documents/appointments granted by patient | diagnoses, invoices, wearable data unless granted |
| Doctor | `ASSIGNED_DOCTOR_OF` or clinic role | clinical timeline, consultations, results | billing-only data not relevant to care |
| Nurse | clinic role | prep work, forms, appointments, selected documents | global admin, billing write |
| Technician | clinic role | device imports, source previews, matching workflow | unrelated clinical notes |
| Billing | clinic role | invoices, basic demographics, billing handoff | clinical notes/results |
| Support | support relationship | strictly approved support access | default no access |

### Implementation Plan

1. Create a policy evaluator library:
   - `canAccessResource(actor, action, resource, context)`
   - `explainAccessDecision(...)`
2. Refactor routers to call policy helpers instead of open-coded checks.
3. Log every denied access decision that touches patient data.
4. Add policy regression tests for:
   - patient self access
   - family helper limited access
   - guardian access
   - assigned doctor access
   - billing isolation from clinical notes
   - technician device-import access
   - support access with audit requirement

## 4. Clinical Inbox As Workflow Engine

### Principle

The Clinical Inbox should become a task/workflow engine, not just a dashboard list.

### Current State

`reviewItem` already models:

- kind
- status
- priority
- source type/id
- assigned role/user
- due/resolved fields
- metadata

### Next Model Additions

Add explicit state-transition and action history tables:

```text
review_item_transition
- id
- reviewItemId
- fromStatus
- toStatus
- action
- actorUserId
- reason
- metadata
- createdAt
```

Add machine-readable workflow definitions in code:

```ts
const deviceImportWorkflow = {
  RECEIVED: ['MATCHED', 'NEEDS_REVIEW', 'FAILED'],
  NEEDS_REVIEW: ['MATCHED', 'REJECTED', 'DUPLICATE'],
  MATCHED: ['IMPORTED', 'REJECTED'],
  IMPORTED: []
}
```

### Core Inbox Types

- device import review
- patient upload review
- unsigned consultation
- appointment preparation
- billing handoff
- stock/pharmacy alert
- wearable review
- audit/security review

### Role Views

- Doctor: unsigned notes, results requiring decision, upcoming consultations.
- Nurse: appointment prep, missing forms, document triage.
- Technician: device imports, failed parser jobs, duplicate candidates.
- Receptionist: appointment preparation, missing demographics.
- Billing: invoice/billing handoffs.
- Stock manager: low stock, expiring stock, procedure-linked needs.
- Admin: access/security/compliance review.

## 5. Device And Wearable Adapter Pattern

### Canonical DeviceResult

Create an intermediate result before writing clinical timeline data:

```text
DeviceResult
- deviceId
- importId
- profileId or candidateMatches
- sourceDocumentId
- sourceArtifactId
- parserName
- parserVersion
- protocol
- observedAt
- structuredFields
- rawPayloadPointer
- confidence
- provenance
- reviewStatus
```

Rules:

- Raw payloads stay in private object storage as documents/source artifacts.
- Parsed summaries live in database JSON only when bounded and non-raw.
- Low-confidence patient matching always creates `reviewItem`.
- Approved results create `evidenceNode`, `timelineEvent`, and FHIR `Observation` or `DiagnosticReport` projections.

### Adapter Modules

Start with:

- CSV lab parser
- XML lab/device parser
- PDF metadata/OCR adapter
- DICOM metadata adapter
- HL7 v2 summary adapter
- one wearable daily summary adapter

Each adapter must output the same intermediate model so the Clinical Inbox and timeline stay consistent.

## 6. Audit Integrity And Patient Transparency

### Required Behavior

Every meaningful patient-data action should create an audit entry:

- read
- create
- update
- delete
- approve
- reject
- share to portal
- sign
- export
- failed access attempt

Each audit event should link:

- actor
- actor role
- relationship/consent context
- clinic/organization
- patient profile
- resource
- action
- source evidence
- before/after state where appropriate
- IP/user agent where available

### Tamper Evidence

Add a lightweight hash chain before considering heavier ledger technology:

```text
history_integrity
- historyId
- previousHash
- currentHash
- canonicalPayloadHash
- createdAt
```

This gives clinics and patients proof artifacts for access history without adding blockchain complexity too early.

### Patient-Facing Trust Views

The patient portal should expose:

- who accessed my record
- which clinic/professional accessed it
- what type of data was accessed
- why it was accessed if provided
- which documents/results were shared
- which helpers/family members have access

## 7. Analytics And Research Readiness

Do not mix analytics with the operational care database too early.

Recommended direction:

- operational store: PostgreSQL tables used for care delivery
- evidence/FHIR export layer: controlled exports
- analytics store later: pseudonymized FHIR bundles, CSV, or Parquet views

Potential future use cases:

- clinic quality dashboards
- cohort search
- device result trends
- wearable trend summaries
- operational bottleneck analytics
- research exports with patient/clinic approval

Privacy rules:

- no raw PHI exports by default
- pseudonymization by tenant/profile
- export audit events
- retention and deletion policy per export

## 8. 12 To 18 Month Roadmap

### Phase 1: Design And Mapping

- Define FHIR mapping helpers for profile, document, appointment, device import, diagnosis, and audit history.
- Add ADRs for FHIR-as-contract, evidence graph, and RBAC/ReBAC.
- Add policy engine interface without moving all routers yet.
- Add fixtures for sample FHIR projections.

### Phase 2: Evidence Graph MVP

- Add `evidence_node` and `evidence_edge`.
- Make device imports and patient uploads create evidence nodes.
- Make timeline detail panes read evidence, source artifact, clinical decision, and audit links together.
- Add tests proving source documents cannot cross profiles.

### Phase 3: ReBAC And Consent

- Add relationship edges and consent grants.
- Refactor document, timeline, wearable, and portal access through central policy helpers.
- Add patient-facing access management for family/helper permissions.
- Add denial audit events for patient-data resources.

### Phase 4: Inbox Workflow Engine

- Add review item transition history.
- Define workflows for device imports, patient uploads, unsigned consultations, appointment prep, and stock alerts.
- Add role dashboards as filtered workflow views.
- Move heavy parsing/OCR work into workers.

### Phase 5: Real Interoperability

- Build one CSV/XML adapter from real device samples.
- Build one HL7 or DICOM adapter from real site samples.
- Add one wearable provider integration.
- Export approved results as FHIR `Observation` / `DiagnosticReport` projections.

### Phase 6: Trust, Compliance, And Analytics

- Add hash-chain audit integrity.
- Add patient-facing access history.
- Add tenant-scoped audit export packages.
- Add pseudonymized analytics/export layer.

## Engineering Guardrails

- Do not store raw clinical files in JSON payloads.
- Do not write parsed clinical values to timeline without review unless the integration is validated.
- Do not expose raw FHIR APIs before policy scopes exist.
- Keep patient portal and clinic workspace as separate UX surfaces over shared resources.
- Keep source files, evidence nodes, timeline events, decisions, and audit events linked.
- Prefer adapters and projections over monolithic rewrites.
- Every new workflow should define ownership, review state, failure state, and audit behavior.

## Immediate Next PRs

1. Done: add FHIR mapping helper package and fixture tests.
2. Started: add RBAC + ReBAC + consent policy evaluator foundation.
3. Done: add `evidence_node` / `evidence_edge` migration draft.
4. Done: add review item transition history table.
5. Next: refactor one route family, documents or device imports, through a policy evaluator.
6. Next: add patient-facing access history view backed by existing `history`.

## Implementation Status

### 2026-06-14

- Added `apps/server/src/lib/fhir` with pure FHIR projection helpers for Patient, DocumentReference, Appointment, Observation, Task, and AuditEvent.
- Added mapper tests covering patient profiles, documents, appointments, wearable metrics, device imports, review items, and audit history.
- Added `apps/server/src/lib/access-policy` with an initial RBAC/ReBAC/consent evaluator.
- Added policy tests for patient self access, sensitive helper access with explicit consent, billing isolation, technician device-import access, admin access, and emergency read behavior.
- Verified with `pnpm --filter server test`, `pnpm --filter server typecheck`, `pnpm --filter web check-types`, and `pnpm --filter @repo/database build`.

### 2026-06-14 AI-Ready Infrastructure

- Added `evidence_node` and `evidence_edge` schema plus migration for source-linked, FHIR-aware evidence graphs.
- Added `review_item_transition` for workflow state history.
- Added `history_integrity` for future hash-chain audit integrity.
- Added `ai_inference_run`, `ai_inference_evidence`, and `ai_suggestion` for permissioned, auditable future AI requests and human-reviewed suggestions.
- Added `apps/server/src/lib/ai` contracts that build AI context manifests only after a policy decision, reject cross-profile evidence, hash prompts, and prepare history-integrity records.
- Verified with `pnpm --filter @repo/database build`, `pnpm --filter server typecheck`, and `pnpm --filter server test`.

### 2026-06-14 Provider AI Integration Foundation

- Added AI environment configuration for OpenRouter, OpenAI-compatible APIs, Ollama, Perplexity, and Anthropic.
- Added `apps/server/src/lib/ai/gateway.ts` with a provider-agnostic completion gateway, timeout support, disabled-feature guard, API-key checks, OpenAI-compatible chat completions, Ollama local chat, and Anthropic messages support.
- Added `apps/server/src/lib/ai/orchestrator.ts` to combine conservative task prompts, policy-checked inference manifests, provider calls, and strict JSON output parsing.
- Added `apps/server/src/lib/ai/tasks.ts` with conservative JSON-only prompt builders for clinical inbox triage, document summarization, duplicate detection, patient matching, stock reorder prediction, pre-consultation briefs, patient reminders, wearable trends, diagnosis support, and pseudonymized analytics/export planning.
- Added mocked provider tests so gateway behavior can be verified without real API keys or network calls.
- Added `docs/ai-integration-plan.md` to document provider configuration, safety rules, and the next wiring steps for audited inference persistence and patient transparency.
- Verified with `pnpm --filter server typecheck` and `pnpm --filter server test`.
