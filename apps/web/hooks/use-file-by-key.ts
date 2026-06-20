'use client';

import { orpc } from '@/lib/orpc';
import { useQuery } from '@tanstack/react-query';

export function useFileByKey(key?: string) {
  return useQuery(
    orpc.file.getOne.queryOptions({
      input: { key: key! },
      enabled: !!key
    })
  );
}
