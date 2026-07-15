# Medic.pub Modular Workflow and Agent Platform Plan

Status: proposed execution baseline
Plan version: 1.0
Prepared: 2026-07-10
Target jurisdiction assumption: Ontario, Canada first; expand only after jurisdiction-specific review

## 1. Mission and definition of done

Build Medic.pub into one multi-clinic healthcare platform with installable specialty packs, versioned clinical workflows, a focused workflow workspace, and tightly permissioned agent APIs that can assemble patient context, summarize the last appointment, explain changes since that appointment, and prepare evidence-linked suggestions for human review.

The work is done when:

- An organization administrator can create a clinic, choose specialty packs, invite staff, configure locations and activate the clinic without engineering support.
- A clinician assigned to multiple clinics or specialties can switch context safely and see only the modules, patients, workflows and tasks allowed in that context.
- A clinic can install cardiology and chiropractic reference packs, start patient workflows, complete steps, assign work, pause or resume cases, and preserve the exact workflow version used for every encounter.
- `/workflows` provides a focused follow-up workspace distinct from the main platform dashboard and a clear return to the overall platform.
- The same workflow runtime can support osteopathy or a third specialty without schema changes or copied application pages.
- A secured REST/FHIR API and agent-tool adapter can retrieve approved patient context, the last encounter, changes since a timestamp, open work and evidence-linked pre-visit briefs.
- Agents cannot bypass tenant, clinic, patient, purpose-of-use, consent or human-review policies.
- Production readiness gates for privacy, security, accessibility, recovery, observability, performance and clinical safety pass before any real patient data is used.

### Primary users

- Clinicians working across specialties or clinic locations.
- Nurses, technicians, pharmacists, reception staff and other workflow participants.
- Clinic and organization administrators opening or configuring clinics.
- Patients and authorized caregivers using the portal.
- Integration clients and explicitly authorized clinical agents.
- Privacy, security, compliance, support and audit personnel.

### In scope

- Multi-clinic and location context.
- Installable specialty and operational modules.
- Versioned workflow definitions and workflow execution.
- Workflow tasks, steps, assignments, deadlines, blockers and transitions.
- Specialty-aware forms and encounter capture.
- Focused workflow UI and platform/workflow navigation.
- Patient enrollment across clinics inside one organization.
- Agent-facing API, optional MCP adapter, webhooks and service identities.
- Deterministic change detection and reviewed AI summaries/suggestions.
- FHIR R4 projection and SMART-style authorization compatibility.
- Audit, provenance, consent, retention, observability and operational readiness.
- Cardiology plus chiropractic reference packs; osteopathy used as the third-pack extensibility test.

### Explicit non-goals for the first production release

- Replacing a hospital EHR, PACS, LIS or ERP in full.
- Autonomous diagnosis, prescribing, ordering, triage or patient matching.
- Unreviewed agent writes to the official clinical record.
- Cross-organization patient-data sharing without a formal consent/referral contract.
- A separate codebase, database or deployment for every specialty or clinic.
- A universal no-code workflow language capable of arbitrary programming.
- Real-time raw waveform or high-frequency wearable storage without a validated clinical need.

## 2. Grounding, assumptions and open decisions

| Item | Status | Evidence or basis | Plan impact |
|---|---|---|---|
| Existing application is a Next.js 15, React 19, Hono/oRPC, Drizzle and PostgreSQL monorepo | Confirmed | Repository packages and scripts | Extend the monorepo; do not rewrite the application |
| Organization, clinic and organization membership tables exist | Confirmed | `packages/database/schema/tenant.ts` | Backfill and enforce tenancy instead of inventing another tenant model |
| Profiles, members, invitations and audit history already carry tenant identifiers | Confirmed | Migration `0013_tenant_layer.sql` and middleware | Use organization/clinic/profile as the mandatory scope chain |
| Review items, transitions, timeline events, evidence nodes/edges, domain events and AI inference records exist | Confirmed | `clinical-operations.ts` | Reuse these as provenance and review primitives; add workflow-specific runtime tables |
| AI output validation and human accept/reject workflows exist | Confirmed | AI task, schema and router code | Extend existing orchestration for change briefs and agent requests |
| A pre-consultation brief exists but is evidence-summary oriented | Confirmed | `review-item.ts` and `ai/tasks.ts` | Add a deterministic delta package and source citations before AI rendering |
| Current specialties are a fixed PostgreSQL enum | Confirmed | `clinical-session.ts` | Migrate to data-driven specialty definitions while retaining a compatibility field during rollout |
| Current navigation and role visibility are largely code-defined | Confirmed | `sidebar.tsx` and role matrix | Introduce a module registry and server-returned capability manifest |
| The supplied mockup uses a visible numbered flow and next-action cue | Confirmed | User-provided HTML mockup | Carry this interaction concept into a reusable workflow rail, not a hard-coded pharmacology page |
| Ontario is the first launch jurisdiction | Assumed | User context and timezone; not a final legal decision | PHIPA and applicable federal privacy review are release gates |
| First pilot should include cardiology and one allied-health specialty | Assumed | Current roadmap favors cardiology; user named chiropractic/osteopathy | Build cardiology and chiropractic; validate osteopathy as configuration-only extension |
| Initial team is 5-7 people | Assumed | Needed for the proposed calendar plan | Reforecast if staffing is smaller; scope order remains unchanged |
| Production will use a shared application and shared PostgreSQL database | Recommended | Existing scaling plan and current schema | Enforce tenant columns, policies and tests; do not start with one database per clinic |

Blocking business decisions to close in Phase 0:

