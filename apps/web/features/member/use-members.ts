'use client';

import { useCurrentMember } from './use-current-member';
import { demoMembers, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useMembers() {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'members'],
          queryFn: async () => demoMembers
        }
      : orpc.member.getAll.queryOptions({
          enabled: !!currentMemberQuery.data?.memberAccessLevel && currentMemberQuery.data?.memberAccessLevel !== 'NONE'
        })
  );
}
