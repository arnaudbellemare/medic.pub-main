'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useDeleteAppointment = () => {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.appointment.destroy.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.appointment.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
};
