# Patient Data Access Controls

## Scope

Patient-owned data is scoped to the authenticated active profile. The backend does not rely on caller-supplied profile IDs for sensitive reads/writes.

## Protected Areas

- Documents
- Files
- Doctors
- Appointments
- Members
- Profile diagnoses
- History
- Medical devices
- Medical device imports
- Profile update/delete

## Global Data Controls

- User lookup/list routes require admin middleware.
- Global diagnosis create/update/delete/bulk import require admin middleware.
- Profile-scoped diagnosis search/read remains available through profile middleware.

## Regression Tests

Run:

```bash
pnpm --filter server test
```

Relevant tests:

- `apps/server/src/security-regression.test.ts`
- `apps/server/src/lib/file-security.test.ts`
