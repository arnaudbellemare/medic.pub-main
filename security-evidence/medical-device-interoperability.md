# Medical Device Interoperability Evidence

## Implemented Foundation

- Medical device registry table.
- Medical device import log table.
- Profile-scoped device access.
- Review queue for imports requiring human confirmation.
- Duplicate import detection using device/protocol/document/filename/patient matching signals.
- Level 1 imports: PDF, XML, CSV, USB/manual upload metadata.
- Level 2 imports: HL7 message summaries and DICOM metadata summaries.
- Level 3 on-site audit plan for proprietary/vendor-specific integrations.

## Safety Rules

- Raw clinical payloads should be stored as profile-owned documents, not copied into import log JSON.
- Import logs store metadata summaries, matching status, review status, and failure reasons.
- Imports default to review when patient matching confidence is low.
- Linked documents must belong to the active profile.
- Device sample validation must use synthetic or de-identified data.

## Related Files

- `apps/server/src/router/device.ts`
- `apps/server/src/lib/device-protocols.ts`
- `packages/database/schema/device.ts`
- `docs/medical-device-interoperability-plan.md`
- `docs/clinical-interoperability-validation.md`
- `docs/device-sample-manifest-template.md`
