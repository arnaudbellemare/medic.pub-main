'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useDeleteProfileDiagnosis = () => {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.profileDiagnosis.destroy.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.profileDiagnosis.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
};
