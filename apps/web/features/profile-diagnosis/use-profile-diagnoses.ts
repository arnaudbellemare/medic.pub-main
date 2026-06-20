'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoProfileDiagnoses, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useProfileDiagnoses = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery<any[]>(
    isDemo
      ? {
          queryKey: ['demo', 'profileDiagnoses'],
          queryFn: async () => demoProfileDiagnoses
        }
      : (orpc.profileDiagnosis.getAll.queryOptions({
          enabled:
            !!currentMemberQuery.data?.diagnosisAccessLevel && currentMemberQuery.data?.diagnosisAccessLevel !== 'NONE'
        }) as any)
  );
};
