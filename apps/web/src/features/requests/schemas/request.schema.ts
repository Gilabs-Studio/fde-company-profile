import { z } from 'zod';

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
});

export type CreateRequestFormValues = z.infer<typeof createRequestSchema>;

export const updateRequestSchema = createRequestSchema.partial();
export type UpdateRequestFormValues = z.infer<typeof updateRequestSchema>;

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
