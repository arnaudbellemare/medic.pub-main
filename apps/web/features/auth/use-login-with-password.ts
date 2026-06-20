import { authClient } from '@/lib/auth-client';
import {
  getActiveDemoMember,
  getActiveDemoUser,
  getDemoPersonaForCredentials,
  isLocalDemoEnabled,
  startDemoSession
} from '@/lib/demo-auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

export const useLoginWithPassword = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      try {
        const demoPersona = getDemoPersonaForCredentials({ email, password });

        if (isLocalDemoEnabled() && demoPersona) {
          startDemoSession(demoPersona);
          queryClient.clear();
          queryClient.setQueryData(['currentUser'], getActiveDemoUser());
          queryClient.setQueryData(['demo', 'currentMember'], getActiveDemoMember());
          router.push(demoPersona === 'patient' ? '/portal' : '/dashboard');
          return { data: { user: null }, error: null };
        }

        const result = await authClient.signIn.email({
          email,
          password
        });

        await queryClient.refetchQueries({ queryKey: ['currentUser'] });

        router.push('/dashboard');

        return result;
      } catch (error) {
        console.error('Login error:', error);
        throw error;
      }
    }
  });
};
