'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoAppointments, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useAppointments = () => {
  const currentMemberQuery = useCurrentMember();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'appointments'],
          queryFn: async () => demoAppointments
        }
      : orpc.appointment.getAll.queryOptions({
          enabled:
            !!currentMemberQuery.data?.appointmentAccessLevel &&
            currentMemberQuery.data?.appointmentAccessLevel !== 'NONE'
        })
  );
};