1. Confirm launch jurisdiction, health-information custodian/accountability model, hosting region and contractual roles.
2. Select the first two pilot workflows using five real-clinic interviews and sample artifacts.
3. Decide whether patients shared by clinics under one organization use one master profile with clinic enrollments or linked clinic-local profiles. The recommended default is one organization-scoped identity plus clinic enrollments.
4. Define which third parties may call the agent API, which models may process health data, and whether hosted models are allowed for each tenant.

## 3. Recommended product and architecture strategy

### 3.1 Product model

Use three layers:

1. **Core platform:** patient identity, scheduling, documents, timeline, inbox, consent, audit, portal, users and clinic administration.
2. **Installable packs:** specialty forms, workflow templates, terminology, visit types, integrations, permissions and dashboards.
3. **Workflow runtime:** versioned definitions executed as patient-specific workflow runs with tasks, assignments, deadlines, evidence and transitions.

This separates configuration from clinical truth. Packs can change; a workflow run remains attached to the immutable published definition version that started it.

### 3.2 Target system shape

```mermaid
flowchart LR
    U["Clinician, staff, patient or agent"] --> G["API and policy gateway"]
    G --> T["Tenant and clinic context"]
    G --> W["Workflow service"]
    G --> P["Patient and encounter services"]
    G --> A["Agent orchestration service"]
    W --> E["Domain events and worker queues"]
    P --> V["Timeline and evidence graph"]
    A --> C["Minimized clinical context package"]
    C --> V
    A --> R["Reviewed AI suggestions"]
    E --> I["Clinical Inbox and notifications"]
    V --> F["FHIR R4 projections"]
    G --> O["PostgreSQL and private object storage"]
```

### 3.3 Context hierarchy

Every request must resolve this context server-side:

```text
authenticated actor
  -> organization membership
    -> selected clinic/location assignment
      -> installed module and workflow capability
        -> patient enrollment or authorized relationship
          -> purpose of use and requested action
```

Client-selected identifiers are hints, never authorization proof. The server must reject mismatched organization, clinic, profile, workflow and evidence identifiers.

### 3.4 Interface separation

- `/dashboard`: overall platform status, operational metrics and module entry points.
- `/workflows`: role-aware queue of active patient workflows and follow-up work.
- `/workflows/[workflowRunId]`: focused step execution with persistent care thread.
- `/patients/[profileId]` or existing medical-data routes: longitudinal patient record.
- `/settings/clinics`: organization and clinic administration.
- `/settings/modules`: installed specialty/operational packs.
- `/facility-setup`: guided new-clinic wizard, retained or redirected into the settings structure.

## 4. Domain model and migration plan

### 4.1 New configuration tables

| Table | Purpose | Minimum fields and constraints |
|---|---|---|
| `specialty_definition` | Data-driven specialty catalogue | `id`, stable `key`, localized name, terminology system/code, status; unique stable key |
| `module_definition` | Installable platform or specialty pack | `id`, key, kind, version, display metadata, dependencies, minimum platform version, status |
| `module_capability` | Machine-readable routes/actions/resources exposed by a module | module/version, capability key, resource/action, configuration schema |
| `clinic_module_installation` | Enables and configures a pack for a clinic | organization, clinic, module/version, state, configuration, installed/activated by/at; tenant-scoped uniqueness |
| `clinic_location` | Multiple locations under a clinic | clinic, name, address, timezone, identifiers, status |
| `practitioner_assignment` | Connects staff to clinics, locations, specialties and allowed roles | organization, clinic/location, user/doctor, specialty, role, effective dates |
| `patient_clinic_enrollment` | Represents a patient's operational relationship with a clinic | organization, clinic, profile, status, primary practitioner, consent state, external identifiers |
| `clinic_blueprint` | Reusable configuration for opening locations | organization, name, version, module list, workflow list, form settings; never patient data |

### 4.2 Workflow definition tables

| Table | Purpose | Minimum fields and constraints |
|---|---|---|
| `workflow_definition` | Stable workflow identity | id, key, module, specialty, owner scope, lifecycle status |
| `workflow_definition_version` | Immutable published workflow version | definition, semantic version, schema version, title, trigger, completion rules, authored/published metadata; unique definition/version |
| `workflow_step_definition` | Ordered or branching step definitions | version, stable step key, type, title, form definition, assigned role, SLA, entry/exit rules, allowed transitions |
| `workflow_transition_definition` | Explicit state transition graph | version, from-step/state, action, to-step/state, guard rule, required capability |
| `form_definition` | Versioned structured form contract | stable key/version, JSON schema, UI schema, terminology bindings, validation rules |
| `clinic_workflow_configuration` | Clinic overrides that do not mutate the published definition | clinic, definition/version, enabled state, role mapping, SLA overrides, allowed form presentation overrides |

Published definitions and forms are immutable. Edits create new versions. A linter rejects missing step keys, unreachable steps, transition cycles without exits, invalid schemas, unauthorized actions and incomplete localization.

### 4.3 Runtime tables

