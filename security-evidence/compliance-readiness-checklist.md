# Compliance Readiness Checklist

This checklist supports partner due diligence. It does not replace legal, HIPAA, PIPEDA, GDPR, SOC 2, ISO 27001, or local healthcare compliance review.

## Completed Technical Foundations

- Patient profile authorization hardening.
- File ownership enforcement.
- Invitation hardening.
- Admin gating for global sensitive routes.
- Clean dependency audit.
- Upload validation and malware scan hook.
- Device import review queue foundation.
- Database uniqueness and profile-scope indexes.
- Append-only audit history migration.
- Failed authenticated API request audit capture.
- Short-lived signed file URLs.
- API/auth rate limiting middleware.
- Security regression tests.
- Versioned workflow immutability and idempotency controls.
- Scoped agent grants, request manifests and webhook delivery state.
- Operational queue retry/dead-letter schema and administrator readiness signals.
- Read-only modular platform reconciliation command.

## Next Evidence To Collect

- Backup and restore test report.
- Production access control matrix.
- Incident response policy.
- Data retention/deletion policy.
- Vendor risk register.
- Encryption-at-rest and encryption-in-transit evidence.
- Logging policy proving PHI is not written to application logs.
- Penetration test or independent security review.
- Malware scanner provider configuration evidence.
- Device sample import validation evidence.
- Completed privacy impact assessment and vendor/model approvals.
- Clinical safety case with accountable clinical owner approval.
- Workflow/agent incident tabletop report.
- Strict production migration reconciliation output.

## Suggested Owner Questions

- Which healthcare jurisdiction is the first launch market?
- Who is the privacy officer/security owner?
- What is the minimum retention period for clinical records?
- Which staff roles need access presets?
- Which on-site devices are required for the first pilot?
