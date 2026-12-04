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
  it("mendukung alur ringkas 5 langkah (tanpa Batas AI), kirim langsung dari Langkah A, modul industri & batas 5 proses di Langkah B", () => {
    const onAnswersChange = vi.fn();
    const onSubmitForm = vi.fn();

    render(
      <DiscoveryConsultationForm
        adminWhatsAppUrl="https://wa.me/6281234567890"
        adminName="Admin GiLabs"
        isSubmitting={false}
        onAnswersChange={onAnswersChange}
        onUploadFile={vi.fn()}
        onSubmitForm={onSubmitForm}
        onCancel={vi.fn()}
      />
    );

    // 1. Security warning, progressbar, and NO "Batas AI" step
    expect(screen.getByText(/Peringatan keamanan:/i)).toBeTruthy();
    expect(screen.getByRole("progressbar")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Batas AI/i })).toBeNull();

    // Fill ONLY Step A core required fields (5 fields)
    fireEvent.change(screen.getByLabelText(/Nama usaha/i), {
      target: { value: "Kopi Makmur" },
    });
    fireEvent.change(screen.getByLabelText(/^Industri/i), {
      target: { value: "F&B" },
    });
    fireEvent.change(screen.getByLabelText(/Nama dan jabatan Anda/i), {
      target: { value: "Budi - Pemilik" },
    });
    fireEvent.change(screen.getByLabelText(/Masalah utama yang sedang dihadapi/i), {
      target: { value: "Stok bahan baku antar outlet sering selisih." },
    });
    fireEvent.click(screen.getByLabelText("Kontrol stok lebih baik"));

    // Verify WhatsApp admin link includes prefilled business name
    const waLink = screen.getByRole("link", { name: /Chat Admin via WhatsApp/i }) as HTMLAnchorElement;
    expect(waLink.href).toContain("https://wa.me/6281234567890");
    expect(waLink.href).toContain(encodeURIComponent("Kopi Makmur"));

    // Check optional Step B conditional F&B module & max 5 processes
    fireEvent.click(screen.getByRole("button", { name: /B\. Proses/i }));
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

    // Click "Lewati ke Kirim" -> Step E, accept consents, and submit
    fireEvent.click(screen.getByRole("button", { name: /Lewati ke Kirim/i }));
    expect(screen.getByRole("heading", { name: /Langkah E\. Tinjau dan kirim/i })).toBeTruthy();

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
        contact_name_role: "Budi - Pemilik",
        selected_processes: procs,
        consent_brief_usage: true,
        consent_no_secrets: true,
      })
    );
  }, 15000);

  it("bisa langsung kirim dari Langkah A tanpa mengisi langkah opsional B-D", () => {
    const onSubmitForm = vi.fn();

    render(
      <DiscoveryConsultationForm
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={vi.fn()}
        onSubmitForm={onSubmitForm}
        onCancel={vi.fn()}
      />
    );

    // Clicking "Lewati ke Kirim" before filling core fields keeps user on Step A
    fireEvent.click(screen.getByRole("button", { name: /Lewati ke Kirim/i }));
    expect(screen.getByRole("heading", { name: /Langkah A\./i })).toBeTruthy();

    // Fill 5 core fields on Step A
    fireEvent.change(screen.getByLabelText(/Nama usaha/i), { target: { value: "Toko Jaya" } });
    fireEvent.change(screen.getByLabelText(/^Industri/i), { target: { value: "Retail" } });
    fireEvent.change(screen.getByLabelText(/Nama dan jabatan Anda/i), { target: { value: "Sari - Owner" } });
    fireEvent.change(screen.getByLabelText(/Masalah utama/i), {
      target: { value: "Rekap penjualan harian masih manual." },
    });
    fireEvent.click(screen.getByLabelText("Hemat waktu"));

    // Click "Lewati ke Kirim" -> jumps straight to Step E
    fireEvent.click(screen.getByRole("button", { name: /Lewati ke Kirim/i }));
    expect(screen.getByRole("heading", { name: /Langkah E\. Tinjau dan kirim/i })).toBeTruthy();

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
        business_name: "Toko Jaya",
        industry: "Retail",
        contact_name_role: "Sari - Owner",
      })
    );
  });

  it("menampilkan error unggah berkas secara inline di bawah kolom terkait, bukan di atas form", async () => {
    const onUploadFile = vi.fn().mockRejectedValue(
      new Error("Format berkas tidak valid. Gunakan file PNG, JPG, WebP, atau PDF asli.")
    );

    render(
      <DiscoveryConsultationForm
        initialStep="A"
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={onUploadFile}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Lampiran awal/i) as HTMLInputElement;
    const badFile = new File(["not-a-pdf"], "fake.bin", { type: "application/octet-stream" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      const errEl = document.getElementById("err-sample_data_files");
      expect(errEl).toBeTruthy();
      expect(errEl?.textContent).toContain("Format berkas tidak valid");
    });

    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].id).toBe("err-sample_data_files");
  });

  it("memunculkan kolom input teks saat opsi Lainnya dipilih dan merangkumnya di Langkah E", () => {
    render(
      <DiscoveryConsultationForm
        initialStep="A"
        isSubmitting={false}
        onAnswersChange={vi.fn()}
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

    // Jump to Step C and check "Lainnya" on Peran yang akan memakai sistem (multi_choice)
    fireEvent.click(screen.getByRole("button", { name: /C\. Fitur/i }));
    const roleFieldset = screen.getByText("Peran yang akan memakai sistem").closest("fieldset")!;
    const lainnyaCheckbox = roleFieldset.querySelector('input[value="Lainnya"]') as HTMLInputElement;
    fireEvent.click(lainnyaCheckbox);
    const otherRoleInput = screen.getByLabelText(
      /Sebutkan lainnya untuk Peran yang akan memakai sistem/i
    );
    fireEvent.change(otherRoleInput, { target: { value: "Kurir Lapangan" } });

    // Verify summary on Step E displays "Lainnya (<teks>)"
    fireEvent.click(screen.getByRole("button", { name: /E\. Kirim/i }));
    expect(screen.getByText("Lainnya (Pertanian Hidroponik)")).toBeTruthy();
    expect(screen.getByText("Lainnya (Kurir Lapangan)")).toBeTruthy();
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
        initialStep="A"
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={onUploadFile}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Lampiran awal/i) as HTMLInputElement;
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

  it("menggunakan input hari/jam & kalender di Langkah D, tombol Belum tahu di bawah field, dan tanpa dikte suara", () => {
    render(
      <DiscoveryConsultationForm
        initialStep="D"
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={vi.fn()}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // Step D: day checkboxes + native time inputs
    fireEvent.click(screen.getByLabelText("Senin"));
    fireEvent.click(screen.getByLabelText("Rabu"));
    const startTime = screen.getByLabelText("Jam mulai (WIB)") as HTMLInputElement;
    const endTime = screen.getByLabelText("Jam selesai (WIB)") as HTMLInputElement;
    expect(startTime.type).toBe("time");
    expect(endTime.type).toBe("time");
    fireEvent.change(startTime, { target: { value: "09:00" } });
    fireEvent.change(endTime, { target: { value: "17:00" } });

    // Step D: native calendar date input + optional event note
    const dateInput = document.getElementById("field-fixed_date_event") as HTMLInputElement;
    expect(dateInput.type).toBe("date");
    fireEvent.change(dateInput, { target: { value: "2027-01-15" } });
    fireEvent.change(screen.getByLabelText(/Keterangan peristiwa/i), {
      target: { value: "Pembukaan cabang baru" },
    });

    // No voice dictation buttons on Step D
    expect(screen.queryByRole("button", { name: /Rekam Suara|Dikte Suara/i })).toBeNull();

    // Check "Belum tahu" button position below input on Step B
    fireEvent.click(screen.getByRole("button", { name: /B\. Proses/i }));
    const branchInput = screen.getByLabelText(/Jumlah cabang/i);
    const fieldCol = branchInput.parentElement!;
    const unknownBtn = fieldCol.querySelector("button[aria-pressed]") as HTMLButtonElement;
    expect(unknownBtn).toBeTruthy();
    expect(
      branchInput.compareDocumentPosition(unknownBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    fireEvent.click(unknownBtn);
    expect(unknownBtn.getAttribute("aria-pressed")).toBe("true");

    // Step E: summary shows formatted date & schedule
    fireEvent.click(screen.getByRole("button", { name: /E\. Kirim/i }));
    expect(screen.getByText("Senin, Rabu · 09:00–17:00 WIB")).toBeTruthy();
    expect(screen.getByText("15 Januari 2027 — Pembukaan cabang baru")).toBeTruthy();
  });

  it("menyediakan opsi tautan Google Drive di setiap kolom unggah foto/berkas serta mempertahankan label (opsional) dan tombol Lanjut yang sederhana", () => {
    render(
      <DiscoveryConsultationForm
        initialStep="A"
        isSubmitting={false}
        onAnswersChange={vi.fn()}
        onUploadFile={vi.fn()}
        onSubmitForm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    // Step A: Google Drive link input exists alongside upload
    const stepADriveInput = document.getElementById("field-sample_data_links") as HTMLInputElement;
    expect(stepADriveInput).toBeTruthy();
    fireEvent.change(stepADriveInput, {
      target: { value: "https://drive.google.com/drive/folders/lampiran-awal" },
    });

    // Click simple "Lanjut" button -> Step B
    fireEvent.click(screen.getByRole("button", { name: /^Lanjut$/i }));
    expect(screen.getByRole("heading", { name: /Langkah B\./i })).toBeTruthy();

    // Active optional step tab still displays "(opsional)" so it doesn't jump/disappear
    const stepBTab = screen.getByRole("button", { name: /B\. Proses \(opsional\)/i });
    expect(stepBTab.getAttribute("aria-current")).toBe("step");

    // Step B: Select a process and verify Google Drive link input exists for process sample
    fireEvent.click(screen.getByLabelText("Stok dan gudang"));
    const procDriveInput = document.getElementById("proc-0-sample-links") as HTMLInputElement;
    expect(procDriveInput).toBeTruthy();
    fireEvent.change(procDriveInput, {
      target: { value: "https://drive.google.com/drive/folders/contoh-stok" },
    });

    // Navigate sequentially with "Lanjut" to C and D
    fireEvent.click(screen.getByRole("button", { name: /^Lanjut$/i }));
    expect(screen.getByRole("heading", { name: /Langkah C\./i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Lanjut$/i }));
    expect(screen.getByRole("heading", { name: /Langkah D\./i })).toBeTruthy();

    // Step D: Google Drive link input exists for brand assets
    const stepDDriveInput = document.getElementById("field-brand_assets_links") as HTMLInputElement;
    expect(stepDDriveInput).toBeTruthy();
    fireEvent.change(stepDDriveInput, {
      target: { value: "https://drive.google.com/drive/folders/aset-brand" },
    });

    // Verify all three Google Drive links appear in Step E summary
    fireEvent.click(screen.getByRole("button", { name: /E\. Kirim/i }));
    expect(
      screen.getByText(/https:\/\/drive\.google\.com\/drive\/folders\/lampiran-awal/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/https:\/\/drive\.google\.com\/drive\/folders\/contoh-stok/i)
    ).toBeTruthy();
    expect(
      screen.getByText(/https:\/\/drive\.google\.com\/drive\/folders\/aset-brand/i)
    ).toBeTruthy();
  });
});