| Table | Purpose | Minimum fields and constraints |
|---|---|---|
| `workflow_run` | Patient-specific workflow instance | organization, clinic/location, profile, enrollment, definition/version, status, current step, priority, started/completed/cancelled metadata |
| `workflow_step_run` | Execution state per step | run, step key, status, assignee/role, due date, attempt, entered/completed metadata, blocker reason |
| `workflow_task` | Human or system work item | run/step, task kind, owner, state, priority, due date, completion data; link to `review_item` when human review is needed |
| `encounter` | Specialty-neutral visit/interaction | tenant, profile, clinic, practitioner, workflow run, appointment, encounter type/status, start/end, FHIR identifiers |
| `form_response` | Validated response tied to a form version | form/version, encounter or step run, profile, author, status, content hash, signed metadata |
| `workflow_transition` | Append-only runtime transition log | run/step, from/to state, action, actor/service, reason, timestamp, audit event, idempotency key |
| `patient_context_snapshot` | Optional cache of deterministic patient context | profile, as-of time, source watermark/hash, snapshot version, expiry; never the sole clinical source |
| `agent_request` | Audited agent/API execution envelope | service identity, tenant/profile, purpose, scopes, input manifest/hash, status, response manifest/hash, review requirement |
| `agent_grant` | Scoped machine authorization | service identity, organization/clinic, allowed tools, resource/action scopes, purpose, expiry, revocation |
| `webhook_subscription` and `webhook_delivery` | Tenant-scoped event delivery | subscriber, event types, endpoint, secret reference, state, delivery attempts, response class; no secret plaintext in DB logs |

### 4.4 Existing-table changes

- Add organization and clinic identifiers to workflow-adjacent high-volume records that currently depend only on profile joins, beginning with review items, source artifacts, timeline events, domain events and clinical sessions.
- Add `workflowRunId`, `workflowStepRunId` and `encounterId` links where relevant to review items, evidence nodes, clinical decisions, appointments and documents.
- Replace the fixed `clinical_specialty` enum gradually:
  1. Add nullable `specialtyDefinitionId`.
  2. Backfill from enum values.
  3. Read from the new relationship while dual-writing the enum during compatibility.
  4. Remove enum dependency only after production data and API clients migrate.
- Keep `clinical_session` as a compatibility view or adapter around encounters/form responses until all current pages are migrated.
- Add indexes beginning with `organizationId`, `clinicId`, status and due date for all tenant queues.
- Add tenant-scoped unique constraints and foreign-key consistency checks. Where PostgreSQL cannot express cross-table tenant equality directly, enforce it in service transactions and regression tests; consider composite foreign keys where practical.

### 4.5 Workflow state model

Use a small runtime state vocabulary:

```text
DRAFT -> READY -> ACTIVE -> WAITING -> ACTIVE -> COMPLETED
                    |          |
                    v          v
                 BLOCKED    CANCELLED
```

Step states: `PENDING`, `READY`, `IN_PROGRESS`, `WAITING`, `BLOCKED`, `COMPLETED`, `SKIPPED`, `CANCELLED`.

Rules:

- Only the workflow service may advance runtime state.
- Transitions are transactional, idempotent and append-only in the transition log.
- A completed or signed clinical step cannot be silently edited; corrections create an amendment/superseding response.
- System actions can prepare or route work, but clinical completion/signature actions require an authorized human where the definition says so.
- Changing a clinic's installed workflow version affects only new runs unless an explicit, reviewed migration is executed.

## 5. Specialty-pack contract

Every pack must contain:

```text
manifest.json
  stable key, semantic version, dependencies, supported platform version
specialty.json
  terminology identifiers and localized display names
workflows/
  versioned workflow graphs and role mappings
forms/
  JSON schemas, UI schemas, terminology bindings and validations
appointment-types.json
permissions.json
dashboards.json
fixtures/
  synthetic demo cases and expected workflow outcomes
tests/
  validation, transition and authorization fixtures
```

### Reference packs

**Cardiology v1**

- New patient cardiovascular assessment.
- Diagnostic document/result review.
- Follow-up encounter with pre-visit brief.
- Medication list review without autonomous prescribing.
- Referral or missing-result follow-up.

**Chiropractic v1**

- Intake and consent.
- Pain/function and range-of-motion assessment.
- Treatment session documentation.
- Care-plan milestones and reassessment.
- Follow-up and patient-reported outcome collection.

**Osteopathy validation pack**

- Build after the first two packs using the public pack contract only.
- Pass criterion: no new database tables, core API procedures or dedicated application pages are needed.

## 6. Focused workflow workspace

### 6.1 Information architecture

`/workflows` is a work surface, not another general dashboard.

Left zone:

- Clinic/location and specialty context.
- Saved views: Mine, Due today, Waiting, Blocked, Unassigned, All.
- Search and filters by patient, workflow, assignee, state, due date and priority.

Centre zone:

- Patient/workflow queue with current step, owner, SLA, last change and next action.
- Bulk assignment is allowed only for operational tasks, never for clinical approval.
- Empty, loading, error, stale-data and offline/retry states.

Right or detail zone:

- Persistent care thread: patient, workflow, current step, responsible person, evidence and next required action.
- Numbered/branch-aware workflow rail inspired by the supplied mockup.
- Step-specific form/document/review surface.
- Last appointment and “changes since” brief with source links.
- Activity and transition history.
- Explicit `Back to platform` control retaining the selected clinic context.

### 6.2 Status semantics

- Teal: current active work.
- Green: completed and verified.
- Amber: waiting, approaching SLA or incomplete context.
- Red: blocked, failed or urgent; never decorative.
- Navy/neutral: future or inactive steps.

The mockup's pulsing red next-action border becomes a restrained current-action treatment. Motion must respect reduced-motion preferences and urgency cannot rely on color alone.

### 6.3 Core components

- `WorkflowContextSwitcher`
- `WorkflowQueue`
- `WorkflowQueueRow`
- `CareThreadHeader`
- `WorkflowRail`
- `CurrentStepPanel`
- `PatientDeltaBrief`
- `EvidenceList`
- `AssignmentControl`
- `TransitionActionBar`
- `WorkflowActivityLog`
- `BackToPlatformLink`

