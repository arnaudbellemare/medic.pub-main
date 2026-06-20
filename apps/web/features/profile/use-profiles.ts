'use client';

import { getActiveDemoProfiles, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useProfiles() {
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'profiles'],
          queryFn: async () => getActiveDemoProfiles()
        }
      : orpc.profile.getAll.queryOptions()
  );
}
