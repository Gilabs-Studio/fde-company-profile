import type {
  ComplexityAssessment,
  MaintenanceTier,
  TierSpec,
} from '../types/maintenance.types';

export const MAINTENANCE_TIER_CATALOG: TierSpec[] = [
  {
    code: 'basic',
    name: 'Dasar',
    min_monthly_idr: 1000000,
    max_monthly_idr: 2500000,
    default_monthly_idr: 1500000,
    default_setup_idr: 1000000,
    included_hours: 2,
    examples: 'Landing page, profil perusahaan',
    summary: 'Pemantauan uptime, pengingat SSL dan domain, pembaruan keamanan berkala, backup, jatah perbaikan kecil 2 jam/bulan.',
  },
  {
    code: 'standard',
    name: 'Standar',
    min_monthly_idr: 3000000,
    max_monthly_idr: 6000000,
    default_monthly_idr: 4500000,
    default_setup_idr: 2000000,
    included_hours: 6,
    examples: 'Website dinamis, aplikasi 1-2 modul',
    summary: 'Patch bulanan terjadwal, pemantauan error, uji restore berkala, jatah penyesuaian 6 jam/bulan.',
  },
  {
    code: 'business',
    name: 'Bisnis',
    min_monthly_idr: 7000000,
    max_monthly_idr: 12000000,
    default_monthly_idr: 9500000,
    default_setup_idr: 3500000,
    included_hours: 12,
    examples: 'POS, CRM, HRIS, integrasi pihak ketiga',
    summary: 'Respons insiden terprioritas, laporan bulanan, jatah penyesuaian 12 jam/bulan.',
  },
  {
    code: 'critical',
    name: 'Kritis',
    min_monthly_idr: 13000000,
    max_monthly_idr: 17000000,
    default_monthly_idr: 15000000,
    default_setup_idr: 5000000,
    included_hours: 20,
    examples: 'ERP kompleks, data sensitif',
    summary: 'Pemantauan ketat, jendela rilis terjadwal, jalur eskalasi, jatah penyesuaian 20 jam/bulan.',
  },
];

export function getTierSpec(code?: string): TierSpec {
  return (
    MAINTENANCE_TIER_CATALOG.find((t) => t.code === code) ?? MAINTENANCE_TIER_CATALOG[0]
  );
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
