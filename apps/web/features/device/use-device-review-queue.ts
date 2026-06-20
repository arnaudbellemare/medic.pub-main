'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoDeviceImports, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useDeviceReviewQueue = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'deviceReviewQueue'],
          queryFn: async () => demoDeviceImports.filter((deviceImport) => deviceImport.status === 'NEEDS_REVIEW')
        }
      : orpc.device.getReviewQueue.queryOptions({
          input: {},
          enabled:
            !!currentMemberQuery.data?.profileAccessLevel && currentMemberQuery.data.profileAccessLevel !== 'NONE'
        })
  );
};