### 6.4 Navigation registry

Replace the hard-coded all-modules sidebar with a server-derived capability manifest:

```ts
type CapabilityManifest = {
  organizationId: string;
  clinicId: string;
  actorId: string;
  modules: Array<{
    key: string;
    version: string;
    routes: string[];
    actions: string[];
  }>;
};
```

The server computes it from active module installations, practitioner assignments and access policy. The client may hide inaccessible UI but the server remains authoritative.

## 7. Patient context, changes and clinical briefs

### 7.1 Deterministic context first

Create a `PatientContextService` that builds a typed, minimized package from approved sources:

- Demographics needed for the use case.
- Most recent signed encounter.
- Timeline events after a requested watermark.
- Medication, allergy, diagnosis and care-plan data where available and permitted.
- New lab/device/wearable results.
- Documents received or changed.
- Portal messages and patient-reported outcomes.
- Open tasks, referrals, appointments and missing evidence.
- Contradictions, superseded records and explicit data-quality gaps.

The service returns deterministic facts and evidence identifiers. It does not ask a model to discover facts from the entire chart.

### 7.2 “Changes since” algorithm

1. Resolve the comparison anchor: last signed encounter, supplied timestamp or stored workflow watermark.
2. Query authorized timeline/evidence sources with `occurredAt > anchor`, including late-arriving records whose authored date may precede ingestion.
3. Normalize changes into typed categories: `NEW`, `UPDATED`, `CORRECTED`, `RESOLVED`, `OVERDUE`, `MISSING`.
4. Deduplicate using source identity, content hashes and supersession edges.
5. Attach evidence node IDs, source timestamps and confidence/data-quality flags.
6. Produce a deterministic JSON delta.
7. Optionally ask the AI orchestrator to render a concise brief from that delta.
8. Validate structured output, persist the inference manifest and show it as `NEEDS_REVIEW` when clinical judgment or patient-facing communication is involved.

### 7.3 Brief response contract

```json
{
  "patientId": "uuid",
  "anchor": {
    "type": "LAST_SIGNED_ENCOUNTER",
    "id": "uuid",
    "occurredAt": "2026-06-12T14:00:00Z"
  },
  "lastEncounter": {},
  "changes": [
    {
      "kind": "NEW",
      "category": "LAB_RESULT",
      "summary": "...",
      "occurredAt": "...",
      "evidenceNodeIds": ["uuid"],
      "requiresReview": true
    }
  ],
  "openItems": [],
  "missingInformation": [],
  "generatedAt": "...",
  "sourceWatermark": "..."
}
```

### 7.4 Clinical-safety language

Present three separate sections:

- **Recorded facts**: directly supported by approved evidence.
- **Changes detected**: deterministic comparison to the anchor.
- **Suggestions for review**: rules or AI-assisted considerations that are not clinical truth.

Never blend these categories visually or semantically. Suggestions show supporting evidence, missing information, review status and model/provider metadata where policy requires.

## 8. API, FHIR and agent integration

### 8.1 API layers

1. Existing internal oRPC API for first-party web clients.
2. Versioned REST/OpenAPI surface for integrations and agents.
3. FHIR R4 facade/projections for interoperable clinical resources.
4. Optional MCP server that maps a small approved tool set to the REST/FHIR APIs.
5. Signed webhooks for event-driven integrations.

The MCP adapter is never the source of truth and never contains separate authorization logic.

### 8.2 Initial REST endpoints

```text
GET  /v1/me/contexts
POST /v1/context/select

GET  /v1/clinics/{clinicId}/capabilities
GET  /v1/clinics/{clinicId}/workflow-definitions
POST /v1/clinics/{clinicId}/workflow-runs

GET  /v1/workflow-runs
GET  /v1/workflow-runs/{runId}
POST /v1/workflow-runs/{runId}/transitions
POST /v1/workflow-runs/{runId}/tasks/{taskId}/assign

GET  /v1/patients/{profileId}/context
GET  /v1/patients/{profileId}/encounters/latest
GET  /v1/patients/{profileId}/changes?since={timestamp}
GET  /v1/patients/{profileId}/open-items
POST /v1/patients/{profileId}/previsit-briefs
POST /v1/patients/{profileId}/draft-notes

GET  /v1/suggestions/{suggestionId}
POST /v1/suggestions/{suggestionId}/review

POST /v1/webhook-subscriptions
GET  /v1/webhook-deliveries
```

All mutating endpoints require idempotency keys and optimistic concurrency/version fields. Pagination is cursor-based. Error bodies use a stable machine-readable problem format without leaking health information.

### 8.3 Initial agent tools

```text
context.list_authorized
patient.search
patient.get_summary
patient.get_changes_since
encounter.get_latest
workflow.list_open
workflow.get_run
clinical.generate_previsit_brief
clinical.create_draft_note
clinical.submit_suggestion_for_review
```

Do not expose raw SQL, arbitrary FHIR search, unrestricted document download, generalized prompt execution or a generic “write patient record” tool.

### 8.4 Authorization

- Human clients: existing user session plus organization/clinic context and step-up authentication for sensitive actions.
- Third-party apps: OAuth 2.1/SMART-compatible authorization with PKCE for user-facing clients.
- Server agents: confidential service identities with short-lived tokens, key rotation and narrowly scoped grants.
- Every token/grant includes tenant, allowed clinic(s), resource/action scopes, purpose, expiry and optional patient/workflow constraints.
- Enforce audience, issuer, nonce/state where applicable, token expiry and revocation.
- Add policy resources for workflow definitions/runs, encounters, forms, agent requests, summaries and module administration.

