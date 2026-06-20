'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoDeviceImports, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useDeviceImports = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'deviceImports'],
          queryFn: async () => demoDeviceImports
        }
      : orpc.device.getImports.queryOptions({
          input: {},
          enabled:
            !!currentMemberQuery.data?.profileAccessLevel && currentMemberQuery.data.profileAccessLevel !== 'NONE'
        })
  );
};
