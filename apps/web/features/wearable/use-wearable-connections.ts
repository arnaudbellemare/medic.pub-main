'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoWearableConnections, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useWearableConnections = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'wearableConnections'],
          queryFn: async () =>
            currentMemberQuery.data?.clinicRole === 'PATIENT'
              ? demoWearableConnections
              : demoWearableConnections.filter((connection) => connection.sharingStatus === 'SHARED_WITH_CLINIC')
        }
      : orpc.wearable.getConnections.queryOptions({
          enabled:
            !!currentMemberQuery.data?.profileAccessLevel && currentMemberQuery.data.profileAccessLevel !== 'NONE'
        })
  );
};