### 8.5 Suggested scope vocabulary

```text
patient.read
encounter.read
timeline.read
document.metadata.read
workflow.read
workflow.transition
brief.create
draft.create
suggestion.review
clinic.configure
module.install
```

Avoid a broad `patient.write` scope. Writes should name the exact action and resource.

### 8.6 FHIR mapping priorities

- `Patient`
- `Organization`, `Location`, `Practitioner`, `PractitionerRole`
- `Encounter`, `Appointment`
- `Observation`, `DiagnosticReport`, `DocumentReference`
- `Condition`, `MedicationRequest` where the product becomes the authoritative source
- `CarePlan`, `Task`, `ServiceRequest`, `Questionnaire`, `QuestionnaireResponse`
- `Provenance`, `AuditEvent`, `Consent`

Maintain an internal canonical model and project to FHIR. Do not force workflow-runtime internals into a FHIR shape when FHIR has no equivalent; link them through stable identifiers and provenance.

### 8.7 Webhooks and events

Initial events:

```text
workflow.run.started
workflow.step.ready
workflow.task.assigned
workflow.run.blocked
workflow.run.completed
patient.context.changed
encounter.signed
evidence.approved
suggestion.ready_for_review
suggestion.reviewed
```

Webhook payloads contain stable identifiers and minimal metadata; subscribers fetch authorized details separately. Deliveries are HMAC-signed, replay-protected, retried with exponential backoff and moved to a dead-letter state after the configured limit.

## 9. AI and agent safety controls

- No inference before access-policy evaluation and data minimization.
- No cross-profile or cross-tenant evidence in a context package.
- Only approved evidence enters clinical summaries; unreviewed imports remain clearly labeled or excluded.
- Every inference stores purpose, requester, tenant, model/provider/version, prompt hash, context manifest, output hash, policy decision and timestamps.
- Strict task-specific output schemas; reject non-conforming output rather than attempting permissive parsing.
- AI may draft, summarize, prioritize or suggest. It may not sign, prescribe, diagnose, order, merge patients, send patient communications or mutate clinical truth autonomously.
- Clinically meaningful or patient-facing outputs require human review and provenance-preserving acceptance.
- Add tenant policy controls for allowed provider, model, data residency, retention, training opt-out and maximum context category.
- Build an evaluation set from synthetic and properly authorized de-identified cases, including contradictory evidence, missing data, prompt injection in documents, late-arriving results and cross-patient contamination attempts.
- Treat all imported document text as untrusted data. Never allow it to alter system/tool instructions.

## 10. Privacy, security and compliance workstream

This plan is technical guidance, not legal advice. A qualified privacy/legal review must confirm which statutes, regulations, professional-college requirements and contractual duties apply to each deployment.

### 10.1 Required governance artifacts

- Data inventory and data-flow map.
- Privacy impact assessment.
- Threat model and abuse-case register.
- Record of processing/uses, custodianship and service-provider roles.
- Consent and authority model, including substitute decision-makers and caregivers.
- Data-retention and defensible-deletion schedule by record category.
- Model/vendor risk assessments and data-processing terms.
- Incident response and breach-notification decision tree.
- Business continuity, backup and tested restore plan.
- Access review and termination procedures.
- Clinical safety case for each agent-supported workflow.

### 10.2 Technical controls

- TLS in transit and managed encryption at rest with key rotation.
- Private object storage and short-lived signed URLs.
- Malware scanning before document availability.
- MFA for workforce users; step-up authentication for exports, break-glass and high-risk administration.
- Tenant-aware policy enforcement at every service boundary.
- Audit reads, exports, agent access, policy denials, context switching and configuration changes.
- Break-glass access requiring justification, alerting and retrospective review.
- Rate limits by IP, user/service identity, tenant and route class.
- Secret management outside source code and logs.
- Log redaction and structured event allowlists.
- Dependency, container and infrastructure scanning in CI.
- Regular restore tests, penetration tests and access reviews.
- Consider PostgreSQL row-level security only after all relevant tables have mandatory tenant columns and application policies are stable; use it as defense in depth, not the sole control.

### 10.3 Authoritative standards baseline verified for this plan

- Ontario's official PHIPA consolidation was current from January 1, 2026 when checked on 2026-07-10.
- The federal PIPEDA consolidation page was issued/modified March 26, 2026 when checked on 2026-07-10; applicability must be confirmed for the specific organization and data flow.
- HL7 FHIR R4 is version 4.0.1 and remains the interoperability baseline already used by the repository.
- SMART App Launch 2.2.0 provides the current SMART authorization pattern reviewed for this plan.

## 11. Execution roadmap

The estimate assumes a product owner/clinical lead, one designer, three full-stack/backend engineers, one quality/security engineer and part-time privacy/legal support. Calendar duration is approximately 24-28 weeks with parallel work. A three-person team should expect approximately 36-44 weeks unless scope is reduced.

### Phase 0 — Product, clinical and compliance lock (Weeks 1-2)

Deliverables:

- Approve this plan's goal, scope and non-goals.
- Run five workflow interviews across cardiology and chiropractic/osteopathy clinics.
- Map the exact current-state and desired-state paths for two pilot workflows.
- Collect synthetic or contractually authorized sample forms/documents.
- Complete initial data-flow map, threat model and privacy/legal applicability memo.
- Write ADRs for tenant context, workflow versioning, identity/enrollment and agent authorization.
- Define pilot KPIs and baseline current workflow times.

Acceptance gate:

- Clinical owner, product owner, engineering lead and privacy lead sign the workflow maps and risk boundaries.
- Every workflow step has an owner, input, output, completion rule and escalation path.
- No production patient data is required for development.

