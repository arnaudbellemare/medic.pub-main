'use client';

import { demoProfile, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type { StockItem } from '@repo/database/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

type DemoStockItemInput = Omit<StockItem, 'id' | 'profileId' | 'createdAt' | 'updatedAt' | 'deletedAt'>;

export const useCreateStockItem = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: DemoStockItemInput) => input,
          onSuccess: (input: DemoStockItemInput) => {
            const now = new Date().toISOString();
            const newItem: StockItem = {
              ...input,
              id: `demo-stock-item-${Date.now()}`,
              profileId: demoProfile.id,
              createdAt: now,
              updatedAt: now,
              deletedAt: null
            };

            queryClient.setQueryData(['demo', 'stockItems'], (items: StockItem[] | undefined) =>
              items ? [newItem, ...items] : [newItem]
            );
            toast.success('Demo stock item created');
          }
        }
      : (orpc.stock.createItem.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.stock.getItems.queryOptions({ input: {} }));
            toast.success('Stock item created');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};
