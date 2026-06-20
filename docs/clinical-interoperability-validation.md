# Clinical Interoperability Validation Plan

## Objective

Collect safe, representative, non-production device exports so device imports can move from metadata summaries to reliable parsers and mappers.

## Required Sample Set

For each pilot department/device:

- PDF report export.
- XML export, if available.
- CSV export, if available.
- USB/manual export workflow notes.
- HL7 message sample with PHI removed or synthetic patient data.
- DICOM metadata sample and, when legally allowed, synthetic DICOM file.
- DICOM conformance statement.
- Device manufacturer, model, firmware/software version, department, and workflow owner.

## Sample Handling Rules

- Prefer synthetic or de-identified samples.
- Do not commit real patient samples to the repo.
- Store samples in approved secure storage only.
- Record who collected the sample, when, from which device, and whether it is synthetic/de-identified.

## Validation Flow

1. Register device in the device registry.
2. Create a sample manifest entry.
3. Run Level 1/Level 2 import summary.
4. Confirm patient matching behavior.
5. Confirm duplicate import detection.
6. Confirm failure handling and review queue behavior.
7. Write parser requirements before building device-specific parsing.

## Deliverable

Each device should have a validation note with:

- supported protocol/export type
- sample availability
- parsing confidence
- patient matching rule
- remaining vendor/on-site dependencies
