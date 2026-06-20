'use client';

import { demoWearableConnections, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc, queryClient } from '@/lib/orpc';
import type { WearableConnection } from '@repo/database/schema';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useUpdateWearableSharing = () => {
  const isDemo = isDemoSessionActive();

  return useMutation({
    mutationFn: async ({
      connectionId,
      sharingStatus
    }: {
      connectionId: string;
      sharingStatus: WearableConnection['sharingStatus'];
    }) => {
      if (isDemo) {
        const connection = demoWearableConnections.find((item) => item.id === connectionId);

        if (!connection) {
          throw new Error('Wearable connection not found');
        }

        const writableConnection = connection as WearableConnection;
        writableConnection.sharingStatus = sharingStatus;
        writableConnection.updatedAt = new Date().toISOString();
        return writableConnection;
      }

      return orpc.wearable.updateSharing.call({
        connectionId,
        sharingStatus
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demo', 'wearableConnections'] });
      queryClient.invalidateQueries({ queryKey: ['demo', 'wearableMetrics'] });
      queryClient.invalidateQueries(orpc.wearable.getConnections.queryOptions());
      queryClient.invalidateQueries(orpc.wearable.getMetrics.queryOptions());
      toast.success('Wearable sharing updated');
    }
  });
};
