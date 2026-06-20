'use client';

import { isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type { MedicalDeviceImport } from '@repo/database/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

type DemoReviewInput = {
  id: string;
  status: 'MATCHED' | 'IMPORTED' | 'DUPLICATE' | 'FAILED';
  errorMessage?: string;
  importedDocumentId?: string;
  matchedProfileId?: string;
};

export const useMarkDeviceImportReviewed = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: DemoReviewInput) => input,
          onSuccess: (input: DemoReviewInput) => {
            const updatedAt = new Date().toISOString();

            queryClient.setQueryData(['demo', 'deviceReviewQueue'], (imports: MedicalDeviceImport[] | undefined) =>
              imports ? imports.filter((deviceImport) => deviceImport.id !== input.id) : imports
            );
            queryClient.setQueryData(['demo', 'deviceImports'], (imports: MedicalDeviceImport[] | undefined) =>
              imports
                ? imports.map((deviceImport) =>
                    deviceImport.id === input.id
                      ? {
                          ...deviceImport,
                          status: input.status,
                          errorMessage: input.errorMessage ?? null,
                          importedDocumentId: input.importedDocumentId ?? deviceImport.importedDocumentId,
                          matchedProfileId: input.matchedProfileId ?? deviceImport.matchedProfileId,
                          processedAt: updatedAt,
                          updatedAt
                        }
                      : deviceImport
                  )
                : imports
            );
            toast.success('Demo device import reviewed');
          }
        }
      : (orpc.device.markImportReviewed.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.device.getReviewQueue.queryOptions());
            queryClient.invalidateQueries(orpc.device.getImports.queryOptions());
            toast.success('Device import reviewed');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};
