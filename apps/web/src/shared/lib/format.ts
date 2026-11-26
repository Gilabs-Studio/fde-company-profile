/**
 * Shared formatting utilities for Indonesian locale (IDR, Asia/Jakarta, and byte sizes).
 */

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function formatDateTimeID(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  const decimals = idx === 0 ? 0 : val >= 100 ? 0 : 1;
  return `${val.toFixed(decimals)} ${units[idx]}`;
}

export function formatRemainingDaysID(targetIso?: string | null, expiredLabel = "Sudah terhapus"): string {
  if (!targetIso) return "-";
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) return "-";
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return expiredLabel;
  const days = Math.ceil(diffMs / 86_400_000);
  if (days <= 1) return "< 24 jam lagi";
  return `${days} hari lagi`;
}
