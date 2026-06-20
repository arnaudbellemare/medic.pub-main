# Incident Response Plan Draft

## Severity Levels

- Critical: confirmed patient data exposure, credential compromise, malicious access, or production outage affecting care workflows.
- High: suspected unauthorized access, malware scan failure, dependency critical advisory, or audit logging failure.
- Medium: failed backup, suspicious traffic spike, repeated authorization failures.
- Low: non-sensitive operational issue.

## Minimum Response Flow

1. Triage and assign incident owner.
2. Preserve logs and audit history.
3. Contain access: disable accounts, rotate secrets, block traffic, or revoke sessions.
4. Assess patient data exposure.
5. Notify required internal and external parties based on jurisdiction.
6. Patch and verify.
7. Write post-incident report.

## Evidence To Keep

- Timeline.
- Affected profiles/users.
- Relevant audit log entries.
- Infrastructure logs without PHI payloads.
- Remediation commits and verification commands.
