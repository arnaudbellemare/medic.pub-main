# Logisante / Medic.pub - Algeria Market And Technical Brief

## Purpose

This document turns the current Algeria tender notes into slide-ready material for hospital, semi-public, public tender, and partner discussions.

The positioning should be clear:

- Medic.pub is the clinical and patient workflow platform.
- Logisante is the Algerian deployment, implementation, support, and tender vehicle.
- Odoo is the first planned billing / ERP / HIS integration target where the hospital uses Odoo.
- SAP should be discussed only if a target hospital uses SAP for finance, accounting, procurement, or billing; Medic.pub should not be presented as SAP-dependent.

## Slide 1 - Market Experience And Product Maturity

**Title:** Experience, market position, and implementation maturity

**Key message:** Medic.pub is no longer just a concept. The platform has a working clinical product foundation, a patient portal, role-based access, document workflows, device and wearable data, stock/pharmacy flows, billing planning, and an implementation path for hospitals.

**Slide content:**

- Product stage: working MVP / pilot-ready clinical platform.
- Current scope: patient profiles, documents, clinical inbox, appointments, timeline, prescriptions, lab results, stock/pharmacy, device imports, wearable signals, audit/security, patient portal, billing/Odoo planning.
- Target market: clinics, specialty centers, private hospitals, semi-public hospitals, and public hospital tenders.
- Deployment model: configurable per hospital workflow, department, role, and integration environment.
- Implementation approach: phased deployment, starting with patient identity, documents, appointments, clinical workflows, billing visibility, and Odoo/ERP integration.

**Hospital references / beds:**

Use anonymized wording until legal approval:

- Canada: references and experience can be presented under confidentiality because discussions and implementation details are subject to negotiation and client privacy.
- Algeria: semi-public hospital opportunity; number of beds and hospital identity should be disclosed only when authorized.
- Suggested phrasing: "Experience includes healthcare deployment work in Canada and an Algeria semi-public hospital opportunity under negotiation / implementation confidentiality."

## Slide 2 - Why Some References Stay Confidential

**Title:** Confidentiality during negotiation and implementation

**Key message:** Hospital digital transformation projects often require confidentiality before public communication because they involve patient data, procurement processes, operational workflows, and negotiation terms.

**Slide content:**

- Hospital names, number of beds, integration details, pricing, and go-live planning may be confidential during:
  - procurement and negotiation;
  - technical due diligence;
  - implementation planning;
  - security review;
  - pilot / first deployment.
- Public disclosure should only happen after written approval from the hospital or procurement authority.
- We can still provide non-sensitive evidence:
  - product modules implemented;
  - technical architecture;
  - deployment methodology;
  - security controls;
  - support model;
  - anonymized bed-size range when permitted.

**Suggested note:** "We can disclose exact hospital names and bed counts only where the client or tender authority authorizes it. Until then, references are presented by country, hospital category, project phase, and functional scope."

## Slide 3 - Logisante Algeria Tender Position

**Title:** Logisante as the Algeria implementation and support partner

**Key message:** For Algerian public and semi-public tenders, Logisante can act as a locally grounded Algerian company, with local IT support and deployment capacity.

**Slide content:**

- Logisante: 100% Algerian company positioned for Algerian healthcare tenders.
- Role in Algeria:
  - public tender participation;
  - local implementation;
  - hospital onboarding;
  - user training;
  - first-line IT support;
  - local escalation and maintenance;
  - coordination with Medic.pub product engineering.
- Benefit for hospitals:
  - local presence;
  - Arabic/French operational context;
  - understanding of Algerian public procurement;
  - support team in Algeria;
  - continuity after deployment.

**Positioning sentence:** "Medic.pub provides the healthcare platform; Logisante provides the Algerian implementation, tender participation, and local support capability."

## Slide 4 - Logisante Experience In Canada

**Title:** Experience connected to Canada

**Key message:** Logisante / Medic.pub can present Canadian healthcare technology experience while respecting client confidentiality.

**Slide content:**

- Canadian experience should be positioned around:
  - healthcare software development standards;
  - patient-data security expectations;
  - bilingual healthcare product requirements;
  - clinical workflow product design;
  - deployment and implementation discipline.
- If exact hospital names cannot be disclosed:
  - use "Canadian healthcare experience";
  - use category-level references;
  - mention confidentiality due to negotiation and implementation phase.
- If exact references become authorized:
  - add hospital name;
  - province;
  - number of beds;
  - project phase;
  - modules deployed;
  - go-live date or pilot window.

