'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useProfileById(profileId?: string) {
  return useQuery({
    ...orpc.profile.getById.queryOptions({
      input: { id: profileId || '' }
    }),
    enabled: !!profileId
  });
}
