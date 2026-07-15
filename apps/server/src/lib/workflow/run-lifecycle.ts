export type WorkflowRunStatus =
  | 'DRAFT'
  | 'READY'
  | 'ACTIVE'
  | 'WAITING'
  | 'BLOCKED'
  | 'COMPLETED'
  | 'CANCELLED';

export type WorkflowLifecycleAction = 'pause' | 'block' | 'resume' | 'cancel';

export type WorkflowLifecycleResolution = {
  toRunStatus: WorkflowRunStatus;
  currentStepStatus: 'WAITING' | 'BLOCKED' | 'READY' | 'CANCELLED';
  requiresReason: boolean;
  eventType:
    | 'workflow.run.waiting'
    | 'workflow.run.blocked'
    | 'workflow.run.resumed'
    | 'workflow.run.cancelled';
};

export const TERMINAL_RUN_STATUSES: ReadonlySet<WorkflowRunStatus> = new Set(['COMPLETED', 'CANCELLED']);

const LIFECYCLE_TABLE: Record<WorkflowLifecycleAction, {
  from: ReadonlySet<WorkflowRunStatus>;
  resolution: WorkflowLifecycleResolution;
}> = {
  pause: {
    from: new Set(['ACTIVE']),
    resolution: { toRunStatus: 'WAITING', currentStepStatus: 'WAITING', requiresReason: false, eventType: 'workflow.run.waiting' }
  },
  block: {
    from: new Set(['ACTIVE', 'WAITING']),
    resolution: { toRunStatus: 'BLOCKED', currentStepStatus: 'BLOCKED', requiresReason: true, eventType: 'workflow.run.blocked' }
  },
  resume: {
    from: new Set(['WAITING', 'BLOCKED']),
    resolution: { toRunStatus: 'ACTIVE', currentStepStatus: 'READY', requiresReason: false, eventType: 'workflow.run.resumed' }
  },
  cancel: {
    from: new Set(['READY', 'ACTIVE', 'WAITING', 'BLOCKED']),
    resolution: { toRunStatus: 'CANCELLED', currentStepStatus: 'CANCELLED', requiresReason: true, eventType: 'workflow.run.cancelled' }
  }
};

export class WorkflowLifecycleError extends Error {
  readonly code: 'INVALID_LIFECYCLE_TRANSITION' | 'REASON_REQUIRED';

  constructor(code: 'INVALID_LIFECYCLE_TRANSITION' | 'REASON_REQUIRED', message: string) {
    super(message);
    this.name = 'WorkflowLifecycleError';
    this.code = code;
  }
}

export const resolveRunLifecycleAction = (
  currentStatus: WorkflowRunStatus,
  action: WorkflowLifecycleAction,
  reason?: string
): WorkflowLifecycleResolution => {
  if (TERMINAL_RUN_STATUSES.has(currentStatus)) {
    throw new WorkflowLifecycleError(
      'INVALID_LIFECYCLE_TRANSITION',
      `A ${currentStatus.toLowerCase()} workflow cannot be changed.`
    );
  }

  const entry = LIFECYCLE_TABLE[action];
  if (!entry.from.has(currentStatus)) {
    throw new WorkflowLifecycleError(
      'INVALID_LIFECYCLE_TRANSITION',
      `Cannot ${action} a workflow in ${currentStatus} state.`
    );
  }
  if (entry.resolution.requiresReason && !reason?.trim()) {
    throw new WorkflowLifecycleError('REASON_REQUIRED', `A reason is required to ${action} a workflow.`);
  }

  return entry.resolution;
};

export const canAdvanceRun = (currentStatus: WorkflowRunStatus): boolean => currentStatus === 'ACTIVE';