**Suggested slide note:** "Canadian experience strengthens the implementation method and security posture, while Algeria delivery is supported locally through Logisante."

## Slide 5 - Understanding The Algeria TPA And Insurance Context

**Title:** Understanding TPA, billing, insurance, and reimbursement workflows

**Key message:** The platform should not treat billing as a simple invoice screen. In Algeria, hospital billing can involve patient identity, admissions, coverage eligibility, third-party administrators, insurer validation, payer rules, supporting medical documents, and reimbursement follow-up.

**TPA means:**

- Third Party Administrator.
- A TPA can administer insurance claims between hospital, patient, employer, insurance company, mutual fund, or payer.
- In hospital workflows, TPA logic may include eligibility, pre-authorization, claim package creation, invoice review, rejection handling, reimbursement tracking, and audit.

**Slide content:**

- Medic.pub should understand and model:
  - patient identity and coverage data;
  - admission / encounter / discharge events;
  - procedure and service coding;
  - tariff rules;
  - invoice status;
  - TPA / insurer claim status;
  - supporting documents;
  - approvals, rejections, and resubmissions;
  - audit trail.
- TPA integration should be phased:
  - manual export/import first;
  - structured claim file;
  - API integration where the payer / TPA supports it;
  - reconciliation dashboard.

## Slide 6 - Odoo / HIS / SAP Clarification

**Title:** Integration strategy: Odoo first, SAP only when present

**Key message:** The first planned integration target is Odoo because many organizations use it for ERP, accounting, inventory, purchases, payroll, and sometimes billing workflows. If a hospital uses Odoo as its HIS or billing backbone, Medic.pub integrates with Odoo. If SAP is present, SAP is treated as an external finance / billing / procurement system, not as a requirement.

**Slide content:**

- Medic.pub owns:
  - clinical context;
  - patient portal;
  - medical documents;
  - workflow status;
  - clinical evidence;
  - access and audit logs.
- Odoo owns or can own:
  - invoice ledger;
  - accounting entries;
  - purchase orders;
  - inventory accounting;
  - payroll / HR if enabled;
  - payment status.
- SAP, if present, would own:
  - finance / accounting / procurement / enterprise reporting;
  - only the billing or accounting fields the hospital chooses to synchronize.
- Integration rule:
  - do not replace the hospital's finance system first;
  - connect to it through clean data ownership, sync logs, and reconciliation.

**Suggested wording:** "Medic.pub is not a SAP replacement. Medic.pub is the clinical and patient workflow layer. It can integrate with Odoo first, and with SAP or another billing/ERP system where the hospital requires it."

## Slide 6B - Montreal / Quebec vs Algeria Market Comparison

**Title:** What changes between Quebec and Algeria

**Key message:** The platform should keep the same clinical core, but the integration priorities change by market. Quebec is structured around provincial insurance, ICD-10-CA/CCI coding, and mature hospital reporting. Algeria requires more discovery around the hospital's local HIS/ERP, DHIS2 reporting needs, Odoo/SAP billing context, TPA/insurance workflows, and local implementation support.

| Aspect | Montreal / Quebec | Algeria | Medic.pub implication |
| --- | --- | --- | --- |
| Funding model | Provincial publicly funded health care, tax-funded, with coverage standards under the Canada Health Act. | Public / universal health system with strong state role; UNICEF Algeria brief notes state responsibility for local services and primarily state-funded health care. | Keep billing flexible: Quebec workflows focus less on patient invoicing for insured care; Algeria needs billing, payer, TPA, and reimbursement workflow mapping. |
| Diagnosis coding | ICD-10-CA is the Canadian morbidity classification maintained by CIHI. | ICD-10-style reporting may be used for indicators, but exact hospital coding practice must be verified per institution. | Support configurable diagnosis code sets and mapping, not hard-coded Canada-only coding. |
| Procedure coding | CCI is the Canadian intervention/procedure classification maintained by CIHI. | No single public national procedure scheme is clearly documented for all hospitals. | Add configurable procedure/service catalog, tariff table, and local act code mapping. |
| DRG / case mix | Canada/Quebec use hospital discharge, case-mix, and administrative reporting concepts; exact Quebec grouper/reporting flow must be validated for each institutional context. | A national DRG/case-mix billing standard is not clearly documented publicly across all hospital workflows. | Implement a case-mix-ready data model, but start Algeria deployment with service catalog + tariff + invoice lifecycle. |
| National / provincial HMIS | Provincial systems and CIHI reporting ecosystem; hospital data flows are mature and highly governed. | UNICEF Algeria brief identifies a formal national HMIS known as DHIS2, while also noting gaps in health data and community health indicators. | Algeria roadmap should include DHIS2/public-health aggregate reporting where required, separate from patient-level HIS workflows. |
| EMR / HIS digitization | Mature EHR/HIS ecosystem with strong privacy, procurement, and provincial integration expectations. | Digitization and data-quality needs are active modernization themes; the UNICEF / Ministry-linked brief notes formal HMIS infrastructure but also data gaps. | Position Medic.pub as phased modernization: patient identity, documents, clinical workflows, portal, billing/Odoo, reporting. |
| Typical integration focus | EHR/HIS to provincial reporting, coding, case-mix/statistics, labs, imaging, pharmacy, and institutional systems. | HIS/EHR to DHIS2/public reporting, local ERP/HIS, Odoo/SAP billing if present, TPA/insurance, stock/pharmacy, and local support. | Build Algeria integrations around local discovery: Odoo first where used, SAP only if present, DHIS2 reporting if required. |

