const INDONESIAN_METRIC_REGEX =
  /^(.*?)(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(.*)$/;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function insertThousandDots(intDigits: string): string {
  return intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Formats an Indonesian telemetry/comparison metric value for a counting animation at `progress` (0..1).
 * Preserves prefixes (`Rp`, `+Rp`), decimal comma precision (`3,31`), Indonesian thousand dots (`42.850.000`),
 * and suffixes (` kg`, `% (Terkendali)`, ` / 146 titik`, `/thn`). Returns pure text values unchanged.
 */
export function formatAnimatedMetric(rawValue: string, progress: number): string {
  const clamped = clamp01(progress);
  if (clamped >= 1) {
    return rawValue;
  }

  const match = INDONESIAN_METRIC_REGEX.exec(rawValue);
  if (!match) {
    return rawValue;
  }

  const [, prefix, numericToken, suffix] = match;
  const commaIndex = numericToken.indexOf(",");
  const decimals = commaIndex >= 0 ? numericToken.length - commaIndex - 1 : 0;
  const normalized = numericToken.replace(/\./g, "").replace(",", ".");
  const target = Number.parseFloat(normalized);

  if (!Number.isFinite(target)) {
    return rawValue;
  }

  const useThousandsDot = numericToken.includes(".") || Math.trunc(target) >= 1000;
  const current = target * clamped;
  const fixed = current.toFixed(decimals);
  const [intPart, fracPart] = fixed.split(".");
  const formattedInt = useThousandsDot ? insertThousandDots(intPart) : intPart;
  const formattedNumber =
    decimals > 0 && fracPart !== undefined ? `${formattedInt},${fracPart}` : formattedInt;

  return `${prefix}${formattedNumber}${suffix}`;
}
