# ADR 0003: Agent Authorization and Human Review

- Status: Accepted
- Date: 2026-07-10
- Decision owners: Privacy, clinical safety, security, engineering
- Plan: `docs/modular-workflow-agent-platform-plan.md`

## Context

Agents should be able to retrieve authorized patient context, summarize the last appointment, explain changes since a defined anchor and prepare draft suggestions. Health information is sensitive, and an agent must not gain authority merely because it can call an API or model.

The repository already supports policy-checked clinical context packages, evidence manifests, inference records, strict output schemas and reviewed AI suggestions. The new agent surface should reuse these controls rather than create a parallel trust path.

## Decision

1. The versioned REST/FHIR API is the source of truth. MCP and other agent adapters are thin clients of that API.
2. Agents use named service identities and short-lived credentials. Each grant specifies organization, allowed clinics, tools, resource/action scopes, purpose, expiry and optional patient/workflow constraints.
3. There is no generic `patient.write`, arbitrary SQL, unrestricted FHIR search, arbitrary prompt or unrestricted document-download tool.
4. Every request is policy-evaluated and audited with requester, purpose, tenant, patient, input manifest/hash, output manifest/hash and review requirement.
5. Deterministic services identify recorded facts and changes. Models may render, summarize or suggest only from the minimized approved context package.
6. Agents cannot sign, diagnose, prescribe, order, merge patients, publish patient-facing text or mutate clinical truth autonomously.
7. Clinically meaningful or patient-facing output is stored as a suggestion requiring an authorized human review. Acceptance preserves evidence provenance.
8. Imported text is untrusted data and cannot alter system instructions, authorization or available tools.

## Consequences

- Agent integrations have a smaller, explainable blast radius.
- API scopes and policy resources must expand before MCP is enabled.
- Some workflows remain slower because human review is intentionally required.
- Deterministic change computation must precede AI brief generation.

## Verification

- Scope, audience, expiry, revocation, tenant, clinic, purpose and patient-boundary tests cover every agent tool.
- Prompt-injection fixtures in documents, messages and results cannot alter tool permissions or policy.
- Every factual brief item links to approved evidence or is rejected/labeled as missing or suggested.
- Revoked grants stop working inside the documented maximum interval.
