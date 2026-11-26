import { z } from 'zod';

export const uploadAssetFormSchema = z.object({
  category: z.enum(['source_code', 'feature_proof', 'client_reference']),
  org_id: z.string().optional(),
  request_ref: z.string().optional(),
  request_title_snapshot: z.string().optional(),
  version_label: z.string().max(40, 'Versi maksimal 40 karakter').optional(),
  note: z.string().max(500, 'Catatan maksimal 500 karakter').optional(),
});

export type UploadAssetFormValues = z.infer<typeof uploadAssetFormSchema>;
