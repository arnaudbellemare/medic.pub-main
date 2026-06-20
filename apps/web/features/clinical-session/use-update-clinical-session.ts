'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useUpdateClinicalSession = () => {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.clinicalSession.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.clinicalSession.getAll.queryOptions({ input: {} }));
        toast.success('Clinical session updated');
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
};