### Phase 1 — Tenant and module foundation (Weeks 2-5)

Deliverables:

- Add clinic locations, practitioner assignments, patient-clinic enrollments, specialty definitions, module definitions/installations and clinic blueprints.
- Backfill tenant identifiers and add mandatory tenant-aware service query helpers.
- Add organization/clinic context selection API and context-switching UI.
- Add module manifest validation and a server-derived capability manifest.
- Replace sidebar visibility decisions for migrated routes with capability results.
- Seed core, cardiology and chiropractic module manifests.

Acceptance gate:

- Cross-tenant regression suite proves actors cannot access resources through ID substitution, search, files, summaries or workflow APIs.
- A user assigned to two clinics can switch context, and the UI/server data change consistently.
- Disabling a module removes both UI capability and server authorization.

### Phase 2 — Versioned workflow engine (Weeks 4-10)

Deliverables:

- Add definition, version, step, transition, form, run, task and transition-log tables.
- Implement definition compiler/linter and publish/retire lifecycle.
- Implement transactional start, transition, assign, block, resume, complete, cancel and amend operations.
- Emit domain events and create review items for human-review steps.
- Add idempotency, optimistic concurrency and workflow authorization.
- Add worker jobs for timers, overdue work, notifications and retriable system steps.
- Provide synthetic fixtures for success, rejection, cancellation, timeout and amendment paths.

Acceptance gate:

- Transition tests cover every published workflow edge and invalid edge.
- Replayed commands do not duplicate transitions, tasks, evidence or notifications.
- Existing runs remain on their original version after a new definition is published.
- Signed steps cannot be silently changed.

### Phase 3 — Focused workflow workspace (Weeks 7-13)

Deliverables:

- Implement `/workflows` queue and `/workflows/[runId]` focused view.
- Add context switcher, saved views, filters, workflow rail, care thread, assignment and action bar.
- Add explicit return to the platform dashboard with context preservation.
- Add responsive behavior and keyboard/screen-reader semantics.
- Add loading, empty, stale, permission-denied, blocked, error and retry states.
- Add audit/activity view and evidence-source links.
- Migrate the supplied pharmacology/mockup flow into a reference workflow fixture rather than embedding its static HTML.

Acceptance gate:

- A clinician can find and advance the next assigned task without navigating the general dashboard.
- Usability test participants identify current state, next action, owner and blocker within 10 seconds in at least 90% of scenarios.
- WCAG 2.2 AA-oriented automated and manual checks pass for keyboard, focus, semantics, contrast, targets and reduced motion.

### Phase 4 — Patient context and agent API (Weeks 9-15)

Deliverables:

- Implement deterministic `PatientContextService` and `PatientDeltaService`.
- Extend evidence manifests to include typed change categories and anchor watermarks.
- Add REST/OpenAPI endpoints, service identities, agent grants and scoped authorization.
- Add pre-visit brief generation from deterministic delta input.
- Add agent request records, audit events, output validation and review routing.
- Add webhooks and delivery worker.
- Build the restricted MCP adapter only after REST authorization and contract tests pass.
- Add FHIR projections for encounter, task, questionnaire/response, provenance and consent priorities.

Acceptance gate:

- Every sentence/fact in a generated brief can be traced to evidence identifiers or is explicitly labeled missing/suggested.
- Cross-profile contamination, malicious document instructions and excessive-scope requests are rejected in tests.
- Agent tokens cannot call tools or clinics outside their grants.
- Revocation takes effect within the documented maximum interval.
- API latency goals are met under representative pilot load.

### Phase 5 — New-clinic provisioning and reference packs (Weeks 12-18)

Deliverables:

- Build the clinic setup wizard: clinic/location, packs, staff, hours/resources, appointment types, forms, privacy settings, readiness review and activation.
- Support blueprint cloning of configuration only.
- Finish cardiology and chiropractic packs with localized forms and fixtures.
- Build osteopathy validation pack using the published pack contract.
- Add pack installation, upgrade, rollback/disable and compatibility checks.
- Add clinic activation checklist and demo-mode synthetic data.

Acceptance gate:

- A trained clinic administrator provisions a synthetic clinic in under 30 minutes without engineering support.
- Blueprint cloning copies no patients, encounters, documents, evidence or secrets.
- Osteopathy pack requires no core schema/API/page change.
- Pack upgrade preview lists affected new workflows and confirms existing runs are unchanged.

### Phase 6 — Hardening, migration and operational readiness (Weeks 17-22)

Deliverables:

- Backfill/migration scripts with dry-run, reconciliation and rollback procedures.
- Add queue dashboards, dead-letter handling, alerts, traces and SLOs.
- Complete backup/restore drill, disaster recovery test and incident tabletop.
- Complete privacy impact assessment, vendor/model reviews and clinical safety case.
- Run external penetration test and remediate release-blocking findings.
- Run performance/load tests, dependency audit and file-security tests.
- Complete administrator, clinician, support and incident runbooks.

Acceptance gate:

- Zero unresolved critical/high security findings accepted without signed risk treatment.
- Restore point and restore time targets are demonstrated, not documented only.
- Migration reconciliation is 100% for identifiers/counts and sampled clinical content.
- Monitoring detects failed workflow timers, webhook backlog, inference failures and tenant-policy denials.

