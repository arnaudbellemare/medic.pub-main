import {
  and,
  db,
  desc,
  eq,
  formDefinition,
  formResponse,
  isNull,
  workflowStepDefinition,
  workflowStepRun
} from '@repo/database';

export class WorkflowFormGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkflowFormGuardError';
  }
}

export const getCurrentWorkflowForm = async (workflowRunId: string, currentStepKey: string) => {
  const [record] = await db
    .select({ stepRun: workflowStepRun, stepDefinition: workflowStepDefinition, definition: formDefinition })
    .from(workflowStepRun)
    .innerJoin(workflowStepDefinition, eq(workflowStepDefinition.id, workflowStepRun.workflowStepDefinitionId))
    .innerJoin(formDefinition, eq(formDefinition.id, workflowStepDefinition.formDefinitionId))
    .where(and(
      eq(workflowStepRun.workflowRunId, workflowRunId),
      eq(workflowStepRun.stepKey, currentStepKey),
      eq(workflowStepDefinition.type, 'FORM'),
      eq(formDefinition.status, 'PUBLISHED'),
      isNull(workflowStepRun.deletedAt),
      isNull(workflowStepDefinition.deletedAt),
      isNull(formDefinition.deletedAt)
    ))
    .orderBy(desc(workflowStepRun.attempt))
    .limit(1);
  if (!record) return null;
  const [response] = await db.select().from(formResponse).where(and(
    eq(formResponse.workflowStepRunId, record.stepRun.id),
    eq(formResponse.formDefinitionId, record.definition.id),
    isNull(formResponse.deletedAt)
  )).orderBy(desc(formResponse.createdAt)).limit(1);
  return { ...record, response: response ?? null };
};

export const assertCurrentFormReadyForTransition = async (workflowRunId: string, currentStepKey: string) => {
  const form = await getCurrentWorkflowForm(workflowRunId, currentStepKey);
  if (!form) return;
  const requiresSignature = Boolean(
    form.stepDefinition.metadata &&
    typeof form.stepDefinition.metadata === 'object' &&
    (form.stepDefinition.metadata as Record<string, unknown>).requiresSignature
  );
  const acceptedStatuses = requiresSignature ? ['SIGNED', 'AMENDED'] : ['COMPLETED', 'SIGNED', 'AMENDED'];
  if (!form.response || !acceptedStatuses.includes(form.response.status)) {
    throw new WorkflowFormGuardError(requiresSignature
      ? 'Complete and sign the required form before advancing this workflow.'
      : 'Complete the required form before advancing this workflow.');
  }
};