**Source notes for deck:**

- Health Canada: Canada has a universal health care system funded through taxes, with provincial/territorial public insurance plans. Source: https://www.canada.ca/en/health-canada/services/canada-health-care-system.html
- CIHI: ICD-10-CA and CCI are the Canadian morbidity and procedure/intervention classifications; CIHI also publishes case-mix and decision-support tools. Source: https://www.cihi.ca/en/submit-data-and-view-standards/codes-classifications-and-terminologies
- UNICEF / Algeria Ministry-linked country brief 2024: Algeria has a formal national HMIS known as DHIS2, while noting data gaps; the brief also describes state responsibility and state funding for local health services. Source: https://www.communityhealthdeliverypartnership.org/media/1586/file/241212_UNICEF_MENARO_CHS_Country_Brief_ALGERIA_ENG.pdf.pdf
- Do not use Reddit or placeholder news citations in the final tender deck. Anything about exact Algerian procedure coding, DRG/case-mix, TPA rules, or hospital billing systems must be confirmed during discovery with the target hospital.

## Slide 7 - Technical Sheet

**Title:** Technical architecture and implementation stack

| Layer | Current choice | Purpose |
| --- | --- | --- |
| Frontend | TypeScript, Next.js, React, Tailwind CSS | Clinical web app, dashboard, patient portal, role-based workflows |
| API backend | TypeScript, Hono, oRPC | Secure API layer for app workflows and integrations |
| Database | PostgreSQL with Drizzle ORM | Structured clinical records, users, permissions, appointments, documents metadata, billing state, audit events |
| Authentication | Better Auth | Login, user identity, session and account control |
| File storage | Private S3-compatible object storage, Fil One compatible | Documents, scans, prescriptions, lab reports, raw device files, backups, audit archives |
| Validation | Zod, TypeScript types | Runtime and compile-time validation of API inputs and configuration |
| AI layer | Optional provider layer: OpenRouter, OpenAI-compatible, Ollama, Perplexity, Anthropic | AI suggestions with human review, not autonomous clinical decisions |
| Deployment | Web, API server, worker/scheduler deployment units | Separate scaling of frontend, backend, and background jobs |

## Slide 8 - Security And Privacy Controls

**Title:** How security is handled

**Key message:** Security is built through access control, private storage, auditability, validation, and production hardening. It should not be presented as a vague promise.

**Implemented or planned controls from the current product architecture:**

- Profile-scoped authorization for patient records.
- Role and permission levels for doctors, nurses, managers, admins, patients, family, and helpers.
- Admin-only routes for global user and diagnosis management.
- Private object storage for patient files.
- Short-lived signed URLs for file access.
- Upload validation:
  - file extension allowlist;
  - MIME type allowlist;
  - size limits;
  - signature checks;
  - optional malware scanning hook.
- Audit/history records for sensitive actions.
- Database migrations with constraints and indexes.
- Environment validation before startup.
- Production rate limiting path with Redis.
- Backup, retention, incident response, encryption, and vendor risk evidence documents.

**Important phrasing:** "No serious healthcare platform should promise zero risk. Medic.pub presents concrete controls, auditability, and production evidence."

## Slide 9 - Integration Priorities For Algeria

**Title:** What to integrate first for Algerian hospital deployment

**Key message:** Algeria deployment should start with clean patient identity, admissions, billing, and audit data. ERP, TPA, stock, pharmacy, and purchasing integrations become reliable only after the clinical and financial source records are stable.

