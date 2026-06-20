'use client';

import { orpc } from '@/lib/orpc';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useSummarizeDocument = () => {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.reviewItem.summarizeDocument.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(orpc.reviewItem.getQueue.queryOptions({ input: {} }));
      }
    })
  );
};
