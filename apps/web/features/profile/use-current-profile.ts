'use client';

import { getCurrentDemoProfile, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useCurrentProfile() {
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'currentProfile'],
          queryFn: async () => getCurrentDemoProfile()
        }
      : orpc.profile.getCurrentProfile.queryOptions()
  );
}
