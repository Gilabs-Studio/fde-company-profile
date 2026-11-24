import { z } from 'zod';
import { apiClient } from '@/shared/lib/apiClient';
import { exampleItemSchema } from '../schemas/example.schema';
import type { ExampleItem, CreateExampleItemInput } from '../types/example.types';

export const exampleService = {
  async listItems(): Promise<ExampleItem[]> {
    const response = await apiClient<ExampleItem[]>(
      '/api/v1/example/items',
      { method: 'GET' },
      z.array(exampleItemSchema)
    );
    return response.data;
  },

  async createItem(input: CreateExampleItemInput): Promise<ExampleItem> {
    const response = await apiClient<ExampleItem>(
      '/api/v1/example/items',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      exampleItemSchema
    );
    return response.data;
  },
};
