import { z } from 'zod';

export const exampleItemSchema = z.object({
  id: z.string(),
  org_id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const createExampleItemSchema = z.object({
  name: z.string().min(1, 'Nama item wajib diisi.'),
  description: z.string().optional(),
});
