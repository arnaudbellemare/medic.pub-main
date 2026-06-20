'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useDiagnoses = () => {
  return useQuery(orpc.diagnosis.getAll.queryOptions({ input: { limit: 100, offset: 0 } }));
};
