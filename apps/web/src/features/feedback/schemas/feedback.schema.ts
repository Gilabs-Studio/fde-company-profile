import { z } from "zod";

export const createFeedbackSchema = z.object({
  category: z.enum(["saran", "bug", "pengalaman", "lainnya"], {
    message: "Pilih kategori masukan yang tersedia.",
  }),
  message: z
    .string()
    .trim()
    .min(5, "Pesan masukan minimal 5 karakter.")
    .max(2000, "Pesan masukan maksimal 2000 karakter."),
});

export type CreateFeedbackSchemaInput = z.infer<typeof createFeedbackSchema>;
