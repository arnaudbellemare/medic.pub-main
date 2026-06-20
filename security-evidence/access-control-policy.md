# Access Control Policy

## Role Presets

The application stores granular access levels and now has a first-class `clinicRole` preset on invitations and members.

| Role          | Documents | Appointments | Stock | Billing | Profiles | History | Admin | Integrations |
| ------------- | --------- | ------------ | ----- | ------- | -------- | ------- | ----- | ------------ |
| Admin         | Write     | Write        | Write | Write   | Write    | Write   | Write | Write        |
| Doctor        | Write     | Write        | Read  | None    | Read     | Write   | None  | Read         |
| Nurse         | Write     | Write        | Read  | None    | Read     | Write   | None  | Read         |
| Receptionist  | Read      | Write        | None  | Read    | Read     | Read    | None  | None         |
| Patient       | Read      | Read         | None  | Read    | Read     | Read    | None  | None         |
| Finance       | Read      | Read         | Read  | Write   | Read     | None    | None  | None         |
| Stock manager | None      | None         | Write | Read    | None     | None    | None  | Read         |
| Technician    | Read      | Read         | Read  | None    | Read     | Read    | None  | Write        |

## Required Controls

- Every patient-owned record must be scoped to the active profile.
- Admin routes must use admin middleware.
- Member permission changes must be auditable.
- Access presets should be reviewed before each pilot deployment.
- Owner members created during profile onboarding receive explicit full `WRITE` permissions; invitations default to safer patient-style access.

## Next Product Work

- Require explicit confirmation before granting full WRITE access to all resources.
- Add row-level security once the database access layer can support it cleanly.
