'use client';

import { authClient } from '@/lib/auth-client';
import { getActiveDemoUser, isDemoSessionActive } from '@/lib/demo-auth';
import type { User } from '@repo/database/schema';
import { useQuery } from '@tanstack/react-query';

export function useCurrentUser() {
  return useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      if (isDemoSessionActive()) {
        return getActiveDemoUser();
      }

      const result = await authClient.getSession();
      return (result.data?.user ?? null) as User;
    }
  });
}
