import { z } from 'zod';

export const workspaceMessageAttachmentSchema = z.object({
  asset_id: z.string().min(1),
  original_name: z.string().min(1),
  mime_type: z.string().min(1),
  size_bytes: z.number().nonnegative(),
  category: z.string().min(1),
  version_label: z.string().optional(),
  expires_at: z.string(),
  db_purge_at: z.string(),
});

export const workspaceMessageSchema = z
  .object({
    channel: z.string().trim().min(1).default('general'),
    request_ref: z.string().trim().optional().default(''),
    request_title_snapshot: z.string().trim().optional().default(''),
    body: z.string().trim().max(4000, 'Pesan maksimal 4000 karakter').optional().default(''),
    attachments: z.array(workspaceMessageAttachmentSchema).optional(),
  })
  .refine((val) => val.body.length > 0 || (val.attachments && val.attachments.length > 0), {
    message: 'Pesan atau lampiran media wajib diisi',
    path: ['body'],
  });

export type WorkspaceMessageFormValues = z.infer<typeof workspaceMessageSchema>;
