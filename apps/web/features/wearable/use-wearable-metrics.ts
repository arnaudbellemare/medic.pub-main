'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoWearableConnections, demoWearableMetrics, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type { WearableMetricDaily } from '@repo/database/schema';
import { useQuery } from '@tanstack/react-query';

type WearableMetricsInput = {
  kinds?: WearableMetricDaily['kind'][];
  dateFrom?: string;
  dateTo?: string;
};

export const useWearableMetrics = (input?: WearableMetricsInput) => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'wearableMetrics', input],
          queryFn: async () => {
            const sharedConnectionIds = new Set(
              demoWearableConnections
                .filter((connection) =>
                  currentMemberQuery.data?.clinicRole === 'PATIENT'
                    ? true
                    : connection.sharingStatus === 'SHARED_WITH_CLINIC'
                )
                .map((connection) => connection.id)
            );

            return demoWearableMetrics.filter((metric) => {
              if (metric.connectionId && !sharedConnectionIds.has(metric.connectionId)) return false;
              if (input?.kinds?.length && !input.kinds.includes(metric.kind)) return false;
              if (input?.dateFrom && metric.measuredOn < input.dateFrom) return false;
              if (input?.dateTo && metric.measuredOn > input.dateTo) return false;
              return true;
            });
          }
        }
      : orpc.wearable.getMetrics.queryOptions({
          input: input ?? {},
          enabled:
            !!currentMemberQuery.data?.profileAccessLevel && currentMemberQuery.data.profileAccessLevel !== 'NONE'
        })
  );
};
