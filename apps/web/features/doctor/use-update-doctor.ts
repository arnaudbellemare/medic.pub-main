'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useUpdateDoctor() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.doctor.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.doctor.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
}
