import { z } from 'zod';

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ACCEPTED_FILE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'application/pdf',
];

/**
 * Validasi penugasan paket langganan ke organisasi (oleh staf)
 */
export const assignPlanSchema = z.object({
  plan_id: z.string().min(1, 'Pilih paket langganan yang valid'),
});

export type AssignPlanFormValues = z.infer<typeof assignPlanSchema>;

/**
 * Validasi baris item tagihan
 */
export const invoiceItemSchema = z.object({
  description: z.string().trim().min(1, 'Deskripsi item tidak boleh kosong'),
  qty: z.coerce.number().int().min(1, 'Kuantitas minimal 1'),
  unit_price: z.coerce.number().int().min(0, 'Harga satuan tidak boleh negatif'),
});

/**
 * Validasi pembuatan tagihan (oleh staf)
 */
export const createInvoiceSchema = z.object({
  period_start: z.string().min(1, 'Tanggal awal periode wajib diisi'),
  period_end: z.string().min(1, 'Tanggal akhir periode wajib diisi'),
  due_date: z.string().min(1, 'Tanggal jatuh tempo wajib diisi'),
  items: z.array(invoiceItemSchema).min(1, 'Tagihan harus memiliki minimal satu item'),
});

export type CreateInvoiceFormValues = z.infer<typeof createInvoiceSchema>;

/**
 * Validasi penolakan bukti pembayaran (staf wajib menyertakan catatan peninjauan)
 */
export const rejectPaymentSchema = z.object({
  review_note: z
    .string()
    .trim()
    .min(5, 'Catatan penolakan wajib diisi minimal 5 karakter agar klien mendapat penjelasan yang jelas'),
});

export type RejectPaymentFormValues = z.infer<typeof rejectPaymentSchema>;

/**
 * Validasi berkas bukti transfer pembayaran
 */
export const uploadPaymentProofSchema = z.object({
  file: z
    .custom<File>((val) => typeof window !== 'undefined' && val instanceof File, {
      message: 'Berkas bukti pembayaran wajib dipilih',
    })
    .refine((file) => file.size <= MAX_FILE_SIZE, {
      message: 'Ukuran berkas maksimal adalah 5 MB',
    })
    .refine((file) => ACCEPTED_FILE_TYPES.includes(file.type), {
      message: 'Format berkas harus berupa PNG, JPG, JPEG, atau PDF',
    }),
});

export type UploadPaymentProofFormValues = z.infer<typeof uploadPaymentProofSchema>;
