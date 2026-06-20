'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useAppointmentById(id?: string) {
  return useQuery(orpc.appointment.getById.queryOptions({ input: { id: id! }, enabled: !!id }));
}
