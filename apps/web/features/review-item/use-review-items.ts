'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export const useReviewItems = () => {
  return useQuery(orpc.reviewItem.getQueue.queryOptions({ input: {} }));
};
