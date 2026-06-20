# AI Integration Plan

Medic.pub should treat AI as permissioned clinical workflow assistance, not as an autonomous clinician. The infrastructure should make every model call traceable to a policy decision, a patient/profile context, evidence nodes, prompt hash, model/provider, output, and human review state.

## Provider Gateway

Supported provider targets:

- OpenRouter for free/low-cost OpenAI-compatible models.
- OpenAI-compatible APIs for OpenAI or compatible private gateways.
- Ollama for local/private model testing.
- Perplexity for research-oriented assistant workflows where enabled by policy.
- Anthropic for Claude-style clinical summarization workflows.

Research and open-source review:

- See [AI Research And Open-Source Review](./ai-research-and-open-source-review.md) for the papers, standards, and GitHub projects guiding the implementation direction.

Implemented server foundation:

- `apps/server/src/lib/ai/gateway.ts` provides a provider-agnostic `runAiCompletion` function.
- `apps/server/src/lib/ai/orchestrator.ts` combines task prompt building, policy-checked inference manifests, provider calls, and strict JSON output parsing.
- `apps/server/src/lib/ai/output-schemas.ts` validates every supported AI task output with strict Zod schemas before storage or display.
- `apps/server/src/lib/ai/context-package.ts` builds minimized `ClinicalContextPackage` payloads from profile, policy decision, evidence nodes, FHIR projections, deterministic facts, and source artifacts.
- OpenRouter, OpenAI, and Perplexity use `/chat/completions`.
- Ollama uses `/api/chat` with `stream: false`.
- Anthropic uses `/v1/messages` and separates system messages from conversation messages.
- The gateway blocks calls unless `AI_FEATURES_ENABLED=true`.
- Provider errors do not include prompt/body content.
- Tests mock `fetch`, so no real API keys or network calls are required.

## Clinical AI Tasks

Implemented prompt builders:

- Clinical Inbox prioritization.
- Document summarization.
- Duplicate detection.
- Patient-match suggestions.
- Stock reorder prediction.
- Pre-consultation brief.
- Patient reminder assistant.
- Wearable trend summaries.
- Diagnosis-support assistant.
- Pseudonymized analytics/export planning.

The prompt builders return JSON-only instructions, a task-specific expected output shape, and evidence manifests derived from `evidence_node` context.

## Safety Rules

- No model call before policy evaluation.
- No cross-profile evidence in a prompt context.
- No autonomous clinical decision.
- No automatic merge/delete/match/diagnosis/order creation from AI output.
- All diagnosis-support, duplicate, patient-match, and reminder outputs require human review before becoming clinical truth or patient-facing text.
- AI outputs should become evidence nodes of type `AI_OUTPUT` only when linked to the input evidence and an inference run.
- Patients should be able to see when AI used their data, what data category was used, and whether a human approved the result.

## Environment Configuration

Server env keys:

- `AI_FEATURES_ENABLED`
- `AI_DEFAULT_PROVIDER`
- `AI_DEFAULT_MODEL`
- `AI_REQUEST_TIMEOUT_MS`
- `OPENROUTER_API_KEY`
- `OPENROUTER_BASE_URL`
- `OPENROUTER_SITE_URL`
- `OPENROUTER_APP_NAME`
- `OPENAI_API_KEY`
- `OPENAI_BASE_URL`
- `OLLAMA_BASE_URL`
- `PERPLEXITY_API_KEY`
- `PERPLEXITY_BASE_URL`
- `ANTHROPIC_API_KEY`
- `ANTHROPIC_BASE_URL`

When AI is enabled, the default provider/model must be configured. Hosted providers require API keys. Ollama can run without an API key because it targets a local server.

## Next Wiring Steps

1. Expand workflow-specific server procedures for:
   - inbox triage suggestions
   - duplicate detection
   - patient-match suggestions
   - pre-consultation briefs
   - wearable trend summaries
2. Add patient-facing transparency UI:
   - AI activity history
   - source evidence categories
   - model/provider label where appropriate
   - human review status
3. Wire device and wearable adapters so imported data creates source artifacts and evidence nodes automatically.
4. Add background workers for slow or high-volume AI jobs instead of running them in request handlers.

## Implemented First Workflow

Clinical Inbox document summaries are now wired end to end:

1. User selects a document item in the Clinical Inbox.
2. User clicks "AI summarize for review".
3. Server confirms document ownership and profile access.
4. Server evaluates the access policy for sensitive document read.
5. Server creates or reuses the source artifact and evidence node for the document.
6. Server builds a `ClinicalContextPackage`.
7. Server calls the configured AI provider through the gateway.
8. Server validates the output with `documentSummaryOutputSchema`.
9. Server persists `ai_inference_run`, `ai_inference_evidence`, and a `NEEDS_REVIEW` `ai_suggestion`.
10. UI displays the generated summary as a suggestion that still needs human review.

`AI_OUTPUT` evidence nodes are intentionally not created during generation. They should be created only by a future explicit clinician approval action.

## Implemented Suggestion Workflows

The backend now exposes reviewed AI suggestion workflows for:

- Clinical Inbox prioritization.
- Document summarization.
- Duplicate document detection.
- Patient-match suggestions for device imports.
- Stock reorder suggestions.
- Pre-consultation briefs.
- Patient reminder drafts.
- Wearable trend summaries.
- Pseudonymized analytics/export planning.

All of these create reviewable `ai_suggestion` records. They do not automatically change patient records, merge duplicates, match patients, send reminders, create stock orders, diagnose, or export analytics.

## Implemented Human Review

AI suggestions can now be accepted or rejected. Rejection only records the review state. Acceptance creates an `AI_OUTPUT` evidence node and `GENERATED_BY_AI` evidence edges from the source inference evidence, preserving provenance.

The Clinical Inbox document-summary card now includes Accept and Reject actions for the generated summary.
