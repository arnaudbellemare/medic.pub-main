import { z } from 'zod';

const stableKeySchema = z.string().min(1).max(96).regex(/^[a-z][a-z0-9_-]*$/);
const semverSchema = z.string().regex(/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i);

export const workflowGuardConditionSchema = z.object({
  field: z.string().min(1).max(160).regex(/^[a-zA-Z][a-zA-Z0-9_.-]*$/),
  operator: z.enum(['EQ', 'NE', 'EXISTS', 'IN']),
  value: z.unknown().optional()
});

export const workflowGuardRulesSchema = z
  .object({
    all: z.array(workflowGuardConditionSchema).max(20).default([]),
    any: z.array(workflowGuardConditionSchema).max(20).default([])
  })
  .default({ all: [], any: [] });

export const workflowStepContractSchema = z.object({
  key: stableKeySchema,
  type: z.enum(['FORM', 'REVIEW', 'TASK', 'AUTOMATION', 'WAIT']),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).default(''),
  formKey: stableKeySchema.optional(),
  assignedRole: z
    .enum(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'])
    .optional(),
  slaMinutes: z.number().int().positive().max(525_600).optional(),
  entryRules: workflowGuardRulesSchema,
  exitRules: workflowGuardRulesSchema,
  metadata: z.record(z.string(), z.unknown()).default({})
});

export const workflowTransitionContractSchema = z.object({
  fromStepKey: stableKeySchema,
  action: stableKeySchema,
  toStepKey: stableKeySchema.nullable(),
  guardRules: workflowGuardRulesSchema,
  requiredCapability: stableKeySchema.optional()
});

export const workflowDefinitionContractSchema = z
  .object({
    key: stableKeySchema,
    version: semverSchema,
    schemaVersion: z.literal(1).default(1),
    title: z.string().min(1).max(200),
    description: z.string().max(4000).default(''),
    initialStepKey: stableKeySchema,
    trigger: z.record(z.string(), z.unknown()).default({}),
    completionRules: z.record(z.string(), z.unknown()).default({}),
    steps: z.array(workflowStepContractSchema).min(1).max(100),
    transitions: z.array(workflowTransitionContractSchema).min(1).max(300)
  })
  .superRefine((definition, context) => {
    const stepKeys = new Set<string>();
    for (const [index, step] of definition.steps.entries()) {
      if (stepKeys.has(step.key)) {
        context.addIssue({
          code: 'custom',
          path: ['steps', index, 'key'],
          message: `Duplicate workflow step key: ${step.key}`
        });
      }
      stepKeys.add(step.key);

      if (step.type === 'FORM' && !step.formKey) {
        context.addIssue({
          code: 'custom',
          path: ['steps', index, 'formKey'],
          message: 'FORM steps require a formKey.'
        });
      }
    }

    if (!stepKeys.has(definition.initialStepKey)) {
      context.addIssue({
        code: 'custom',
        path: ['initialStepKey'],
        message: 'The initial step does not exist.'
      });
    }

    const transitionKeys = new Set<string>();
    const adjacency = new Map<string, Set<string>>();
    const completionSources = new Set<string>();

    for (const [index, transition] of definition.transitions.entries()) {
      if (!stepKeys.has(transition.fromStepKey)) {
        context.addIssue({
          code: 'custom',
          path: ['transitions', index, 'fromStepKey'],
          message: `Unknown source step: ${transition.fromStepKey}`
        });
      }

      if (transition.toStepKey && !stepKeys.has(transition.toStepKey)) {
        context.addIssue({
          code: 'custom',
          path: ['transitions', index, 'toStepKey'],
          message: `Unknown target step: ${transition.toStepKey}`
        });
      }

      const transitionKey = `${transition.fromStepKey}:${transition.action}`;
      if (transitionKeys.has(transitionKey)) {
        context.addIssue({
          code: 'custom',
          path: ['transitions', index, 'action'],
          message: `Duplicate action ${transition.action} from ${transition.fromStepKey}`
        });
      }
      transitionKeys.add(transitionKey);

      if (transition.toStepKey) {
        const targets = adjacency.get(transition.fromStepKey) ?? new Set<string>();
        targets.add(transition.toStepKey);
        adjacency.set(transition.fromStepKey, targets);
      } else {
        completionSources.add(transition.fromStepKey);
      }
    }

    if (completionSources.size === 0) {
      context.addIssue({ code: 'custom', path: ['transitions'], message: 'At least one transition must complete the workflow.' });
    }

    const reachable = collectReachable(definition.initialStepKey, adjacency);
    for (const [index, step] of definition.steps.entries()) {
      if (!reachable.has(step.key)) {
        context.addIssue({
          code: 'custom',
          path: ['steps', index, 'key'],
          message: `Unreachable workflow step: ${step.key}`
        });
      }
    }

    const canComplete = collectCanComplete(stepKeys, adjacency, completionSources);
    for (const [index, step] of definition.steps.entries()) {
      if (!canComplete.has(step.key)) {
        context.addIssue({
          code: 'custom',
          path: ['steps', index, 'key'],
          message: `Workflow step has no path to completion: ${step.key}`
        });
      }
    }
  });

