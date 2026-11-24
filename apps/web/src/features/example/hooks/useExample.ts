import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { exampleService } from '../services/example.service';
import type { CreateExampleItemInput } from '../types/example.types';

export const exampleKeys = {
  all: ['example'] as const,
  lists: () => [...exampleKeys.all, 'list'] as const,
};

export function useExampleItems() {
  return useQuery({
    queryKey: exampleKeys.lists(),
    queryFn: () => exampleService.listItems(),
  });
}

export function useCreateExampleItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateExampleItemInput) => exampleService.createItem(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: exampleKeys.lists() });
    },
  });
}
