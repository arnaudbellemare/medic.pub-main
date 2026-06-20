'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoHistories, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useHistories = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'histories'],
          queryFn: async () => demoHistories
        }
      : orpc.history.getAll.queryOptions({
          input: {},
          refetchOnMount: 'always',
          refetchOnWindowFocus: true,
          staleTime: 0,
          gcTime: 0,
          networkMode: 'always',
          enabled:
            !!currentMemberQuery.data?.historyAccessLevel && currentMemberQuery.data?.historyAccessLevel !== 'NONE'
        })
  );
};
