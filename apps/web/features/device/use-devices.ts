'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoDevices, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useDevices = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'devices'],
          queryFn: async () => demoDevices
        }
      : orpc.device.getAll.queryOptions({
          input: {},
          enabled:
            !!currentMemberQuery.data?.profileAccessLevel && currentMemberQuery.data.profileAccessLevel !== 'NONE'
        })
  );
};
