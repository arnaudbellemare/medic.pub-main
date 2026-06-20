'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoStockItems, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useStockItems = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();
  const canReadStock =
    !!currentMemberQuery.data?.clinicRole &&
    ['ADMIN', 'DOCTOR', 'NURSE', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'].includes(
      currentMemberQuery.data.clinicRole
    );

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'stockItems'],
          queryFn: async () => demoStockItems
        }
      : orpc.stock.getItems.queryOptions({
          input: {},
          enabled: canReadStock
        })
  );
};
