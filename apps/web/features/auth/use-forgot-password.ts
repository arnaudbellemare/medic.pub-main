import { authClient } from '@/lib/auth-client';
import { useMutation } from '@tanstack/react-query';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.medic.pub';

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      return await authClient.requestPasswordReset({
        email,
        redirectTo: `${appUrl}/reset-password`
      });
    }
  });
};
