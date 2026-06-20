'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoDocuments, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useDocuments = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'documents'],
          queryFn: async () => demoDocuments
        }
      : orpc.document.getAll.queryOptions({
          input: {},
          enabled:
            !!currentMemberQuery.data?.documentAccessLevel && currentMemberQuery.data?.documentAccessLevel !== 'NONE'
        })
  );
};