| Priority | Scope | First deliverable | Why it comes here |
| --- | --- | --- | --- |
| 1. Patient identity and admissions | Patient master data; hospital ID, national ID, and insurance ID where applicable; admission, transfer, discharge events; encounter / visit number. | A trusted patient and encounter registry shared by clinical, billing, and portal workflows. | Every downstream workflow depends on a reliable patient identity, encounter number, and admission status. |
| 2. Billing and invoice lifecycle | Service catalog and tariff table; medical act / procedure coding; invoice draft, validation, cancellation, payment status; patient bill visible in the portal; Odoo or ERP invoice reference. | A billing workspace that shows what was charged, why, by whom, and what state the invoice is in. | Billing must be visible and auditable before automating payment, ERP sync, or insurance submission. |
| 3. TPA / insurance workflow | Coverage eligibility; pre-authorization where required; claim package with documents; submission status; rejection reason; resubmission; reimbursement status. | A claims and reimbursement board connected to patient documents and invoices. | TPA workflows need accurate patient, encounter, invoice, and document data to avoid rework and rejected claims. |
| 4. Accounting / ERP sync | Odoo first where used by the hospital; SAP only if the hospital has SAP in finance, procurement, or billing; sync logs for every push/pull; failure reason and retry queue; reconciliation report between Medic.pub and ERP. | Controlled integration with Odoo/SAP/local ERP, including sync status and reconciliation. | ERP integration should not be a black box; every transfer needs ownership, failure visibility, and reconciliation. |
| 5. Stock, pharmacy, and purchasing | Stock deduction linked to clinical events; pharmacy dispensing; purchase requests; Odoo purchase order handoff; inventory accounting reconciliation. | Operational supply-chain workflows tied to care delivery and purchasing. | Stock and pharmacy become most useful when linked to encounters, billing, and ERP purchasing/accounting. |

**Implementation rule:** do not start by promising full bidirectional automation. Start with clean data ownership, visible workflow states, manual export/import where needed, then automate once the hospital's real process is confirmed.

## Slide 10 - Recommended Implementation Phases

**Title:** A phased rollout that protects the hospital from over-automation risk

| Phase | Focus | Included scope | Exit criteria |
| --- | --- | --- | --- |
| Phase 0 - Due diligence and mapping | Confirm the real operating environment before promising automation. | Hospital category; bed count; departments; current HIS/ERP; billing process; TPA actors; data hosting constraints; current paper, Excel, Odoo, SAP, or local HIS workflows. | Approved workflow map, integration map, data owners, hosting decision, and phase-one go-live scope. |
| Phase 1 - Clinical foundation | Make Medic.pub usable for day-to-day clinical work. | Patient profiles; documents; appointments; clinical inbox; user roles and permissions; audit trail. | Staff can find patients, manage documents, coordinate appointments/tasks, and trace sensitive activity. |
| Phase 2 - Billing visibility | Make invoices and patient billing understandable before ERP automation. | Patient bills; invoice state; manual Odoo export/import; billing reconciliation screen. | Billing users can see invoice state, patient-facing bills, ERP reference fields, and reconciliation gaps. |
| Phase 3 - Odoo / ERP integration | Automate controlled handoff to the hospital's finance or ERP system. | Patient/admission event push; invoice status import; payment reference import; sync logs and failure handling. | Odoo/SAP/local ERP sync works with retry handling, ownership rules, and reconciliation reports. |
| Phase 4 - TPA / insurance integration | Add claim workflow after billing and documents are stable. | Eligibility; pre-authorization; claim package; rejection/resubmission; reimbursement tracking. | Claims can be prepared, submitted, tracked, rejected, corrected, resubmitted, and reimbursed with document evidence. |
| Phase 5 - Full hospital operations | Expand to operational and multi-department modules. | Stock/pharmacy; purchasing; HR/payroll if requested; multi-facility; biomedical equipment; blood bank; sterilization; nutrition; PACS/radiology. | Hospital operations are connected to clinical events, purchasing/accounting, facility structure, and department workflows. |

**Suggested slide note:** "The safest deployment is progressive: prove clinical adoption first, then billing visibility, then ERP sync, then TPA/insurance, then full hospital operations."

## Answers To Likely Tender Questions

### What language is used for the coding part?

The current platform is built in TypeScript across the web application, API server, shared UI package, and database schema layer. The frontend uses Next.js and React. The backend uses Hono and oRPC.

### What database is used?

PostgreSQL is used for structured application data. Drizzle ORM is used for typed schema, migrations, and database access. Private object storage is used for large clinical files such as PDFs, scans, prescriptions, lab reports, device imports, imaging files, backups, and audit archives.

