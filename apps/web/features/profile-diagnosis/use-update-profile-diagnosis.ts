'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useUpdateProfileDiagnosis() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.profileDiagnosis.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.profileDiagnosis.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
}
