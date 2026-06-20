'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useDoctorById(id?: string) {
  return useQuery(orpc.doctor.getById.queryOptions({ input: { id: id! }, enabled: !!id }));
}
