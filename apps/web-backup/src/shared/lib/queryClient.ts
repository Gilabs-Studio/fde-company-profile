import { QueryClient } from '@tanstack/react-query';
import { ApiClientError } from './apiClient';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 menit data dianggap segar
      gcTime: 5 * 60 * 1000, // 5 menit garbage collection
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // Jangan mengulang request jika error merupakan 4xx (client error)
        if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failureCount < 3;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
