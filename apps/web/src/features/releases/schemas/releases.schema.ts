import { z } from 'zod';

export const releaseKindSchema = z.enum(['feature', 'improvement', 'bugfix'], {
  errorMap: () => ({
    message: 'Jenis item harus berupa Fitur, Peningkatan, atau Perbaikan Bug.',
  }),
});

export const releaseItemSchema = z.object({
  id: z.string().optional(),
  title_snapshot: z.string().trim().min(1, 'Judul item wajib diisi.'),
  kind: releaseKindSchema,
  request_ref: z.string().trim().optional().default(''),
  note: z.string().trim().optional().default(''),
  sort_order: z.number().int().optional().default(0),
});

export const createReleaseSchema = z
  .object({
    title: z.string().trim().min(1, 'Judul catatan rilis wajib diisi.'),
    summary: z.string().trim().default(''),
    period_start: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal mulai harus YYYY-MM-DD (cth: 2026-11-01).'),
    period_end: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal selesai harus YYYY-MM-DD (cth: 2026-11-07).'),
    items: z.array(releaseItemSchema).default([]),
  })
  .refine((data) => data.period_start <= data.period_end, {
    message: 'Tanggal mulai rilis tidak boleh lebih lambat dari tanggal selesai.',
    path: ['period_end'],
  });

export const updateReleaseSchema = z
  .object({
    title: z.string().trim().min(1, 'Judul catatan rilis wajib diisi.').optional(),
    summary: z.string().trim().optional(),
    period_start: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal mulai harus YYYY-MM-DD.')
      .optional(),
    period_end: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal selesai harus YYYY-MM-DD.')
      .optional(),
    items: z.array(releaseItemSchema).optional(),
  })
  .refine(
    (data) => {
      if (data.period_start && data.period_end) {
        return data.period_start <= data.period_end;
      }
      return true;
    },
    {
      message: 'Tanggal mulai rilis tidak boleh lebih lambat dari tanggal selesai.',
      path: ['period_end'],
    }
  );

export type CreateReleaseFormValues = z.infer<typeof createReleaseSchema>;
export type UpdateReleaseFormValues = z.infer<typeof updateReleaseSchema>;
export type ReleaseItemFormValues = z.infer<typeof releaseItemSchema>;
