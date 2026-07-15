import { db, sql } from '@repo/database';

type Finding = { check_name: string; severity: 'CRITICAL' | 'WARNING'; finding_count: number };

const expectedTables = [
  'specialty_definition', 'clinic_location', 'practitioner_assignment', 'patient_clinic_enrollment',
  'module_definition', 'clinic_module_installation', 'clinic_blueprint', 'workflow_definition',
  'workflow_definition_version', 'workflow_run', 'workflow_step_run', 'workflow_task',
  'agent_service_identity', 'agent_grant', 'agent_request', 'patient_context_snapshot',
  'webhook_subscription', 'webhook_delivery', 'operational_job'
];

const main = async () => {
  const strict = process.argv.includes('--strict');
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. No database changes were made.');
  }

  const tableResult = await db.execute(sql`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' AND table_name IN (${sql.join(expectedTables.map((name) => sql`${name}`), sql`, `)})
`);
  const existing = new Set(tableResult.rows.map((row) => String(row.table_name)));
  const missing = expectedTables.filter((name) => !existing.has(name));

  if (missing.length > 0) {
    console.error(JSON.stringify({ mode: strict ? 'strict' : 'report', status: 'MIGRATIONS_MISSING', missingTables: missing }, null, 2));
    process.exitCode = strict ? 1 : 0;
    return;
  }

  const result = await db.execute(sql`
    WITH findings AS (
      SELECT 'clinic.organization_scope' check_name, 'CRITICAL' severity, count(*)::int finding_count
      FROM clinic c LEFT JOIN organization o ON o.id = c."organizationId"
      WHERE c."organizationId" IS NULL OR o.id IS NULL
      UNION ALL
      SELECT 'profile.legacy_null_scope', 'CRITICAL', count(*)::int FROM profile
      WHERE "organizationId" IS NULL OR "clinicId" IS NULL
      UNION ALL
      SELECT 'clinic_location.scope_mismatch', 'CRITICAL', count(*)::int
      FROM clinic_location x JOIN clinic c ON c.id = x."clinicId"
      WHERE x."organizationId" <> c."organizationId"
      UNION ALL
      SELECT 'patient_enrollment.scope_mismatch', 'CRITICAL', count(*)::int
      FROM patient_clinic_enrollment x JOIN clinic c ON c.id = x."clinicId"
      WHERE x."organizationId" <> c."organizationId"
      UNION ALL
      SELECT 'module_installation.scope_mismatch', 'CRITICAL', count(*)::int
      FROM clinic_module_installation x JOIN clinic c ON c.id = x."clinicId"
      WHERE x."organizationId" <> c."organizationId"
      UNION ALL
      SELECT 'workflow_run.scope_mismatch', 'CRITICAL', count(*)::int
      FROM workflow_run x JOIN clinic c ON c.id = x."clinicId"
      WHERE x."organizationId" <> c."organizationId"
      UNION ALL
      SELECT 'workflow_run.enrollment_mismatch', 'CRITICAL', count(*)::int
      FROM workflow_run x JOIN patient_clinic_enrollment e ON e.id = x."enrollmentId"
      WHERE x."organizationId" <> e."organizationId" OR x."clinicId" <> e."clinicId" OR x."profileId" <> e."profileId"
      UNION ALL
      SELECT 'workflow_run.definition_version_mismatch', 'CRITICAL', count(*)::int
      FROM workflow_run x JOIN workflow_definition_version v ON v.id = x."workflowDefinitionVersionId"
      WHERE x."workflowDefinitionId" <> v."workflowDefinitionId"
      UNION ALL
      SELECT 'agent_grant.identity_scope_mismatch', 'CRITICAL', count(*)::int
      FROM agent_grant g JOIN agent_service_identity i ON i.id = g."serviceIdentityId"
      WHERE g."organizationId" <> i."organizationId"
      UNION ALL
      SELECT 'agent_request.identity_scope_mismatch', 'CRITICAL', count(*)::int
      FROM agent_request r JOIN agent_service_identity i ON i.id = r."serviceIdentityId"
      WHERE r."organizationId" <> i."organizationId"
      UNION ALL
      SELECT 'webhook_subscription.identity_scope_mismatch', 'CRITICAL', count(*)::int
      FROM webhook_subscription w JOIN agent_service_identity i ON i.id = w."serviceIdentityId"
      WHERE w."organizationId" <> i."organizationId"
      UNION ALL
      SELECT 'operational_job.exhausted_not_dead_lettered', 'WARNING', count(*)::int
      FROM operational_job WHERE status IN ('PENDING', 'RETRYING', 'RUNNING') AND "attemptCount" >= "maxAttempts"
    )
    SELECT check_name, severity, finding_count FROM findings ORDER BY severity, check_name
  `);
  const findings = result.rows.map((row) => ({
    check_name: String(row.check_name),
    severity: String(row.severity) as Finding['severity'],
    finding_count: Number(row.finding_count)
  }));
  const failed = findings.filter((finding) => finding.finding_count > 0);
  console.log(JSON.stringify({
    mode: strict ? 'strict' : 'report',
    status: failed.length === 0 ? 'RECONCILED' : 'FINDINGS',
    checkedAt: new Date().toISOString(),
    totals: { checks: findings.length, findings: failed.reduce((sum, item) => sum + item.finding_count, 0) },
    checks: findings
  }, null, 2));
  if (strict && failed.length > 0) process.exitCode = 1;
};

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Reconciliation failed.');
  process.exitCode = 2;
});
