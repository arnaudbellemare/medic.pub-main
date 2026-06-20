'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useCreateDiagnosis() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.diagnosis.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.diagnosis.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
}