export type WorkflowDefinitionContract = z.infer<typeof workflowDefinitionContractSchema>;
export type WorkflowTransitionContract = z.infer<typeof workflowTransitionContractSchema>;

export type CompiledWorkflowDefinition = WorkflowDefinitionContract & {
  stepOrder: string[];
  transitionsByStep: Record<string, Record<string, WorkflowTransitionContract>>;
};

export const compileWorkflowDefinition = (input: unknown): CompiledWorkflowDefinition => {
  const definition = workflowDefinitionContractSchema.parse(input);
  const transitionsByStep: CompiledWorkflowDefinition['transitionsByStep'] = {};

  for (const transition of definition.transitions) {
    transitionsByStep[transition.fromStepKey] ??= {};
    transitionsByStep[transition.fromStepKey]![transition.action] = transition;
  }

  return {
    ...definition,
    stepOrder: definition.steps.map((step) => step.key),
    transitionsByStep
  };
};

export const resolveWorkflowTransition = (
  definition: CompiledWorkflowDefinition,
  currentStepKey: string,
  action: string
): WorkflowTransitionContract | undefined => definition.transitionsByStep[currentStepKey]?.[action];

export const evaluateWorkflowGuardRules = (
  rules: WorkflowTransitionContract['guardRules'],
  facts: Record<string, unknown>
): boolean => {
  const evaluate = (condition: WorkflowTransitionContract['guardRules']['all'][number]) => {
    const value = condition.field.split('.').reduce<unknown>((current, key) =>
      current && typeof current === 'object' ? (current as Record<string, unknown>)[key] : undefined, facts);
    if (condition.operator === 'EXISTS') return value !== undefined && value !== null;
    if (condition.operator === 'EQ') return value === condition.value;
    if (condition.operator === 'NE') return value !== condition.value;
    return Array.isArray(condition.value) && condition.value.includes(value);
  };

  return rules.all.every(evaluate) && (rules.any.length === 0 || rules.any.some(evaluate));
};

const collectReachable = (initialStepKey: string, adjacency: Map<string, Set<string>>): Set<string> => {
  const reachable = new Set<string>();
  const queue = [initialStepKey];

  while (queue.length > 0) {
    const stepKey = queue.shift()!;
    if (reachable.has(stepKey)) continue;
    reachable.add(stepKey);
    queue.push(...(adjacency.get(stepKey) ?? []));
  }

  return reachable;
};

const collectCanComplete = (
  stepKeys: Set<string>,
  adjacency: Map<string, Set<string>>,
  completionSources: Set<string>
): Set<string> => {
  const reverse = new Map<string, Set<string>>();
  for (const [from, targets] of adjacency) {
    for (const target of targets) {
      const sources = reverse.get(target) ?? new Set<string>();
      sources.add(from);
      reverse.set(target, sources);
    }
  }

  const canComplete = new Set(completionSources);
  const queue = [...completionSources];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const source of reverse.get(current) ?? []) {
      if (!canComplete.has(source)) {
        canComplete.add(source);
        queue.push(source);
      }
    }
  }

  return new Set([...canComplete].filter((key) => stepKeys.has(key)));
};
