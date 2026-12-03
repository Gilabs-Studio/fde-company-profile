import { describe, expect, it } from "vitest";
import { formatAnimatedMetric } from "../numberCount.utils";

describe("formatAnimatedMetric", () => {
  it("formats Indonesian Rupiah and prefixed amounts accurately across progress", () => {
    expect(formatAnimatedMetric("Rp42.850.000", 0)).toBe("Rp0");
    expect(formatAnimatedMetric("Rp42.850.000", 0.5)).toBe("Rp21.425.000");
    expect(formatAnimatedMetric("Rp42.850.000", 1)).toBe("Rp42.850.000");

    expect(formatAnimatedMetric("+Rp34.500.000", 0)).toBe("+Rp0");
    expect(formatAnimatedMetric("+Rp34.500.000", 0.5)).toBe("+Rp17.250.000");
    expect(formatAnimatedMetric("+Rp34.500.000", 1)).toBe("+Rp34.500.000");

    expect(formatAnimatedMetric("Rp320.000.000/thn", 0)).toBe("Rp0/thn");
    expect(formatAnimatedMetric("Rp320.000.000/thn", 0.5)).toBe("Rp160.000.000/thn");
    expect(formatAnimatedMetric("Rp320.000.000/thn", 1)).toBe("Rp320.000.000/thn");

    expect(formatAnimatedMetric("Rp0", 0)).toBe("Rp0");
    expect(formatAnimatedMetric("Rp0", 1)).toBe("Rp0");
  });

  it("preserves Indonesian comma decimal precision and units", () => {
    expect(formatAnimatedMetric("3,31 kg", 0)).toBe("0,00 kg");
    expect(formatAnimatedMetric("3,31 kg", 1)).toBe("3,31 kg");

    expect(formatAnimatedMetric("23,0 kg", 0)).toBe("0,0 kg");
    expect(formatAnimatedMetric("23,0 kg", 0.5)).toBe("11,5 kg");
    expect(formatAnimatedMetric("23,0 kg", 1)).toBe("23,0 kg");

    expect(formatAnimatedMetric("0,4% (Terkendali)", 0)).toBe("0,0% (Terkendali)");
    expect(formatAnimatedMetric("0,4% (Terkendali)", 0.5)).toBe("0,2% (Terkendali)");
    expect(formatAnimatedMetric("0,4% (Terkendali)", 1)).toBe("0,4% (Terkendali)");
  });

  it("counts only the leading numeric metric in compound ratio strings", () => {
    expect(formatAnimatedMetric("142 / 146 titik", 0)).toBe("0 / 146 titik");
    expect(formatAnimatedMetric("142 / 146 titik", 0.5)).toBe("71 / 146 titik");
    expect(formatAnimatedMetric("142 / 146 titik", 1)).toBe("142 / 146 titik");
  });

  it("leaves non-numeric strings unchanged at all progress values", () => {
    expect(formatAnimatedMetric("Cabang Senopati", 0)).toBe("Cabang Senopati");
    expect(formatAnimatedMetric("Cabang Senopati", 0.5)).toBe("Cabang Senopati");
    expect(formatAnimatedMetric("Disetujui", 0)).toBe("Disetujui");
    expect(formatAnimatedMetric("Terenkripsi & Audit Log", 0.25)).toBe(
      "Terenkripsi & Audit Log"
    );
    expect(formatAnimatedMetric("Minggu ini", 0)).toBe("Minggu ini");
  });
});
