'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useDiagnosisById(id?: string) {
  return useQuery(orpc.diagnosis.getById.queryOptions({ input: { id: id! }, enabled: !!id }));
}
