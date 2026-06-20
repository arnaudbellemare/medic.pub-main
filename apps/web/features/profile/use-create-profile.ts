'use client';

import { orpc } from '@/lib/orpc';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

export function useCreateProfile() {
  return useMutation(
    orpc.profile.create.mutationOptions({
      onSuccess: () => {
        toast.success('Profil créé avec succès');
      },
      onError: (error) => {
        toast.error(`Erreur lors de la création: ${error.message}`);
      }
    })
  );
}
