'use client';

import { getCurrentDemoProfile, isDemoSessionActive, selectDemoProfile } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function useSelectProfile() {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation({
    ...(isDemo
      ? {
          mutationFn: async ({ id }: { id: string }) => {
            selectDemoProfile(id);
            return getCurrentDemoProfile();
          }
        }
      : orpc.profile.select.mutationOptions()),
      onSuccess: () => {
        queryClient.invalidateQueries();
      }
  });
}
