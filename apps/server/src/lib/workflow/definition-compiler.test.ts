import { compileWorkflowDefinition, evaluateWorkflowGuardRules, resolveWorkflowTransition } from './definition-compiler';
import { describe, expect, it } from 'vitest';

const validDefinition = {
  key: 'cardiology_follow_up',
  version: '1.0.0',
  title: 'Cardiology follow-up',
  initialStepKey: 'prepare',
  steps: [
    { key: 'prepare', type: 'TASK', title: 'Prepare chart' },
    { key: 'review', type: 'REVIEW', title: 'Clinical review', assignedRole: 'DOCTOR' }
  ],
  transitions: [
    { fromStepKey: 'prepare', action: 'complete', toStepKey: 'review' },
    { fromStepKey: 'review', action: 'sign', toStepKey: null }
  ]
};

describe('workflow definition compiler', () => {
  it('compiles a bounded workflow graph and indexes actions', () => {
    const compiled = compileWorkflowDefinition(validDefinition);

    expect(compiled.stepOrder).toEqual(['prepare', 'review']);
    expect(resolveWorkflowTransition(compiled, 'prepare', 'complete')?.toStepKey).toBe('review');
    expect(resolveWorkflowTransition(compiled, 'review', 'sign')?.toStepKey).toBeNull();
  });

  it('rejects duplicate step keys', () => {
    expect(() =>
      compileWorkflowDefinition({
        ...validDefinition,
        steps: [...validDefinition.steps, validDefinition.steps[0]]
      })
    ).toThrow(/Duplicate workflow step key/);
  });

  it('rejects unreachable steps and paths with no completion', () => {
    expect(() =>
      compileWorkflowDefinition({
        ...validDefinition,
        steps: [...validDefinition.steps, { key: 'orphan', type: 'TASK', title: 'Orphan' }]
      })
    ).toThrow(/Unreachable workflow step/);

    expect(() =>
      compileWorkflowDefinition({
        ...validDefinition,
        transitions: [{ fromStepKey: 'prepare', action: 'loop', toStepKey: 'prepare' }]
      })
    ).toThrow(/complete the workflow|path to completion/);
  });

  it('rejects unknown targets and ambiguous actions', () => {
    expect(() =>
      compileWorkflowDefinition({
        ...validDefinition,
        transitions: [
          ...validDefinition.transitions,
          { fromStepKey: 'prepare', action: 'complete', toStepKey: 'missing' }
        ]
      })
    ).toThrow(/Unknown target step|Duplicate action/);
  });

  it('requires form keys for form steps', () => {
    expect(() =>
      compileWorkflowDefinition({
        ...validDefinition,
        steps: [{ key: 'prepare', type: 'FORM', title: 'Intake' }, validDefinition.steps[1]]
      })
    ).toThrow(/FORM steps require a formKey/);
  });

  it('evaluates bounded guard conditions without executing code', () => {
    expect(
      evaluateWorkflowGuardRules(
        {
          all: [{ field: 'review.approved', operator: 'EQ', value: true }],
          any: [
            { field: 'actor.role', operator: 'IN', value: ['DOCTOR', 'ADMIN'] },
            { field: 'override', operator: 'EXISTS' }
          ]
        },
        { review: { approved: true }, actor: { role: 'DOCTOR' } }
      )
    ).toBe(true);

    expect(
      evaluateWorkflowGuardRules(
        { all: [{ field: 'review.approved', operator: 'EQ', value: true }], any: [] },
        { review: { approved: false } }
      )
    ).toBe(false);
  });
});
