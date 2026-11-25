import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  RequestFilterParams,
  RequestStatus,
  RequestKind,
  RequestPriority,
} from '../types/request.types';

export function useRequestFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters: RequestFilterParams = React.useMemo(() => {
    const statusParam = searchParams.get('status') as RequestStatus | 'all' | null;
    const kindParam = searchParams.get('kind') as RequestKind | 'all' | null;
    const priorityParam = searchParams.get('priority') as RequestPriority | 'all' | null;
    const qParam = searchParams.get('q');
    const pageParam = searchParams.get('page');
    const sortParam = searchParams.get('sort');
    const viewParam = searchParams.get('view') as 'table' | 'board' | null;

    return {
      status: statusParam || 'all',
      kind: kindParam || 'all',
      priority: priorityParam || 'all',
      q: qParam || '',
      sort: sortParam || 'created_desc',
      page: pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1,
      per_page: 20,
      view: viewParam || 'table',
    };
  }, [searchParams]);

  const updateFilters = React.useCallback(
    (newFilters: Partial<RequestFilterParams>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);

        for (const [key, value] of Object.entries(newFilters)) {
          if (value === undefined || value === '' || value === 'all') {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        }

        // Reset page to 1 if filter criteria changed (excluding explicit page or view changes)
        if (
          newFilters.status !== undefined ||
          newFilters.kind !== undefined ||
          newFilters.priority !== undefined ||
          newFilters.q !== undefined ||
          newFilters.sort !== undefined
        ) {
          if (newFilters.page === undefined) {
            next.set('page', '1');
          }
        }

        return next;
      });
    },
    [setSearchParams]
  );

  const setFilter = React.useCallback(
    (key: keyof RequestFilterParams, value: unknown) => {
      updateFilters({ [key]: value });
    },
    [updateFilters]
  );

  const setPage = React.useCallback(
    (page: number) => {
      updateFilters({ page });
    },
    [updateFilters]
  );

  const resetFilters = React.useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  return {
    filters,
    updateFilters,
    setFilter,
    setPage,
    resetFilters,
  };
}
