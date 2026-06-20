'use client';

import { orpc } from '@/lib/orpc';
import { useDebounce } from '@repo/ui/hooks/use-debounce';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

export function useGlobalSearch() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  const searchQuery = useQuery(
    orpc.search.global.queryOptions({
      input: { query: debouncedQuery },
      enabled: debouncedQuery.length >= 2,
      staleTime: 30000
    })
  );

  return {
    query,
    setQuery,
    data: searchQuery.data,
    isLoading: searchQuery.isLoading,
    error: searchQuery.error,
    hasResults: Boolean(
      searchQuery.data &&
        (searchQuery.data.documents.length > 0 ||
          searchQuery.data.doctors.length > 0 ||
          searchQuery.data.appointments.length > 0 ||
          searchQuery.data.diagnoses.length > 0)
    )
  };
}
