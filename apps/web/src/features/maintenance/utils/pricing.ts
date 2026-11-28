import type {
  ComplexityAssessment,
  MaintenanceTier,
  TierSpec,
} from '../types/maintenance.types';

export const MAINTENANCE_TIER_CATALOG: TierSpec[] = [
  {
    code: 'static',
    tier_label: 'Tier 0',
    name: 'Static / Perpanjangan Tahunan',
    billing_cycle: 'yearly',
    min_monthly_idr: 450000,
    max_monthly_idr: 1500000,
    default_monthly_idr: 900000,
    default_setup_idr: 500000,
    included_hours: 2,
    hours_label: 'Perubahan teks sangat minim (2 jam/tahun)',
    examples: 'Landing page, company profile statis, portofolio',
    summary:
      'Perpanjangan domain & hosting statis, SSL otomatis, monitoring uptime dasar, perbaikan/ganti teks ringan.',
    features: [
      'Perpanjangan domain & static hosting',
      'SSL otomatis & monitoring uptime dasar',
      'Perbaikan atau ganti teks sangat minim',
      'Paket hemat dibayar 1x per tahun',
    ],
  },
  {
    code: 'basic',
    tier_label: 'Tier 1',
    name: 'Web Dinamis UMKM',
    billing_cycle: 'monthly',
    min_monthly_idr: 275000,
    max_monthly_idr: 1000000,
    default_monthly_idr: 650000,
    default_setup_idr: 750000,
    included_hours: 3,
    hours_label: 'Update konten & perbaikan bug ringan (kontrak min. 3-12 bulan)',
    examples: 'WordPress aktif, web custom ringan, katalog produk',
    summary:
      'Update CMS/plugin/dependensi, backup mingguan/bulanan, uptime & SSL monitoring, perbaikan bug ringan, update konten berkala.',
    features: [
      'Update CMS, plugin, & dependensi berkala',
      'Backup mingguan/bulanan & monitoring uptime/SSL',
      'Perbaikan bug ringan & update konten berkala',
      'Opsi kontrak 3-12 bulan untuk tarif termurah',
    ],
  },
  {
    code: 'standard',
    tier_label: 'Tier 2',
    name: 'Aplikasi Bisnis Menengah',
    billing_cycle: 'monthly',
    min_monthly_idr: 1500000,
    max_monthly_idr: 5000000,
    default_monthly_idr: 3000000,
    default_setup_idr: 1500000,
    included_hours: 8,
    hours_label: '4-15 jam dev/bulan',
    examples: 'Toko online, sistem booking, web app custom 1-3 modul, dashboard internal',
    summary:
      'Backup harian + uji restore, patch keamanan berkala, monitoring error, jatah 4-15 jam dev/bulan, SLA respon hari kerja (4-24 jam), laporan bulanan.',
    features: [
      'Backup harian + uji restore berkala',
      'Patch keamanan & monitoring error aplikasi',
      'Jatah 4-15 jam developer per bulan',
      'SLA respon hari kerja (4-24 jam) + laporan bulanan',
    ],
  },
  {
    code: 'business',
    tier_label: 'Tier 3',
    name: 'Sistem Operasional Aktif',
    billing_cycle: 'monthly',
    min_monthly_idr: 5000000,
    max_monthly_idr: 12000000,
    default_monthly_idr: 7500000,
    default_setup_idr: 3000000,
    included_hours: 20,
    hours_label: '15-25 jam dev/bulan',
    examples: 'POS, CRM, HRIS, aplikasi transaksi harian, integrasi API/payment',
    summary:
      'Monitoring 24/7, backup harian ke cloud terpisah, pemeriksaan kerentanan rutin, jatah 15-25 jam dev/bulan, SLA respon cepat (1-4 jam), dukungan prioritas.',
    features: [
      'Monitoring 24/7 & backup cloud terpisah',
      'Pemeriksaan kerentanan rutin & dukungan prioritas',
      'Jatah 15-25 jam developer per bulan',
      'SLA respon cepat (1-4 jam)',
    ],
  },
  {
    code: 'critical',
    tier_label: 'Tier 4',
    name: 'Enterprise & Mission-Critical',
    billing_cycle: 'monthly',
    min_monthly_idr: 12000000,
    max_monthly_idr: 25000000,
    is_open_ended_max: true,
    default_monthly_idr: 15000000,
    default_setup_idr: 5000000,
    included_hours: 35,
    hours_label: '30-40 jam dev/bulan',
    examples: 'ERP kompleks, multi-cabang, trafik tinggi, data sensitif/compliance',
    summary:
      'SLA tertulis (uptime 99.9%, respon <1 jam untuk insiden kritis), 30-40 jam dev/bulan, dedicated PM/engineer, staging & jendela rilis terjadwal, disaster recovery, siaga akhir pekan.',
    features: [
      'SLA tertulis: uptime 99.9%, respon insiden kritis <1 jam',
      '30-40 jam dev/bulan dengan dedicated PM/engineer',
      'Staging, jendela rilis terjadwal & disaster recovery',
      'Siaga akhir pekan & kesiapan compliance',
    ],
  },
];

export const CLIENT_SPEC_PRESETS = [
  'Static / Ringan (CDN / Shared)',
  'VPS Ringan (2 vCPU · 4 GB RAM · 50 GB SSD)',
  'VPS Menengah (4 vCPU · 8 GB RAM · 100 GB SSD)',
  'VPS Bisnis (8 vCPU · 16 GB RAM · 200 GB SSD)',
  'Cluster / Enterprise (Custom Multi-Node)',
  'Server Milik Klien / Custom',
] as const;

export function getTierSpec(code?: string): TierSpec {
  return (
    MAINTENANCE_TIER_CATALOG.find((t) => t.code === code) ?? MAINTENANCE_TIER_CATALOG[1]
  );
}

export function getBillingPeriodSuffix(tier?: string): '/thn' | '/bln' {
  return tier === 'static' ? '/thn' : '/bln';
}

export function getBillingPeriodLabel(tier?: string): 'tahun' | 'bulan' {
  return tier === 'static' ? 'tahun' : 'bulan';
}

export function computeComplexityRecommendation(input: ComplexityAssessment): {
  score: number;
  recommendedTier: MaintenanceTier;
  spec: TierSpec;
} {
  let score = 0;
  if (input.module_level === '3_5') score += 2;
  else if (input.module_level === '6_plus') score += 4;

  if (input.integration_level === '1_2') score += 1;
  else if (input.integration_level === '3_plus') score += 3;

  if (input.sensitive_data) score += 2;

  if (input.user_scale === 'medium') score += 1;
  else if (input.user_scale === 'large') score += 2;

  if (input.uptime_need === 'extended') score += 1;
  else if (input.uptime_need === 'high') score += 2;

  let recommendedTier: MaintenanceTier = 'basic';
  if (score >= 10) recommendedTier = 'critical';
  else if (score >= 6) recommendedTier = 'business';
  else if (score >= 3) recommendedTier = 'standard';

  return {
    score,
    recommendedTier,
    spec: getTierSpec(recommendedTier),
  };
}

export function daysUntilDate(isoDate?: string | null): number | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  return Math.ceil((parsed - Date.now()) / 86_400_000);
}
