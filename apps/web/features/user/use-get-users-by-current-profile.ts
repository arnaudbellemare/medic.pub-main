'use client';

import { getActiveDemoUsers, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useCurrentUsersByCurrentProfile() {
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'usersByCurrentProfile'],
          queryFn: async () => getActiveDemoUsers()
        }
      : orpc.user.getCurrentUsersByCurrentProfile.queryOptions({ input: { limit: 100, offset: 0 } })
  );
}
