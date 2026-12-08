import { z } from "zod";

export const mahasiswaBriefSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Masukkan nama lengkap minimal 2 karakter." })
    .max(80, { message: "Nama lengkap maksimal 80 karakter." }),
  campus: z
    .string()
    .trim()
    .min(2, { message: "Masukkan asal kampus atau program studi." })
    .max(120, { message: "Nama kampus maksimal 120 karakter." }),
  projectType: z.enum(["crud-web", "dynamic-landing"], {
    message: "Pilih salah satu jenis proyek.",
  }),
  summary: z
    .string()
    .trim()
    .min(10, {
      message: "Ceritakan gambaran singkat proyek minimal 10 karakter agar tim bisa menilai scope.",
    })
    .max(500, { message: "Gambaran proyek maksimal 500 karakter." }),
  addons: z.array(z.enum(["walkthrough", "extra-module"])),
});

export type MahasiswaBriefSchemaInput = z.infer<typeof mahasiswaBriefSchema>;
