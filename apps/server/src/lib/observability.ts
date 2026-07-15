import pino from 'pino';

type ObservabilityEvent =
  | 'api.request'
  | 'api.error'
  | 'audit.insert.failure'
  | 'ai.request'
  | 'ai.failure'
  | 'device.import.failure'
  | 'queue.backlog'
  | 'queue.dead_letter'
  | 'queue.retry_scheduled'
  | 'operational.readiness'
  | 'upload.failure'
  | 'wearable.sync.failure'
  | 'worker.job.started'
  | 'worker.job.completed'
  | 'worker.job.failed';

type ObservabilityFields = Record<string, string | number | boolean | null | undefined>;

export const observabilityLogger = pino({
  name: 'medicpub-observability',
  level: process.env.LOG_LEVEL || 'info'
});

export const observeEvent = (
  event: ObservabilityEvent,
  fields: ObservabilityFields = {},
  level: 'info' | 'warn' | 'error' = 'info'
) => {
  observabilityLogger[level](
    {
      event,
      ...fields
    },
    event
  );
};

export const observeDuration = (event: ObservabilityEvent, startedAt: number, fields: ObservabilityFields = {}) => {
  observeEvent(event, {
    ...fields,
    durationMs: Date.now() - startedAt
  });
};
