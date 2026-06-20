# AI Research And Open-Source Review

Last reviewed: 2026-06-14

This review translates current research and open-source healthcare infrastructure into practical choices for Medic.pub. The goal is not to chase novelty. The goal is to build AI features that are permissioned, evidence-linked, clinically useful, and realistic for clinics.

## Core Direction

Medic.pub should use AI as a workflow assistant over a structured clinical evidence layer:

```text
FHIR/evidence nodes -> policy engine -> task-specific context package -> model gateway -> JSON output -> human review -> audit/evidence graph
```

The current implementation already points in the right direction:

- `evidence_node` / `evidence_edge`
- `ai_inference_run`
- `ai_inference_evidence`
- `ai_suggestion`
- provider gateway for OpenRouter, OpenAI-compatible APIs, Ollama, Perplexity, and Anthropic
- conservative task prompt builders
- policy-checked inference orchestration

The next engineering work should avoid direct "ask the model over everything" flows. AI should receive minimized, purpose-built context packages that can be traced back to source artifacts.

## Research Findings

### FHIR-Native Summarization

The strongest recent pattern is FHIR-native summarization: retrieve a targeted set of FHIR resources, normalize them into a compact clinical context package, and generate structured summaries constrained to that evidence.

Relevant paper:

- [EHRSummarizer: A Privacy-Aware, FHIR-Native Architecture for Structured Clinical Summarization of Electronic Health Records](https://arxiv.org/abs/2601.01668)

How to apply it:

- Build `ClinicalContextPackage` objects from evidence nodes and FHIR projections.
- Make pre-consultation AI briefs cite evidence node IDs.
- Require output fields like `missingInformation`, `sourceEvidenceIds`, `confidence`, and `needsHumanReview`.
- Prefer local/private inference for sensitive deployments when possible.

### FHIRPath Before Free-Text RAG

For patient-specific questions and dashboards, FHIRPath-style executable retrieval is safer than free-text retrieval when the question can be answered from structured data.

Relevant paper:

- [FHIRPath-QA: Executable Question Answering over FHIR Electronic Health Records](https://arxiv.org/abs/2602.23479)

How to apply it:

- Use deterministic queries for exact facts: appointments, latest result dates, active documents, consent state, medication-like records, wearable windows.
- Use LLMs to draft summaries after deterministic retrieval, not to discover the raw facts.
- Add a future `query_plan` table or metadata object that records generated/approved FHIRPath-like selectors.

### RAG For Clinical Decision Support

RAG is useful when it is evidence-constrained and paired with clinician review. It is risky when used as an unconstrained diagnosis engine.

Relevant papers:

- [FHIR-RAG-MEDS: Integrating HL7 FHIR with Retrieval-Augmented Large Language Models for Enhanced Medical Decision Support](https://arxiv.org/abs/2509.07706)
- [Retrieval-Augmented Framework for LLM-Based Clinical Decision Support](https://arxiv.org/abs/2510.01363)
- [Lightweight Clinical Decision Support System using QLoRA-Fine-Tuned LLMs and Retrieval-Augmented Generation](https://arxiv.org/abs/2505.03406)

How to apply it:

- Keep diagnosis support as `considerations`, `contradictions`, and `questions`, not final diagnosis.
- Store every model output as an `ai_suggestion` until a clinician accepts/rejects it.
- Use small/local models for low-risk summarization and triage; reserve stronger hosted models for complex summaries only when policy allows.

### MCP + FHIR Tooling

The open-source MCP/FHIR direction is useful conceptually: expose FHIR resources as explicit tools instead of dumping large context into prompts.

Relevant paper:

- [Enhancing Clinical Decision Support and EHR Insights through LLMs and the Model Context Protocol: An Open-Source MCP-FHIR Framework](https://arxiv.org/abs/2506.13800)

How to apply it:

- Do not add general agent autonomy yet.
- Build internal "tools" first:
  - `getPatientEvidenceManifest`
  - `getRecentTimelineEvents`
  - `getWearableTrendWindow`
  - `getDocumentExtraction`
  - `getStockRiskWindow`
- Log every tool call inside the AI inference manifest.

### Imaging AI And Human Correction Loops

Radiology AI research supports the idea that AI annotations should be correctable by humans and feed back into review workflows.

Relevant paper:

- [A general-purpose AI assistant embedded in an open-source radiology information system](https://arxiv.org/abs/2303.10338)

How to apply it:

- For DICOM/radiology, start with metadata extraction, preview, duplicate detection, and review queue routing.
- Do not claim diagnostic image interpretation until there is clinical validation.
- Store corrections as review transitions and evidence graph edges.

## Open-Source Projects To Learn From Or Use

### FHIR Backbone

- [Medplum](https://github.com/medplum/medplum): TypeScript healthcare platform with FHIR types, FHIR router, HL7, mock data, React utilities, and server patterns. Strong fit for Medic.pub because the stack is TypeScript.
- [HAPI FHIR](https://github.com/hapifhir/hapi-fhir): mature Java FHIR client/server ecosystem. Best as a reference or optional external FHIR validation/server component, not something to embed in the TypeScript app.
- [FHIR Server for Azure](https://github.com/microsoft/fhir-server): useful architecture reference for FHIR API layers, persistence separation, bulk export, `$convert-data`, RBAC, and compliance concerns.
- [SMART on FHIR client-js](https://github.com/smart-on-fhir/client-js): useful later if Medic.pub needs SMART launch into/from another EHR.

Recommended Medic.pub choice:

- Keep our current local Postgres product schema as source of operational truth.
- Use Medplum/FHIR packages or FHIR type references where they reduce risk.
- Avoid becoming a full FHIR server immediately. Build stable FHIR projections and export/import first.

### DICOM And Imaging

- [dcmjs](https://github.com/dcmjs-org/dcmjs): JavaScript DICOM manipulation, DICOM JSON, and structured report utilities. Good fit for Node-side metadata parsing and evidence extraction.
- [OHIF Viewer](https://github.com/OHIF/Viewers): serious open-source DICOM viewer direction. Use as a reference or possible embedded viewer later.
- [DICOM PS3.18 / DICOMweb](https://dicom.nema.org/medical/dicom/current/output/html/part18.html): standard for QIDO-RS, WADO-RS, STOW-RS, and RESTful DICOM workflows.

Recommended Medic.pub choice:

- Start with DICOM metadata ingestion and preview links.
- Store imaging files in private object storage.
- Create `source_artifact` and `evidence_node` records from DICOM metadata.
- Add DICOMweb/PACS connector support later through an adapter service or local clinic agent.

### Wearables

- [Android Health Connect](https://developer.android.com/health-and-fitness/health-connect): best Android direction; supports health/fitness data and medical records in FHIR format with user permissions.
- [Apple HealthKit](https://developer.apple.com/documentation/healthkit): best iOS direction for user-authorized health data.

Recommended Medic.pub choice:

- Build mobile/import adapters around user consent and device-source attribution.
- Normalize wearable records into daily aggregates first.
- Store raw sync metadata separately from clinical evidence.
- Let patients choose what clinics can see and revoke access.

### Interoperability And Authorization Standards

- [HL7 FHIR](https://www.hl7.org/fhir/): base healthcare data exchange standard.
- [SMART App Launch](https://www.hl7.org/fhir/smart-app-launch/): OAuth-based authorization patterns for FHIR apps.

Recommended Medic.pub choice:

- Keep RBAC/ReBAC/consent as the internal policy engine.
- Use SMART-style scopes later for third-party app access.
- Do not expose broad FHIR APIs until tenant isolation, consent, and audit are production-ready.

## Concrete Architecture Updates For Medic.pub

### 1. Add Clinical Context Packages

Add a server library that converts evidence nodes into task-specific packages:

```text
ClinicalContextPackage
- profileId
- purpose
- generatedAt
- evidenceManifest[]
- fhirResources[]
- deterministicFacts
- missingDomains[]
- policyDecision
```

This becomes the only accepted input to model prompts.

### 2. Add Output Schemas And Validation

Current task prompts describe expected JSON shapes. The next step is runtime validation:

- `inbox_triage_output_schema`
- `document_summary_output_schema`
- `duplicate_detection_output_schema`
- `patient_match_output_schema`
- `wearable_trend_output_schema`
- `diagnosis_support_output_schema`

Use Zod schemas server-side. Reject output that does not validate.

### 3. Add AI Suggestion Persistence

The orchestrator should persist:

- `ai_inference_run`
- `ai_inference_evidence`
- `ai_suggestion`
- optional `evidence_node` of type `AI_OUTPUT` after human approval

No AI result should directly modify patient truth.

### 4. Add Patient AI Transparency

Patient portal should include:

- "AI activity" page
- what kind of data was used
- when it was used
- who requested it
- whether a clinician approved the result
- how to revoke wearable/document sharing consent

### 5. Add Worker-Based AI Jobs

Do not run slow AI work in request handlers. Use background workers for:

- document summaries
- OCR extraction
- duplicate detection
- wearable trend summaries
- stock forecasts
- batch analytics exports

### 6. Add Evaluation Harness

Before real clinical use, build tests around:

- faithfulness to evidence
- omission risk
- temporal correctness
- privacy leakage
- invalid JSON/output shape
- cross-profile evidence rejection
- clinician accept/reject rates

## Recommended Implementation Order

1. Add Zod output schemas for every AI task.
2. Add `ClinicalContextPackage` builder.
3. Persist AI runs and suggestions from the orchestrator.
4. Add one UI workflow: document summary in the Clinical Inbox right pane.
5. Add patient-facing AI transparency page.
6. Add wearable trend summary from already-normalized wearable metrics.
7. Add DICOM metadata import using `dcmjs`.
8. Add SMART/FHIR integration only after core tenant/policy/audit controls are stable.

## Product Guardrail

The product language should stay:

```text
AI-assisted clinical workspace with secure evidence, permissioned context, and human review.
```

Avoid:

```text
AI doctor
automatic diagnosis
fully autonomous clinical assistant
```
