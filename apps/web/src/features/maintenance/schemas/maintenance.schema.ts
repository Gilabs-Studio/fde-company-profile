import { z } from 'zod';

export const createDeployRequestSchema = z.object({
  request_ref: z.string().optional(),
  request_title_snapshot: z.string().optional(),
  app_name: z
    .string()
    .trim()
    .min(2, 'Nama aplikasi minimal 2 karakter.')
    .max(120, 'Nama aplikasi maksimal 120 karakter.'),
  hosting_type: z.enum(['gilabs', 'client']),
  requested_tier: z.enum(['static', 'basic', 'standard', 'business', 'critical']).optional(),
  requested_spec: z.string().trim().max(160, 'Spesifikasi maksimal 160 karakter.').optional(),
  domain: z.string().trim().max(200, 'Domain maksimal 200 karakter.').optional(),
  target_go_live_date: z.string().optional(),
  emergency_contact: z
    .string()
    .trim()
    .min(6, 'Kontak darurat wajib diisi (minimal 6 karakter).')
    .max(80, 'Kontak darurat maksimal 80 karakter.'),
  client_note: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter.').optional(),
});

export const staffAppSchema = z.object({
  org_id: z.string().trim().min(1, 'Pilih organisasi klien.'),
  server_id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, 'Nama aplikasi minimal 2 karakter.')
    .max(120, 'Nama aplikasi maksimal 120 karakter.'),
  logo_url: z.string().trim().max(300, 'URL logo maksimal 300 karakter.').optional(),
  app_url: z.string().trim().max(300, 'URL aplikasi maksimal 300 karakter.').optional(),
  repo_url: z.string().trim().max(300, 'URL repositori maksimal 300 karakter.').optional(),
  stack: z.string().trim().max(120, 'Stack maksimal 120 karakter.').optional(),
  hosting_type: z.enum(['gilabs', 'client']),
  tier: z.enum(['static', 'basic', 'standard', 'business', 'critical']),
  monthly_price_idr: z.coerce.number().min(0, 'Biaya bulanan tidak boleh negatif.'),
  third_party_cost_idr: z.coerce.number().min(0, 'Estimasi pihak ketiga tidak boleh negatif.'),
  included_hours: z.coerce.number().int().min(0, 'Jatah jam tidak boleh negatif.'),
  used_hours: z.coerce.number().int().min(0, 'Jam terpakai tidak boleh negatif.').optional(),
  current_version: z.string().trim().min(1, 'Versi terpasang wajib diisi.'),
  latest_version: z.string().trim().optional(),
  health_status: z.enum(['healthy', 'attention', 'incident', 'maintenance']),
  uptime_status: z.enum(['up', 'degraded', 'down', 'unknown']),
  ssl_expires_at: z.string().optional(),
  domain_expires_at: z.string().optional(),
  status: z.enum(['active', 'paused', 'archived']).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateLogSchema = z.object({
  kind: z.enum(['feature', 'improvement', 'bugfix', 'security', 'version', 'backup', 'ssl', 'incident']),
  version_label: z.string().trim().max(60).optional(),
  summary: z
    .string()
    .trim()
    .min(4, 'Ringkasan pembaruan minimal 4 karakter.')
    .max(500, 'Ringkasan maksimal 500 karakter.'),
});

export const createAppTicketSchema = z.object({
  kind: z.enum(['bug', 'improvement']),
  title: z
    .string()
    .trim()
    .min(3, 'Judul minimal 3 karakter.')
    .max(160, 'Judul maksimal 160 karakter.'),
  description: z.string().trim().max(2000, 'Deskripsi maksimal 2000 karakter.').optional(),
});

export const resolveAppTicketSchema = z.object({
  kind: z.enum(['feature', 'improvement', 'bugfix', 'security', 'version', 'backup', 'ssl', 'incident']),
  version_label: z.string().trim().max(60).optional(),
  summary: z
    .string()
    .trim()
    .min(4, 'Catatan penyelesaian minimal 4 karakter.')
    .max(500, 'Catatan maksimal 500 karakter.'),
});

export const serverSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama VPS minimal 2 karakter.')
    .max(80, 'Nama VPS maksimal 80 karakter.'),
  provider: z.string().trim().max(80).optional(),
  region: z.string().trim().max(80).optional(),
  ip_address: z.string().trim().max(80).optional(),
  vcpu: z.coerce.number().int().min(1, 'vCPU minimal 1.'),
  ram_gb: z.coerce.number().int().min(1, 'RAM minimal 1 GB.'),
  disk_gb: z.coerce.number().int().min(1, 'Disk minimal 1 GB.'),
  os_info: z.string().trim().max(80).optional(),
  monthly_cost_idr: z.coerce.number().min(0, 'Biaya bulanan tidak boleh negatif.'),
  status: z.enum(['healthy', 'warning', 'maintenance', 'offline']),
  notes: z.string().trim().max(500).optional(),
});
