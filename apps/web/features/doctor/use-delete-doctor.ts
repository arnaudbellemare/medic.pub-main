'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useDeleteDoctor = () => {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.doctor.destroy.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.doctor.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
};
