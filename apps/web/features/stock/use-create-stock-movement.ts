'use client';

import { demoProfile, demoUser, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type { StockItem, StockMovement } from '@repo/database/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

type DemoStockMovementInput = {
  itemId: string;
  type: StockMovement['type'];
  quantity: number;
  reason: string;
  reference?: string;
};

export const useCreateStockMovement = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: DemoStockMovementInput) => input,
          onSuccess: (input: DemoStockMovementInput) => {
            const now = new Date().toISOString();
            const movement: StockMovement = {
              id: `demo-stock-movement-${Date.now()}`,
              itemId: input.itemId,
              profileId: demoProfile.id,
              type: input.type,
              quantity: input.quantity,
              reason: input.reason,
              reference: input.reference ?? null,
              performedBy: demoUser.id,
              occurredAt: now,
              createdAt: now,
              updatedAt: now,
              deletedAt: null
            };
            const quantityDelta = input.type === 'RECEIVE' ? input.quantity : -input.quantity;

            queryClient.setQueryData(['demo', 'stockMovements'], (movements: StockMovement[] | undefined) =>
              movements ? [movement, ...movements] : [movement]
            );
            queryClient.setQueryData(['demo', 'stockItems'], (items: StockItem[] | undefined) =>
              items?.map((item) =>
                item.id === input.itemId
                  ? {
                      ...item,
                      quantityOnHand: Math.max(0, item.quantityOnHand + quantityDelta),
                      updatedAt: now
                    }
                  : item
              )
            );
            toast.success('Demo stock movement recorded');
          }
        }
      : (orpc.stock.createMovement.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.stock.getItems.queryOptions({ input: {} }));
            queryClient.invalidateQueries(orpc.stock.getMovements.queryOptions({ input: {} }));
            toast.success('Stock movement recorded');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};
