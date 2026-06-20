'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useCreateInvitation() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.invitation.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(orpc.member.getAll.queryOptions());
        toast.success('Invitation envoyée avec succès');
      },
      onError: (error) => {
        toast.error(error.message);
      }
    })
  );
}
