import { describe, expect, it } from "vitest";
import { formatIDR } from "@/shared/lib/format";
import { mahasiswaBriefSchema } from "../schemas/mahasiswaBrief.schema";
import {
  DEFAULT_WHATSAPP_NUMBER,
  MAHASISWA_BASE_PRICE_IDR,
  buildMahasiswaWhatsappUrl,
  calculateMahasiswaEstimateIDR,
  normalizeWhatsappNumber,
} from "./mahasiswa.data";

describe("mahasiswa.data & mahasiswaBriefSchema", () => {
  it("normalizes Indonesian WhatsApp numbers and falls back to default on invalid input", () => {
    expect(normalizeWhatsappNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsappNumber("+62 813 9988 7766")).toBe("6281399887766");
    expect(normalizeWhatsappNumber("81299887766")).toBe("6281299887766");
    expect(normalizeWhatsappNumber("")).toBe(DEFAULT_WHATSAPP_NUMBER);
    expect(normalizeWhatsappNumber("1234")).toBe(DEFAULT_WHATSAPP_NUMBER);
  });

  it("calculates package total accurately with unique add-ons starting from Rp300.000", () => {
    expect(MAHASISWA_BASE_PRICE_IDR).toBe(300_000);
    expect(calculateMahasiswaEstimateIDR([])).toBe(300_000);
    expect(calculateMahasiswaEstimateIDR(["walkthrough"])).toBe(400_000);
    expect(calculateMahasiswaEstimateIDR(["extra-module"])).toBe(450_000);
    expect(calculateMahasiswaEstimateIDR(["walkthrough", "extra-module"])).toBe(550_000);
    expect(calculateMahasiswaEstimateIDR(["walkthrough", "walkthrough"])).toBe(400_000);
  });

  it("builds a properly encoded WhatsApp URL with default and custom briefs", () => {
    const quickUrl = buildMahasiswaWhatsappUrl(undefined, "081298765432");
    expect(quickUrl.startsWith("https://wa.me/6281298765432?text=")).toBe(true);
    expect(decodeURIComponent(quickUrl)).toContain("Paket Mahasiswa (Rp300.000/project)");

    const customUrl = buildMahasiswaWhatsappUrl(
      {
        name: "Alya Putri",
        campus: "Sistem Informasi ITS",
        projectType: "dynamic-landing",
        summary: "Landing page UKM robotika beserta halaman pendaftaran anggota baru.",
        addons: ["walkthrough"],
      },
      "081298765432"
    );
    const decoded = decodeURIComponent(customUrl);
    expect(decoded).toContain("Nama: Alya Putri");
    expect(decoded).toContain("Kampus / Prodi: Sistem Informasi ITS");
    expect(decoded).toContain("Landing Page Dinamis + Admin");
    expect(decoded).toContain("Code Walkthrough 30 menit");
    expect(decoded).toContain(formatIDR(400_000));
  });

  it("validates brief payload using Indonesian error messages", () => {
    const valid = mahasiswaBriefSchema.safeParse({
      name: "Naufal Pratama",
      campus: "Teknik Informatika UNDIP",
      projectType: "crud-web",
      summary: "Web peminjaman alat lab dengan 3 modul CRUD dan dashboard ringkas.",
      addons: ["walkthrough"],
    });
    expect(valid.success).toBe(true);

    const invalid = mahasiswaBriefSchema.safeParse({
      name: "A",
      campus: "",
      projectType: "crud-web",
      summary: "Singkat",
      addons: [],
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      const messages = invalid.error.issues.map((i) => i.message);
      expect(messages).toContain("Masukkan nama lengkap minimal 2 karakter.");
      expect(messages).toContain("Masukkan asal kampus atau program studi.");
      expect(messages).toContain(
        "Ceritakan gambaran singkat proyek minimal 10 karakter agar tim bisa menilai scope."
      );
    }
  });
});
