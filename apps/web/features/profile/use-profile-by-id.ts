'use client';

import { demoProfiles, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useProfileById(profileId?: string) {
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'profile', profileId],
          queryFn: async () => {
            const profile = demoProfiles.find((item) => item.id === profileId);

            if (!profile) {
              throw new Error('Demo profile not found');
            }

            return profile;
          },
          enabled: !!profileId
        }
      : {
          ...orpc.profile.getById.queryOptions({
            input: { id: profileId || '' }
          }),
          enabled: !!profileId
        }
  );
}
