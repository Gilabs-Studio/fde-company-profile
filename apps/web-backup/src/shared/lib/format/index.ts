/**
 * Utilitas Pemformatan Data Regional (id-ID & Asia/Jakarta)
 * Sesuai Standar UX 2.5 dan Aturan Global GiLabs Portal
 */

const JAKARTA_TIMEZONE = 'Asia/Jakarta';

/**
 * Format angka ke mata uang Rupiah tanpa desimal.
 * Contoh: 7500000 -> "Rp7.500.000", -50000 -> "-Rp50.000", 0 -> "Rp0"
 */
export function formatRupiah(amount: number | bigint): string {
  const isNegative = amount < 0;
  const absAmount = typeof amount === 'bigint' 
    ? (isNegative ? -amount : amount)
    : Math.abs(amount);

  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(absAmount);

  return isNegative ? `-Rp${formatted}` : `Rp${formatted}`;
}

/**
 * Format angka standar Indonesia (pemisah ribuan titik, pemisah desimal koma).
 * Contoh: 1250000 -> "1.250.000", 12.5 -> "12,5"
 */
export function formatNumber(
  value: number | bigint,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat('id-ID', options).format(value);
}

/**
 * Konversi input fleksibel (Date, string ISO, timestamp number) ke objek Date yang valid.
 */
function toDate(input: Date | string | number): Date {
  if (input instanceof Date) return input;
  const parsed = new Date(input);
  if (isNaN(parsed.getTime())) {
    throw new Error(`Tanggal tidak valid: ${input}`);
  }
  return parsed;
}

/**
 * Format tanggal dalam Bahasa Indonesia zona waktu Asia/Jakarta (WIB).
 * Contoh: "24 Nov 2026"
 */
export function formatDate(
  input: Date | string | number,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = toDate(input);
  const defaultOptions: Intl.DateTimeFormatOptions = {
    timeZone: JAKARTA_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  };

  return new Intl.DateTimeFormat('id-ID', defaultOptions).format(date);
}

/**
 * Format tanggal dan waktu lengkap dalam Bahasa Indonesia zona waktu Asia/Jakarta (WIB).
 * Contoh: "24 Nov 2026, 11.47 WIB"
 */
export function formatDateTime(
  input: Date | string | number,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = toDate(input);
  const defaultOptions: Intl.DateTimeFormatOptions = {
    timeZone: JAKARTA_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...options,
  };

  const formatted = new Intl.DateTimeFormat('id-ID', defaultOptions).format(date);
  return `${formatted} WIB`;
}

/**
 * Format waktu relatif dalam Bahasa Indonesia (relatif terhadap waktu saat ini).
 * Contoh: "baru saja", "5 menit yang lalu", "kemarin", "3 hari yang lalu".
 */
export function formatRelativeTime(
  input: Date | string | number,
  baseDate: Date = new Date()
): string {
  const target = toDate(input);
  const diffMs = target.getTime() - baseDate.getTime();
  const diffSec = Math.round(diffMs / 1000);
  const diffMin = Math.round(diffSec / 60);
  const diffHour = Math.round(diffMin / 60);
  const diffDay = Math.round(diffHour / 24);

  // Waktu lampau
  if (diffSec <= 0) {
    const absSec = Math.abs(diffSec);
    const absMin = Math.abs(diffMin);
    const absHour = Math.abs(diffHour);
    const absDay = Math.abs(diffDay);

    if (absSec < 45) return 'baru saja';
    if (absMin < 60) return `${absMin} menit yang lalu`;
    if (absHour < 24) return `${absHour} jam yang lalu`;
    if (absDay === 1) return 'kemarin';
    if (absDay < 7) return `${absDay} hari yang lalu`;
    if (absDay < 30) {
      const weeks = Math.round(absDay / 7);
      return `${weeks} minggu yang lalu`;
    }
    // Jika lebih dari 30 hari, tampilkan tanggal pasti
    return formatDate(target);
  }

  // Waktu mendatang
  if (diffSec < 45) return 'sebentar lagi';
  if (diffMin < 60) return `dalam ${diffMin} menit`;
  if (diffHour < 24) return `dalam ${diffHour} jam`;
  if (diffDay === 1) return 'besok';
  if (diffDay < 7) return `dalam ${diffDay} hari`;
  if (diffDay < 30) {
    const weeks = Math.round(diffDay / 7);
    return `dalam ${weeks} minggu`;
  }
  return formatDate(target);
}
