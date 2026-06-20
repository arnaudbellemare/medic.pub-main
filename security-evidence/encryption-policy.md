# Encryption Policy Draft

## In Transit

- All production web and API traffic must use HTTPS.
- Object storage signed URLs must be short-lived.
- Device integrations should use encrypted transport where supported.
- HL7/DICOM integrations that cannot use encryption must be isolated on trusted networks or VPNs.

## At Rest

- Database storage must use provider-managed encryption at rest.
- Object storage must use encryption at rest for patient documents, device exports, imaging files, backups, and audit archives.
- Consider application-level encryption before upload for high-risk PHI files if vendor/compliance review requires it.
- Secrets must be stored in a managed secret store or deployment provider secret manager.
- Real clinical samples must not be committed to source control.

## Key Management

- Rotate production secrets on staff/offboarding events and suspected compromise.
- Restrict secret access to deployment owners.
- Record key rotation evidence.

## Open Items

- Confirm exact encryption features from hosting/object storage vendors, including Fil One if selected.
- Confirm whether device network traffic can be encrypted on site.
- Decide whether additional application-level encryption is required for high-risk fields.
