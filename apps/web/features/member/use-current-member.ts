'use client';

import { getActiveDemoMember, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useCurrentMember() {
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'currentMember'],
          queryFn: async () => getActiveDemoMember()
        }
      : orpc.member.getCurrentMember.queryOptions()
  );
}
