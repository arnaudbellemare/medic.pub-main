'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoStockMovements, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useStockMovements = () => {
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
          queryKey: ['demo', 'stockMovements'],
          queryFn: async () => demoStockMovements
        }
      : orpc.stock.getMovements.queryOptions({
          input: {},
          enabled: canReadStock
        })
  );
};
