# Prototype Integration Audit

Sources reviewed:

- `Maquette_MedicPub_Flux_1a7_rev21_20260709180655.html`
- `Demo_20260704184710.html`

## External Partner Workflow

| Prototype capability | Medic.pub integration |
|---|---|
| Seven-step access-to-results rail | `precision-pharmacology` specialty pack and `external_pharmacology_request` versioned workflow |
| Partner-facing discovery/request experience | Public `/partner-referral` preview, separated from authenticated clinical work |
| Hospital administration, laboratory, specialist and physician handoffs | Explicit workflow owners and immutable step definitions |
| Receipt, scanning and OCR verification | Technician-owned receipt/OCR review step; existing document/OCR and review primitives |
| Consent and secure access | Consent is a required request stage; production OTP/domain allowlist remains a security-gated backend capability |
| Physician-approved result release | Dedicated physician approval followed by secure release step |
| Auditability | Existing access history, workflow transitions, evidence, and operational job audit state |

## FlexCare

| Prototype capability | Medic.pub integration |
|---|---|
| Installable specialty modules | Shared specialty-pack contract and clinic provisioning wizard |
| Adaptive specialty tabs | FlexCare catalog documents and presents shared record modules; pack manifests remain configuration-driven |
| Guided protocol catalog | Authenticated `/flexcare` catalog linked to versioned workflow runs |
| VAD follow-up | Cardiology pack `vad_follow_up` workflow and complete demo care thread |
| Chronic hemodialysis | Nephrology pack `hemodialysis_session` workflow and complete demo care thread |
| Technician capture and physician validation | Role-owned steps in dialysis and pharmacology workflows |
| Patient trajectory and “since last appointment” | Deterministic patient-context service and evidence-linked workflow presentation |
| Agent access | Scoped identities/grants, audited request manifests, policy denials and context snapshots |
| Role-aware hospital shell | Existing sidebar role matrix, clinic context, patient portal and operational routes |
| Mobile/responsive use | Existing responsive application shell plus responsive FlexCare and partner pages |

## Deliberate Production Gates

The public preview does not send real one-time codes, approve partner domains, accept real patient information, or release clinical results. Those actions require machine authentication, domain governance, consent/legal review, notification delivery, secure-link storage and penetration testing before enablement. Webhook transport and MCP remain fail-closed under the platform plan.