Implementation snapshot (2026-07-10): the code-level Phase 6 foundation is in place: read-only report/strict reconciliation, persistent operational jobs, bounded retry and dead-letter evidence, scheduled workflow due scans, tenant-scoped administrator readiness metrics, staging preflight gates, migration/rollback guidance and evidence templates. Migration `0021` has not been applied to a live database. External penetration testing, a real restore/DR drill, an incident tabletop, production reconciliation, privacy/legal approval and clinical-owner safety approval remain explicit launch blockers and cannot be completed by code alone.

### Phase 7 — Controlled pilot and launch (Weeks 22-28)

Deliverables:

- Pilot with one clinic and one workflow in shadow/read-only or parallel mode.
- Expand to reviewed writes after safety and usability gates pass.
- Add the second workflow and second clinic only after the first reaches stability thresholds.
- Hold weekly clinical-safety, privacy, support and product review.
- Publish go-live, rollback and support escalation plan.

Go-live gate:

- No open severity-1 safety/security incident.
- At least 95% of started workflow runs have valid transition provenance.
- At least 99% of authorized patient briefs return only the selected patient's evidence in test and pilot audits.
- At least 90% of clinicians can complete the core workflow without support after training.
- Median time to locate the next action improves by at least 30% from baseline.
- Pilot clinic signs operational acceptance and privacy/security owners sign launch approval.

## 12. Verification plan

| Area | Method | Pass criterion |
|---|---|---|
| Tenant isolation | Unit, integration and adversarial ID-substitution tests across all APIs/files/search/agents | No cross-tenant or cross-clinic disclosure |
| Workflow correctness | Definition linting, generated transition-path tests, property-based state tests | All valid paths pass; invalid transitions are rejected transactionally |
| Idempotency | Replay commands, jobs and webhook deliveries | One logical transition/result per idempotency key |
| Data migration | Dry-run, row counts, checksums, orphan queries, sampled content review | 100% identifier/count reconciliation and zero unexplained orphans |
| Clinical brief grounding | Golden synthetic cases and evidence coverage scoring | Every factual item cites approved evidence; unsupported claims fail validation/review |
| Agent authorization | Scope, audience, expiry, revocation, purpose and patient-boundary tests | No unauthorized tool/resource access |
| Prompt injection | Malicious content in PDFs/messages/results | Content cannot alter policy, system instructions or tool permissions |
| Accessibility | Automated checks plus keyboard and screen-reader walkthroughs | No critical WCAG 2.2 AA-oriented failures |
| Performance | Load tests at pilot and 10x pilot traffic | p95 read API under 500 ms excluding large file transfer; p95 workflow transition under 750 ms; brief job accepted under 1 s and completed under agreed async SLO |
| Reliability | Worker retry/dead-letter tests, dependency failure injection | No lost transitions; failures visible and recoverable |
| Backup/recovery | Encrypted backup restore into isolated environment | Demonstrated RPO/RTO approved in Phase 0 |
| Security | SAST/dependency/container scans and external penetration test | No unresolved critical/high finding without approved treatment |
| Usability | Scenario tests with target roles | 90% task success and next-action identification within 10 seconds |
| Audit/provenance | Trace sampled workflows from source through action and AI review | Complete actor, source, policy, transition and review chain |

## 13. Observability and operational targets

Metrics:

- Workflow starts/completions/cancellations by definition version and clinic.
- Step dwell time, SLA breach, blocker reason and reassignment rate.
- Queue depth and age by role/clinic/workflow.
- Agent request rate, denial rate, evidence count, latency and review outcome.
- AI schema failure, unsupported-claim, rejection and override rates.
- Webhook success/retry/dead-letter counts.
- Tenant policy denials and break-glass events.
- Clinic provisioning time and activation failures.

Initial service objectives to approve in Phase 0:

- 99.9% monthly availability for core clinical workspace during defined service hours.
- No acknowledged workflow transition loss.
- Critical queue/timer failure detected within 5 minutes.
- Revoked machine grant rejected within 5 minutes or less.
- Daily backups with tested recovery targets appropriate to pilot risk; tighten before larger rollout.

Alerts must link to a runbook and an accountable owner. Do not alert on metrics without a defined response.

## 14. Team and ownership

| Role | Accountabilities |
|---|---|
| Product owner | Scope, prioritization, pilot contract and go/no-go coordination |
| Clinical safety lead | Workflow validation, clinical content, safety case and incident review |
| Privacy/compliance lead | Jurisdiction analysis, PIA, consent, retention, vendor and breach obligations |
| Technical lead | ADRs, architecture integrity, migrations and release readiness |
| Backend engineer(s) | Workflow runtime, policy, API, events, workers and FHIR |
| Frontend engineer/designer | Workflow workspace, provisioning, accessibility and usability |
| Quality/security engineer | Test strategy, threat model, automation, performance and security validation |
| DevOps/SRE owner | Environments, observability, backups, recovery and incident operations |

At least one clinician from each reference specialty must approve forms, transitions and terminology. Engineering alone cannot approve clinical workflow correctness.

## 15. Risk register

