// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { DiscoveryConsultationForm } from "../DiscoveryConsultationForm";

vi.mock("@/i18n/routing", () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

describe("DiscoveryConsultationForm", () => {
  it("menampilkan peringatan keamanan, navigasi bebas A-L, modul industri kondisional, batas 5 proses, dan lompatan validasi", () => {
    const onAnswersChange = vi.fn();
    const onSubmitForm = vi.fn();

    render(
      <DiscoveryConsultationForm
        quota={{ limit: 1, used: 0, available: 1, active_count: 0 }}
        isSubmitting={false}
        onAnswersChange={onAnswersChange}
        onUploadFile={vi.fn()}
        onSubmitForm={onSubmitForm}
        onCancel={vi.fn()}
      />
    );

    // 1. Security warning and native <progress> on Step A
    expect(screen.getByText(/Peringatan keamanan:/i)).toBeTruthy();
    expect(screen.getByRole("progressbar")).toBeTruthy();

    // Fill Step A required fields + industry=F&B
    fireEvent.change(screen.getByLabelText(/Nama usaha/i), {
      target: { value: "Kopi Makmur" },
    });
    fireEvent.change(screen.getByLabelText(/^Industri/i), {
      target: { value: "F&B" },
    });
    fireEvent.change(screen.getByLabelText(/Jelaskan apa yang dijual/i), {
      target: { value: "Kopi susu dan roti segar untuk pelanggan kafe." },
    });
    fireEvent.click(screen.getByLabelText("6 sampai 20"));

    // Jump straight to Step D to verify conditional F&B module & max 5 processes
    fireEvent.click(screen.getByRole("button", { name: "D. Proses" }));
    expect(screen.getByText("Pertanyaan Khusus Industri F&B")).toBeTruthy();

    const procs = [
      "Penjualan dan pemesanan",
      "Kasir dan pembayaran",
      "Stok dan gudang",
      "Pembelian dan supplier",
      "Keuangan dan penagihan",
    ];
    for (const p of procs) {
      fireEvent.click(screen.getByLabelText(p));
    }
    const sixthCheckbox = screen.getByLabelText("Pelaporan") as HTMLInputElement;
    expect(sixthCheckbox.disabled).toBe(true);

    // Jump to Step L without filling Step B & C -> submit jumps to first missing Step (B)
    fireEvent.click(screen.getByRole("button", { name: "L. Tinjau" }));
    fireEvent.click(screen.getByRole("button", { name: "Kirim Formulir" }));
    expect(onSubmitForm).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: /Langkah B\. Kontak/i })).toBeTruthy();

    // Fill Step B required field & test "Belum tahu" toggle
    fireEvent.change(screen.getByLabelText(/Nama dan jabatan Anda/i), {
      target: { value: "Budi - Pemilik" },
    });

    // Navigate to Step C & fill required fields
    fireEvent.click(screen.getByRole("button", { name: "C. Masalah" }));
    fireEvent.change(screen.getByLabelText(/Tuliskan masalah utama/i), {
      target: { value: "Stok bahan baku antar outlet sering selisih." },
    });
    fireEvent.click(screen.getByLabelText("Kontrol stok lebih baik"));

    // Navigate to Step L, accept consents, and submit
    fireEvent.click(screen.getByRole("button", { name: "L. Tinjau" }));
    fireEvent.click(
      screen.getByLabelText(/Saya setuju jawaban formulir ini dipakai tim GiLabs/i)
    );
    fireEvent.click(
      screen.getByLabelText(/Saya menyatakan tidak menuliskan kata sandi/i)
    );
    fireEvent.click(screen.getByRole("button", { name: "Kirim Formulir" }));

    expect(onSubmitForm).toHaveBeenCalledTimes(1);
    expect(onSubmitForm).toHaveBeenCalledWith(
      expect.objectContaining({
        business_name: "Kopi Makmur",
        industry: "F&B",
        selected_processes: procs,
        consent_brief_usage: true,
        consent_no_secrets: true,
      })
    );
  }, 15000);

  it("menampilkan error unggah berkas secara inline di bawah kolom terkait, bukan di atas form", async () => {
    const onUploadFile = vi.fn().mockRejectedValue(
      new Error("Format berkas tidak valid. Gunakan file PNG, JPG, WebP, atau PDF asli.")
    );

    render(
      <DiscoveryConsultationForm
        initialStep="E"
        quota={{ limit: 1, used: 0, available: 1, active_count: 0 }}
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={onUploadFile}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Contoh data/i) as HTMLInputElement;
    const badFile = new File(["not-a-pdf"], "fake.bin", { type: "application/octet-stream" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      const errEl = document.getElementById("err-sample_data_files");
      expect(errEl).toBeTruthy();
      expect(errEl?.textContent).toContain("Format berkas tidak valid");
    });

    // Only one alert exists (inline at the field, not duplicated in a top banner)
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].id).toBe("err-sample_data_files");
  });

  it("memunculkan kolom input teks saat opsi Lainnya dipilih dan merangkumnya di Langkah L", () => {
    const onAnswersChange = vi.fn();

    render(
      <DiscoveryConsultationForm
        initialStep="A"
        quota={{ limit: 1, used: 0, available: 1, active_count: 0 }}
        isSubmitting={false}
        onAnswersChange={onAnswersChange}
        onUploadFile={vi.fn()}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // Select "Lainnya" on Industri (<select>)
    expect(screen.queryByLabelText(/Sebutkan lainnya untuk Industri/i)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Industri/i), { target: { value: "Lainnya" } });
    const otherIndustryInput = screen.getByLabelText(/Sebutkan lainnya untuk Industri/i);
    fireEvent.change(otherIndustryInput, { target: { value: "Pertanian Hidroponik" } });

    // Jump to Step F and check "Lainnya" on Bahasa antarmuka (multi_choice)
    fireEvent.click(screen.getByRole("button", { name: "F. Pengguna" }));
    const langFieldset = screen.getByText("Bahasa antarmuka").closest("fieldset")!;
    const lainnyaCheckbox = langFieldset.querySelector('input[value="Lainnya"]') as HTMLInputElement;
    fireEvent.click(lainnyaCheckbox);
    const otherLangInput = screen.getByLabelText(/Sebutkan lainnya untuk Bahasa antarmuka/i);
    fireEvent.change(otherLangInput, { target: { value: "Bahasa Jawa" } });

    // Verify summary on Step L displays "Lainnya (<teks>)"
    fireEvent.click(screen.getByRole("button", { name: "L. Tinjau" }));
    expect(screen.getByText("Lainnya (Pertanian Hidroponik)")).toBeTruthy();
    expect(screen.getByText("Lainnya (Bahasa Jawa)")).toBeTruthy();
  });

  it("menampilkan pratinjau thumbnail gambar dan tautan pratinjau PDF untuk berkas yang diunggah", async () => {
    const onUploadFile = vi
      .fn()
      .mockResolvedValueOnce({
        asset_id: "img-1",
        original_name: "mockup.webp",
        mime_type: "image/webp",
        size_bytes: 1234,
      })
      .mockResolvedValueOnce({
        asset_id: "pdf-1",
        original_name: "sop.pdf",
        mime_type: "application/pdf",
        size_bytes: 4567,
      });

    render(
      <DiscoveryConsultationForm
        initialStep="E"
        quota={{ limit: 1, used: 0, available: 1, active_count: 0 }}
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={onUploadFile}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Contoh data/i) as HTMLInputElement;
    const imgFile = new File(["img"], "mockup.webp", { type: "image/webp" });
    const pdfFile = new File(["%PDF-1.4"], "sop.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [imgFile, pdfFile] } });

    await waitFor(() => {
      const thumb = screen.getByAltText("mockup.webp") as HTMLImageElement;
      expect(thumb.getAttribute("src")).toBe("/api/v1/assets/img-1/content");
      const pdfLink = screen.getByTitle("Pratinjau sop.pdf") as HTMLAnchorElement;
      expect(pdfLink.getAttribute("href")).toBe("/api/v1/assets/pdf-1/content");
    });
  });
});