### How do we make sure everything is secure?

Security is handled through profile-scoped authorization, role-based permissions, private object storage, short-lived signed URLs, upload validation, audit logs, database constraints, environment validation, rate limiting, and production security evidence documents. Human review is required for AI suggestions before they become clinical evidence.

### What should we prioritize to integrate coding and invoicing in Algeria?

Start with patient identity, admission/encounter numbers, service catalog, medical act coding, tariff rules, invoice lifecycle, and Odoo/ERP references. Then add TPA/insurance claim status, supporting documents, rejection/resubmission handling, and reimbursement tracking. Do not begin with full bidirectional ERP automation; begin with clean ownership, manual export/import, and audit logs, then automate after the hospital workflow is validated.

### Is this SAP or Odoo?

The current product plan is Odoo-first for billing/ERP integration. If a hospital uses SAP, SAP can be integrated as the finance/procurement/billing backend. Medic.pub should be presented as the clinical and patient workflow layer, not as an SAP dependency or SAP replacement.

## Data Needed Before Final Slide Deck

The following items should be confirmed before sending a formal tender deck:

- Can Logisante publicly state "implemented in Canada," or should this remain "Canadian healthcare experience"?
- Which Canadian organizations can be named?
- Which Algerian semi-public hospital can be named?
- Exact number of beds for each reference.
- Current system used by the Algerian hospital: Odoo, SAP, local HIS, paper, or hybrid.
- Whether Odoo is used as ERP only or also as billing/HIS workflow.
- TPA actors involved in the hospital billing process.
- Required hosting jurisdiction for patient data.
- Language requirements: French, Arabic, English.
- Whether Logisante is formally registered and tender-eligible as a 100% Algerian company.

## Algeria Hospital Discovery Checklist

Use this checklist during the first hospital / tender discovery meeting. The goal is to avoid guessing the hospital's current environment and to decide what Medic.pub integrates first.

| Discovery item | What to ask | Why it matters for Medic.pub |
| --- | --- | --- |
| Current hospital system | Is the hospital using Odoo, SAP, a local HIS, paper workflows, Excel, or a hybrid setup? | Decides whether Medic.pub starts with API integration, file import/export, or a paper-to-digital migration phase. |
| Odoo role | Is Odoo used only for ERP/accounting, or also for billing, admissions, pharmacy, inventory, HR/payroll, or HIS-like workflows? | Defines data ownership: Medic.pub should own clinical workflow and patient portal; Odoo can own invoices, accounting, purchases, stock, and payroll where already active. |
| SAP role if present | Is SAP used for finance, procurement, billing, inventory, reporting, or payroll? | Prevents false positioning. Medic.pub is not SAP-dependent; it connects only to the SAP modules the hospital actually uses. |
| Billing workflow | Who creates the bill today, from what source, and who validates it before payment or submission? | Determines the first billing module: service catalog, tariff table, invoice draft, validation, payment status, and reconciliation. |
| Coding workflow | What diagnosis codes, procedure/service codes, tariff codes, or local act codes are currently used? | Determines whether to configure ICD-10, local service codes, tariff tables, or a mapping layer for future case-mix reporting. |
| TPA / insurance actors | Which insurers, mutual funds, employer plans, TPAs, public payers, or social-security entities participate in payment or reimbursement? | Defines eligibility checks, pre-authorization, claim-package documents, rejection reasons, resubmission, and reimbursement status. |
| Document requirements | What documents must accompany invoices, TPA claims, reimbursements, discharge, referrals, lab/imaging requests, and prescriptions? | Connects billing and TPA workflows to Medic.pub documents instead of treating documents as isolated files. |
| Hosting jurisdiction | Must patient data be hosted in Algeria, Canada, EU, private cloud, hospital-controlled infrastructure, or a specific certified provider? | Determines deployment architecture, storage provider, backup location, audit requirements, and contract language. |
| Languages | Which interfaces are required: French, Arabic, English, bilingual, or trilingual? Is Arabic RTL required for staff, patient portal, or public kiosk? | Determines localization scope, mobile/patient portal UX, printed document templates, and training material. |
| Local support model | Who provides first-line support: Logisante, hospital IT, Medic.pub, or a combined team? | Sets SLA, escalation path, training plan, incident process, and post-go-live support staffing. |

**Meeting output:** after discovery, produce a one-page integration map showing current systems, data owners, first deployment phase, required interfaces, and unresolved risks.