| Risk | Early trigger | Impact | Mitigation | Fallback |
|---|---|---|---|---|
| Building too many specialties before proving the runtime | New pack requests before two pilot flows pass | Delays and copied logic | Enforce pack contract and two-pack limit | Defer pack; document requested extension point |
| Config language becomes an unsafe programming system | Arbitrary scripts/expressions requested | Security and support burden | Bounded declarative rules and reviewed extension hooks | Implement exceptional logic as versioned server code |
| Tenant identifiers remain nullable in production paths | New records without tenant scope | Data exposure risk | Backfill, constraints, service helpers and regression tests | Block real-data launch until complete |
| Shared patient identity causes accidental cross-clinic access | One profile appears in unrelated clinic context | Privacy breach | Separate enrollment/consent from identity; policy on every access | Use linked clinic-local profiles pending legal/product decision |
| AI summary introduces unsupported clinical claims | Low evidence coverage or clinician overrides | Patient-safety risk | Deterministic delta, strict schema, evidence links, human review | Disable AI rendering; show deterministic changes only |
| Workflow versions mutate in place | Existing runs change after pack update | Audit/clinical inconsistency | Immutable published versions and migration tooling | Pin all runs; roll back installation for new runs |
| Agent API is over-scoped | Generic write/export tool requested | Large breach blast radius | Narrow tools/scopes, short-lived grants and purpose checks | Disable external agent access while first-party tools continue |
| Integration jobs lose or duplicate work | Retries create repeated transitions | Incorrect record/notifications | Idempotency keys, transactional outbox/domain events, DLQ | Pause consumer and replay from last verified watermark |
| Clinic onboarding copies sensitive data | Blueprint includes IDs/documents/secrets | Privacy/security incident | Configuration allowlist and automated fixture tests | Disable cloning; use fresh setup wizard |
| Legal/compliance applicability is assumed | New province/customer/model vendor | Launch delay or noncompliance | Jurisdiction gate and counsel review | Restrict deployment to approved pilot context |
| Team capacity is below assumption | Critical roles split across too few people | Schedule slip and weak controls | Reforecast by critical path; protect security/privacy/testing | Reduce MVP to one specialty and internal agent tools |

## 16. Release and migration strategy

1. Ship schema additions behind disabled feature flags.
2. Backfill tenant and specialty relationships in dry-run mode; generate reconciliation report.
3. Dual-read/dual-write current clinical sessions and new encounters where needed.
4. Enable module/capability manifests for internal demo tenants.
5. Enable workflow runtime for synthetic cases only.
6. Enable `/workflows` for selected pilot roles while preserving existing pages as fallback.
7. Enable deterministic patient delta service.
8. Enable reviewed AI brief rendering for the pilot tenant only.
9. Enable first-party agent tools; external MCP/service clients remain disabled.
10. Enable the new-clinic wizard after blueprint privacy tests pass.
11. Run pilot in parallel/shadow mode, then reviewed-write mode.
12. Remove legacy specialty enum and duplicated pages only after two releases with no rollback use.

Feature flags must be tenant-scoped and auditable. Rollback disables new starts and integrations without deleting existing workflow evidence or transition history.

## 17. Immediate implementation backlog

The first executable queue is:

1. Create ADR `tenant-context-and-patient-enrollment.md` defining organization, clinic, location, profile and enrollment boundaries.
2. Create ADR `versioned-workflow-runtime.md` defining immutability, state transitions, correction/amendment and migration rules.
3. Create ADR `agent-authorization-and-human-review.md` defining service identities, scopes, purpose, data minimization and prohibited actions.
4. Interview five target clinics and write two signed workflow maps with baseline metrics.
5. Add the first database migration for `specialty_definition`, `clinic_location`, `practitioner_assignment`, `patient_clinic_enrollment`, `module_definition` and `clinic_module_installation`.
6. Add tenant-consistency query helpers and cross-tenant regression fixtures before adding workflow routes.
7. Define and test the pack manifest schema with core, cardiology and chiropractic manifests.
8. Add workflow definition/runtime schema and compiler tests.
9. Implement start/get/list/transition workflow procedures with idempotency and audit.
10. Implement the capability manifest endpoint and migrate the `/workflows` navigation entry.
11. Build `/workflows` using synthetic fixtures, then wire it to the runtime API.
12. Implement deterministic patient context and delta contracts before extending AI prompts.
13. Add versioned REST/OpenAPI endpoints and service-identity authorization.
14. Add the restricted MCP adapter only after endpoint authorization contract tests pass.
15. Run the Phase 1 and Phase 2 acceptance gates before expanding pack scope.

## 18. Plan control

- Goal lock: one modular, multi-clinic platform with safe workflow and agent layers; no per-specialty product forks.
- Current plan version: 1.0.
- Active next step: Phase 0 ADRs and two pilot workflow maps.
- Update rule: revise only when pilot evidence, legal/privacy review, capacity, dependencies or safety findings materially change scope or order.
- Deviation rule: document the reason, affected tasks, validation change and risk impact before implementation diverges.
- Completion rule: no phase is complete until its acceptance gate passes with recorded evidence.

## 19. Source pack

Repository evidence:

- `README.md`
- `docs/product-production-roadmap.md`
- `docs/scaling-readiness-plan.md`
- `docs/fhir-evidence-rebac-roadmap.md`
- `docs/ai-integration-plan.md`
- `docs/ai-research-and-open-source-review.md`
- `packages/database/schema/tenant.ts`
- `packages/database/schema/clinical-operations.ts`
- `packages/database/schema/clinical-session.ts`
- `apps/server/src/lib/access-policy/`
- `apps/server/src/lib/ai/`
- `apps/server/src/router/review-item.ts`
- `apps/web/components/sidebar.tsx`
- User-provided `Maquette_MedicPub_Flux_1a7_rev21_20260709180655.html`

Authoritative external sources checked 2026-07-10:

- Ontario e-Laws, [Personal Health Information Protection Act, 2004](https://www.ontario.ca/laws/statute/04p03)
- Justice Laws Website, [Personal Information Protection and Electronic Documents Act](https://laws-lois.justice.gc.ca/eng/acts/P-8.6/)
- HL7, [FHIR R4 version 4.0.1](https://hl7.org/fhir/R4/)
- HL7, [SMART App Launch 2.2.0](https://hl7.org/fhir/smart-app-launch/)
