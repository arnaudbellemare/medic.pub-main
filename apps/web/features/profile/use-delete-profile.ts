'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export function useDeleteProfile() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation(
    orpc.profile.destroy.mutationOptions({
      onSuccess: () => {
        toast.success('Profil supprimé avec succès');
        queryClient.invalidateQueries(orpc.profile.getAll.queryOptions());
        router.push('/profiles');
      },
      onError: (error) => {
        toast.error(`Erreur lors de la suppression: ${error.message}`);
      }
    })
  );
}
