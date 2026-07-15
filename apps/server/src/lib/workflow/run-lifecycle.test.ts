import {
  canAdvanceRun,
  resolveRunLifecycleAction,
  WorkflowLifecycleError,
  type WorkflowLifecycleAction,
  type WorkflowRunStatus
} from './run-lifecycle';
import { describe, expect, it } from 'vitest';

const ALL_STATUSES: WorkflowRunStatus[] = ['DRAFT', 'READY', 'ACTIVE', 'WAITING', 'BLOCKED', 'COMPLETED', 'CANCELLED'];
const ALL_ACTIONS: WorkflowLifecycleAction[] = ['pause', 'block', 'resume', 'cancel'];

describe('workflow run lifecycle', () => {
  it('pauses only an active run into WAITING', () => {
    expect(resolveRunLifecycleAction('ACTIVE', 'pause')).toMatchObject({
      toRunStatus: 'WAITING',
      currentStepStatus: 'WAITING',
      eventType: 'workflow.run.waiting'
    });
    for (const status of ALL_STATUSES.filter((value) => value !== 'ACTIVE')) {
      expect(() => resolveRunLifecycleAction(status, 'pause')).toThrowError(WorkflowLifecycleError);
    }
  });

  it('blocks an active or waiting run and requires a reason', () => {
    expect(resolveRunLifecycleAction('ACTIVE', 'block', 'Missing consent document')).toMatchObject({
      toRunStatus: 'BLOCKED',
      eventType: 'workflow.run.blocked'
    });
    expect(resolveRunLifecycleAction('WAITING', 'block', 'Lab specimen rejected')).toMatchObject({
      toRunStatus: 'BLOCKED'
    });
    expect(() => resolveRunLifecycleAction('ACTIVE', 'block')).toThrowError(
      expect.objectContaining({ code: 'REASON_REQUIRED' })
    );
    expect(() => resolveRunLifecycleAction('ACTIVE', 'block', '   ')).toThrowError(
      expect.objectContaining({ code: 'REASON_REQUIRED' })
    );
  });

  it('resumes waiting and blocked runs back to ACTIVE with a READY current step', () => {
    for (const status of ['WAITING', 'BLOCKED'] as const) {
      expect(resolveRunLifecycleAction(status, 'resume')).toMatchObject({
        toRunStatus: 'ACTIVE',
        currentStepStatus: 'READY',
        eventType: 'workflow.run.resumed'
      });
    }
    expect(() => resolveRunLifecycleAction('ACTIVE', 'resume')).toThrowError(
      expect.objectContaining({ code: 'INVALID_LIFECYCLE_TRANSITION' })
    );
  });

  it('cancels any non-terminal started run with a required reason', () => {
    for (const status of ['READY', 'ACTIVE', 'WAITING', 'BLOCKED'] as const) {
      expect(resolveRunLifecycleAction(status, 'cancel', 'Patient withdrew consent')).toMatchObject({
        toRunStatus: 'CANCELLED',
        currentStepStatus: 'CANCELLED',
        eventType: 'workflow.run.cancelled'
      });
    }
    expect(() => resolveRunLifecycleAction('ACTIVE', 'cancel')).toThrowError(
      expect.objectContaining({ code: 'REASON_REQUIRED' })
    );
  });

  it('rejects every lifecycle action on terminal runs', () => {
    for (const status of ['COMPLETED', 'CANCELLED'] as const) {
      for (const action of ALL_ACTIONS) {
        expect(() => resolveRunLifecycleAction(status, action, 'reason')).toThrowError(
          expect.objectContaining({ code: 'INVALID_LIFECYCLE_TRANSITION' })
        );
      }
    }
  });

  it('only allows advancing steps from an ACTIVE run', () => {
    expect(canAdvanceRun('ACTIVE')).toBe(true);
    for (const status of ALL_STATUSES.filter((value) => value !== 'ACTIVE')) {
      expect(canAdvanceRun(status)).toBe(false);
    }
  });
});
