'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.profile.update.mutationOptions({
      onSuccess: () => {
        toast.success('Profil mis à jour avec succès');
        queryClient.invalidateQueries(orpc.profile.getAll.queryOptions());
      },
      onError: (error) => {
        toast.error(`Erreur lors de la mise à jour: ${error.message}`);
      }
    })
  );
}
