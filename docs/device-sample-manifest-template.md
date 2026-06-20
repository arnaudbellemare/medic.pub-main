# Device Sample Manifest Template

Use one entry per collected sample. Do not include real patient identifiers.

```yaml
device:
  manufacturer:
  model:
  firmware_or_software_version:
  department:
  owner:
sample:
  protocol_or_export_type: PDF | XML | CSV | HL7 | DICOM | USB | MANUAL
  filename:
  collected_at:
  collected_by:
  synthetic_or_deidentified: true
  contains_phi: false
  storage_location:
validation:
  import_status:
  patient_matching_rule:
  duplicate_detection_result:
  parser_notes:
  blockers:
```
