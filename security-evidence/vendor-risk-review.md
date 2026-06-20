# Vendor Risk Review Draft

## Vendors To Review

- Database hosting provider for PostgreSQL structured patient/app records.
- Object storage provider for patient documents, device exports, imaging files, encrypted backups, and immutable archives.
- Fil One as candidate S3-compatible object storage provider.
- Email provider.
- Payment provider.
- Malware scanning provider.
- Monitoring/logging provider.
- Medical device vendors and integration middleware vendors.

## Minimum Questions

- Does the vendor process PHI or sensitive personal information?
- Where is data stored and processed?
- Is encryption at rest and in transit supported?
- Are audit logs available?
- What is the breach notification timeline?
- Is a BAA/DPA or equivalent agreement required?
- What subcontractors are involved?
- How is access controlled and reviewed?

## Fil One Review Items

- Confirm data residency options for production buckets.
- Confirm DPA/BAA or local healthcare data agreement availability before storing patient information.
- Confirm encryption at rest, transport encryption, access logging, versioning, and Object Lock/WORM support.
- Confirm deletion, retention, and legal-hold behavior for patient files and audit archives.
- Confirm support SLA, breach notification timeline, and subprocessor list.
- Confirm whether app-side encryption is required before upload for PHI files.

## Evidence To Store

- Contract/security addendum.
- SOC 2/ISO certificate or security whitepaper.
- Data processing agreement.
- Support and incident contact path.
- Renewal/review date.
