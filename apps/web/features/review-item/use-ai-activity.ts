'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useAiActivity = () => {
  return useQuery(orpc.reviewItem.getAiActivity.queryOptions({ input: { locale: 'en' } }));
};

