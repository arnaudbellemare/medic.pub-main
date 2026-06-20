'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useProfileDiagnosisById(id?: string) {
  return useQuery(orpc.profileDiagnosis.getById.queryOptions({ input: { id: id! }, enabled: !!id }));
}
