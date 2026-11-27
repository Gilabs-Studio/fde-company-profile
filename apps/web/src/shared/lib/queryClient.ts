import { QueryClient } from "@tanstack/react-query";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 1000 * 60 * 2,
        gcTime: 1000 * 60 * 10,
      },
    },
  });
}

export const queryClient = createQueryClient();
