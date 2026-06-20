'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useSearchDiagnoses(query: string) {
  return useQuery(orpc.diagnosis.search.queryOptions({ input: { query }, enabled: query.length >= 4 }));
}
