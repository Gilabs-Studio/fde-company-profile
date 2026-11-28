import type {
  ComplexityAssessment,
  MaintenanceTier,
  TierSpec,
} from '../types/maintenance.types';

export const MAINTENANCE_TIER_CATALOG: TierSpec[] = [
  {
    code: 'static',
    name: 'Statis',
    billing_cycle: 'yearly',
    min_monthly_idr: 1000000,
    max_monthly_idr: 1000000,
    default_monthly_idr: 1000000,
    default_setup_idr: 500000,
    included_hours: 2,
    examples: 'Landing page statis, company profile, portofolio',
    summary:
      'Khusus website statis tanpa backend kompleks: uptime, SSL otomatis, pengingat domain, dan jatah perbaikan ringan 2 jam/tahun.',
    features: [
      'Khusus website statis (HTML/Next.js static)',
      'Pemantauan uptime & perpanjangan SSL otomatis',
      'Pengingat masa aktif domain sebelum habis',
      'Jatah perbaikan teks/konten 2 jam per tahun',
      'Tanpa biaya bulanan, cukup 1x per tahun',
    ],
  },
  {
    code: 'basic',
    name: 'Dasar',
    billing_cycle: 'monthly',
    min_monthly_idr: 1000000,
    max_monthly_idr: 2500000,
    default_monthly_idr: 1500000,
    default_setup_idr: 1000000,
    included_hours: 2,
    examples: 'Website dinamis ringan, CMS, blog perusahaan',
    summary:
      'Pemantauan uptime, pengingat SSL dan domain, pembaruan keamanan berkala, backup, jatah perbaikan kecil 2 jam/bulan.',
    features: [
      'Pemantauan uptime & kesehatan server harian',
      'Pembaruan keamanan rutin & backup berkala',
      'Pengingat masa berlaku SSL dan domain',
      'Jatah perbaikan kecil 2 jam per bulan',
    ],
  },
  {
    code: 'standard',
    name: 'Standar',
    billing_cycle: 'monthly',
    min_monthly_idr: 3000000,
    max_monthly_idr: 6000000,
    default_monthly_idr: 4500000,
    default_setup_idr: 2000000,
    included_hours: 6,
    examples: 'Website dinamis, aplikasi 1-2 modul',
    summary:
      'Patch bulanan terjadwal, pemantauan error, uji restore berkala, jatah penyesuaian 6 jam/bulan.',
    features: [
      'Semua cakupan paket Dasar +',
      'Patch keamanan & dependensi terjadwal bulanan',
      'Pemantauan error aplikasi & uji restore backup',
      'Jatah penyesuaian 6 jam per bulan',
    ],
  },
  {
    code: 'business',
    name: 'Bisnis',
    billing_cycle: 'monthly',
    min_monthly_idr: 7000000,
    max_monthly_idr: 12000000,
    default_monthly_idr: 9500000,
    default_setup_idr: 3500000,
    included_hours: 12,
    examples: 'POS, CRM, HRIS, integrasi pihak ketiga',
    summary:
      'Respons insiden terprioritas, laporan bulanan, jatah penyesuaian 12 jam/bulan.',
    features: [
      'Semua cakupan paket Standar +',
      'Pemantauan integrasi pihak ketiga & webhook',
      'Laporan pemeliharaan & stabilitas bulanan',
      'Jatah penyesuaian 12 jam per bulan',
    ],
  },
  {
    code: 'critical',
    name: 'Kritis',
    billing_cycle: 'monthly',
    min_monthly_idr: 13000000,
    max_monthly_idr: 17000000,
    default_monthly_idr: 15000000,
    default_setup_idr: 5000000,
    included_hours: 20,
    examples: 'ERP kompleks, data sensitif',
    summary:
      'Pemantauan ketat, jendela rilis terjadwal, jalur eskalasi, jatah penyesuaian 20 jam/bulan.',
    features: [
      'Semua cakupan paket Bisnis +',
      'Jendela rilis terjadwal & rollback teruji',
      'Jalur eskalasi insiden prioritas utama',
      'Jatah penyesuaian 20 jam per bulan',
    ],
  },
];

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
