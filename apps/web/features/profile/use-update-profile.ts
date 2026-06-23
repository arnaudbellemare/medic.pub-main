'use client';

import { demoProfiles, getCurrentDemoProfile, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type { Profile } from '@repo/database/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

type DemoProfileUpdate = Partial<Profile> & { id: string };

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (values: DemoProfileUpdate) => {
            const writableDemoProfiles = demoProfiles as Profile[];
            const profileIndex = writableDemoProfiles.findIndex((profile) => profile.id === values.id);

            if (profileIndex === -1) {
              throw new Error('Demo profile not found');
            }

            const updatedProfile = {
              ...writableDemoProfiles[profileIndex],
              ...values,
              updatedAt: new Date().toISOString()
            } as Profile;

            writableDemoProfiles[profileIndex] = updatedProfile;
            return updatedProfile;
          },
          onSuccess: (updatedProfile) => {
            toast.success('Demo profile updated');
            queryClient.setQueryData(['demo', 'profile', updatedProfile.id], updatedProfile);
            queryClient.setQueryData<Profile[]>(['demo', 'profiles'], (profiles = demoProfiles) =>
              profiles.map((profile) => (profile.id === updatedProfile.id ? updatedProfile : profile))
            );

            if (getCurrentDemoProfile().id === updatedProfile.id) {
              queryClient.setQueryData(['demo', 'currentProfile'], updatedProfile);
            }
          },
          onError: (error) => {
            toast.error(`Erreur lors de la mise à jour: ${error.message}`);
          }
        }
      : orpc.profile.update.mutationOptions({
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
