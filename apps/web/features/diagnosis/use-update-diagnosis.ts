'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useUpdateDiagnosis() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.diagnosis.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.diagnosis.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
}
