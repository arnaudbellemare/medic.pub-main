'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useCreateAppointment() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.appointment.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.appointment.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
}
