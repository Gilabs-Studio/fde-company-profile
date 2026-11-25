import { z } from 'zod';

export const updatePreferenceSchema = z.object({
  key: z.string().min(1, 'Kunci preferensi tidak boleh kosong'),
  enabled: z.boolean(),
});

export type UpdatePreferenceSchema = z.infer<typeof updatePreferenceSchema>;
