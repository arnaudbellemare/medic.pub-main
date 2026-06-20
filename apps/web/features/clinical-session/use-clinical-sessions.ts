'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoClinicalSessions, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useClinicalSessions = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'clinicalSessions'],
          queryFn: async () => demoClinicalSessions
        }
      : orpc.clinicalSession.getAll.queryOptions({
          input: {},
          enabled:
            !!currentMemberQuery.data &&
            (currentMemberQuery.data.diagnosisAccessLevel !== 'NONE' ||
              currentMemberQuery.data.documentAccessLevel !== 'NONE')
        })
  );
};
