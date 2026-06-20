import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: (process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.medic.pub') + '/auth',
  user: {
    additionalFields: {
      selectedProfileId: {
        type: 'string',
        required: false,
        defaultValue: null
      }
    }
  }
});
