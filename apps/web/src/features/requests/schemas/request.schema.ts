import { z } from 'zod';

export const uiStyleSchema = z.enum(
  ['clean', 'modern', 'maximal', 'normal', 'glassmorphic', 'clay', 'custom'],
  {
    errorMap: () => ({ message: 'Pilih gaya UI yang valid' }),
  }
);

export const requestKindSchema = z.enum(
  ['feature', 'bug', 'improvement', 'integration', 'question'],
  {
    errorMap: () => ({ message: 'Pilih jenis request yang valid' }),
  }
);

export const colorThemePresetSchema = z.enum([
  'obsidian',
  'blue',
  'emerald',
  'amber',
  'rose',
  'violet',
]);

export const colorThemeSchema = z.union(
  [
    colorThemePresetSchema,
    z.string().regex(/^#[0-9a-fA-F]{6}$/),
  ],
  {
    errorMap: () => ({ message: 'Pilih tema warna atau hex #RRGGBB yang valid' }),
  }
);

export const optionalPaletteColorSchema = z.union([
  z.literal(''),
  z.string().regex(/^#[0-9a-fA-F]{6}$/),
  colorThemePresetSchema,
]).optional().default('');

export const roadmapItemSchema = z.object({
  id: z.string().default(''),
  title: z.string().trim().min(2, 'Judul fitur minimal 2 karakter'),
  description: z.string().trim().max(1000, 'Deskripsi fitur maksimal 1000 karakter').optional().default(''),
  kind: requestKindSchema.optional().default('feature'),
  priority_order: z.number().int().min(1).default(1),
  done: z.boolean().default(false),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  completion_note: z.string().optional(),
  completed_at: z.string().optional(),
  proof_asset_id: z.string().optional(),
  proof_asset_name: z.string().optional(),
  proof_expires_at: z.string().optional(),
});

export function isValidGoogleDriveUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'drive.google.com' || host === 'docs.google.com';
  } catch {
    return false;
  }
}

export const referenceMediaItemSchema = z
  .object({
    asset_id: z.string().optional().default(''),
    external_url: z.string().optional(),
    original_name: z.string().min(1),
    mime_type: z.string().min(1),
    size_bytes: z.number().nonnegative(),
    group_label: z.string().optional(),
    status: z.enum(['active', 'expired', 'deleted']).optional(),
    purged_at: z.string().optional(),
    expires_at: z.string().optional().default(''),
    db_purge_at: z.string().optional().default(''),
    created_at: z.string().optional(),
  })
  .refine(
    (item) =>
      item.asset_id.trim().length > 0 ||
      Boolean(item.external_url && isValidGoogleDriveUrl(item.external_url)),
    {
      message:
        'Media referensi harus memiliki asset_id atau tautan Google Drive yang valid',
    }
  );

export const createRequestSchema = z.object({
  title: z
    .string({ required_error: 'Judul request wajib diisi' })
    .trim()
    .min(3, 'Judul request minimal 3 karakter')
    .max(120, 'Judul request maksimal 120 karakter'),
  description: z
    .string({ required_error: 'Deskripsi request wajib diisi' })
    .trim()
    .min(10, 'Deskripsi request minimal 10 karakter'),
  acceptance_criteria: z.string().optional().default(''),
  kind: requestKindSchema.optional().default('feature'),
  priority: z
    .enum(['low', 'normal', 'high', 'urgent'], {
      errorMap: () => ({ message: 'Pilih prioritas yang valid' }),
    })
    .default('normal'),
  ui_style: uiStyleSchema.default('normal'),
  ui_style_note: z
    .string()
    .trim()
    .max(300, 'Catatan gaya UI maksimal 300 karakter')
    .optional()
    .default(''),
  color_theme: colorThemeSchema.default('obsidian'),
  secondary_color: optionalPaletteColorSchema,
  accent_color: optionalPaletteColorSchema,
  roadmap_items: z.array(roadmapItemSchema).optional().default([]),
  reference_media: z.array(referenceMediaItemSchema).optional().default([]),
});

export type CreateRequestFormValues = z.infer<typeof createRequestSchema>;

export const updateRequestSchema = createRequestSchema.partial().extend({
  target_start_date: z.string().optional(),
  target_end_date: z.string().optional(),
  estimated_duration: z.string().optional(),
  developer_note: z.string().optional(),
  clear_client_reordered: z.boolean().optional(),
});
export type UpdateRequestFormValues = z.infer<typeof updateRequestSchema>;

export const confirmEstimateSchema = z
  .object({
    estimated_duration: z.string().trim().max(160, 'Estimasi waktu maksimal 160 karakter').optional().default(''),
    developer_note: z.string().trim().optional().default(''),
    target_start_date: z.string().trim().optional().default(''),
    target_end_date: z.string().trim().optional().default(''),
    roadmap_items: z.array(roadmapItemSchema).default([]),
    auto_plan: z.boolean().default(true),
  })
  .refine(
    (data) =>
      data.estimated_duration.trim().length >= 2 ||
      (data.target_start_date.trim().length > 0 &&
        data.target_end_date.trim().length > 0 &&
        data.target_end_date >= data.target_start_date),
    {
      message: 'Isi rentang tanggal mulai-selesai atau estimasi waktu',
      path: ['estimated_duration'],
    }
  );

export type ConfirmEstimateFormValues = z.infer<typeof confirmEstimateSchema>;

export const revisionNotesSchema = z.object({
  notes: z
    .string({ required_error: 'Catatan revisi wajib diisi' })
    .trim()
    .min(5, 'Catatan revisi minimal 5 karakter'),
});

export type RevisionNotesFormValues = z.infer<typeof revisionNotesSchema>;

export const commentSchema = z.object({
  body: z
    .string({ required_error: 'Isi komentar tidak boleh kosong' })
    .trim()
    .min(1, 'Isi komentar tidak boleh kosong'),
  is_internal: z.boolean().optional().default(false),
});

export type CommentFormValues = z.infer<typeof commentSchema>;
