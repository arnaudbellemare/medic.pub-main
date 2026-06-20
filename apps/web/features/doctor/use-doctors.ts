'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoDoctor, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useDoctors = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'doctors'],
          queryFn: async () => [demoDoctor]
        }
      : orpc.doctor.getAll.queryOptions({
          enabled: !!currentMemberQuery.data?.doctorAccessLevel && currentMemberQuery.data?.doctorAccessLevel !== 'NONE'
        })
  );
};
