import { z } from 'zod';

export const uiStyleSchema = z.enum(['clean', 'modern', 'maximal', 'normal'], {
  errorMap: () => ({ message: 'Pilih gaya UI yang valid' }),
});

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
  kind: z.enum(['feature', 'bug', 'improvement', 'integration', 'question'], {
    errorMap: () => ({ message: 'Pilih jenis request yang valid' }),
  }),
  priority: z
    .enum(['low', 'normal', 'high', 'urgent'], {
      errorMap: () => ({ message: 'Pilih prioritas yang valid' }),
    })
    .default('normal'),
  ui_style: uiStyleSchema.default('normal'),
  color_theme: colorThemeSchema.default('obsidian'),
});

export type CreateRequestFormValues = z.infer<typeof createRequestSchema>;

export const updateRequestSchema = createRequestSchema.partial();
export type UpdateRequestFormValues = z.infer<typeof updateRequestSchema>;

export const roadmapItemSchema = z.object({
  id: z.string().default(''),
  title: z.string().trim().min(2, 'Judul fitur minimal 2 karakter'),
  priority_order: z.number().int().min(1).default(1),
  done: z.boolean().default(false),
});

export const confirmEstimateSchema = z.object({
  estimated_duration: z
    .string({ required_error: 'Estimasi waktu wajib diisi' })
    .trim()
    .min(2, 'Estimasi waktu minimal 2 karakter')
    .max(160, 'Estimasi waktu maksimal 160 karakter'),
  developer_note: z.string().trim().optional().default(''),
  roadmap_items: z.array(roadmapItemSchema).default([]),
  auto_plan: z.boolean().default(true),
});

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
