# ADR 0002: Immutable, Versioned Workflow Runtime

- Status: Accepted
- Date: 2026-07-10
- Decision owners: Clinical safety, product, engineering
- Plan: `docs/modular-workflow-agent-platform-plan.md`

## Context

Medic.pub needs configurable workflows for cardiology, chiropractic, osteopathy and other specialties. Clinical workflows change over time, but an encounter or task must remain explainable according to the definition that governed it when it occurred.

Embedding each specialty as dedicated pages would duplicate logic and make upgrades inconsistent. Allowing published definitions to mutate would weaken auditability and could silently change active patient care paths.

## Decision

1. A workflow has a stable `workflow_definition` identity and immutable published `workflow_definition_version` records.
2. Steps, transitions, forms and completion rules are version-bound.
3. A `workflow_run` pins one published definition version for its lifetime.
4. Editing a published definition creates a new version. Existing runs do not migrate automatically.
5. Runtime transitions are executed only by the workflow service, inside a transaction, with an idempotency key and append-only transition record.
6. Signed or completed clinical steps are corrected through amendments or superseding responses, never silent replacement.
7. Clinic overrides may change presentation, role mapping or bounded SLA values, but may not mutate the clinical semantics of a published definition version.
8. The configuration language is declarative and bounded. Arbitrary scripts are not accepted in manifests or transition guards.

## Consequences

- Historical workflow behavior remains reproducible.
- Pack upgrades affect new runs by default and need explicit reviewed migration tooling for active runs.
- Definitions need a compiler/linter and semantic-version compatibility rules.
- The runtime can serve many specialties without creating specialty-specific tables or pages.

## Verification

- The definition linter rejects invalid schemas, missing keys, unreachable steps and unauthorized actions.
- Generated tests cover every valid and invalid transition edge.
- Publishing a new version leaves active and completed runs unchanged.
- Replayed commands produce one logical transition and one set of side effects.
