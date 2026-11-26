import { z } from 'zod';

export const workspaceMessageSchema = z.object({
  channel: z.string().trim().min(1).default('general'),
  request_ref: z.string().trim().optional().default(''),
  request_title_snapshot: z.string().trim().optional().default(''),
  body: z
    .string({ required_error: 'Pesan tidak boleh kosong' })
    .trim()
    .min(1, 'Pesan tidak boleh kosong')
    .max(4000, 'Pesan maksimal 4000 karakter'),
});

export type WorkspaceMessageFormValues = z.infer<typeof workspaceMessageSchema>;
