'use client';

import { queryClient } from '@/lib/orpc';
import { Toaster } from '@repo/ui/components/toaster';
import { QueryClientProvider } from '@tanstack/react-query';
import React, { PropsWithChildren } from 'react';

export const Providers = ({ children }: PropsWithChildren) => {
  return (
    <>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>

      <Toaster position='top-right' richColors />
    </>
  );
};
