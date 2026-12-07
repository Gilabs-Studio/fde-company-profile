// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { StaffInboxHub } from "../StaffInboxHub";
import { ConsultationDetailView } from "../ConsultationDetailView";
import type { ChangeRequestItem, ConsultationItem } from "../../types/request.types";
import type { StaffPendingRequestEntry } from "../StaffPendingRequestsList";

vi.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

const pendingProjects: StaffPendingRequestEntry[] = [
  {
    clientName: "PT Maju Jaya",
    request: {
      id: "req-1",
      org_id: "org-1",
      org_name: "PT Maju Jaya",
      request_number: 1,
      title: "Aplikasi Kasir",
      description: "Aplikasi kasir dengan cetak struk.",
      acceptance_criteria: "-",
      kind: "feature",
      priority: "normal",
      status: "inbox",
      position: 1000,
      requested_by: "u-1",
      requested_by_name: "Budi",
      created_at: "2026-11-28T00:00:00Z",
      updated_at: "2026-11-28T00:00:00Z",
      roadmap_items: [],
    },
  },
];

const consultations: ConsultationItem[] = [
  {
    id: "con-1",
    org_id: "org-2",
    org_name: "CV Sinar",
    consultation_number: 1,
    formatted_number: "CON-1",
    business_problem: "Stok antar gudang sering selisih",
    desired_outcome: "Sinkronisasi stok real-time",
    preferred_mode: "written",
    status: "submitted",
    requested_by: "u-2",
    requested_by_name: "Sari",
    created_at: "2026-11-28T00:00:00Z",
    updated_at: "2026-11-28T00:00:00Z",
    proposed_roadmap: [],
    discovery_answers: {
      business_name: "CV Sinar Jaya",
      industry: "Retail",
      employee_count: "21 sampai 50",
      main_problem: "Stok antar gudang sering selisih",
      online_presence: "https://sinarjaya.example.com",
      selected_processes: ["Stok dan gudang"],
      sample_data_files: [
        {
          asset_id: "asset-img-1",
          original_name: "stok-gudang.webp",
          mime_type: "image/webp",
          size_bytes: 2048,
        },
        {
          asset_id: "asset-pdf-1",
          original_name: "sop-gudang.pdf",
          mime_type: "application/pdf",
          size_bytes: 4096,
        },
      ],
    },
  },
];

const changeRequests: ChangeRequestItem[] = [
  {
    id: "cr-1",
    org_id: "org-1",
    org_name: "PT Maju Jaya",
    request_id: "req-1",
    request_title: "Aplikasi Kasir",
    target_type: "feature",
    target_item_id: "item-1",
    target_title_snapshot: "Cetak Struk",
    action: "edit",
    proposed_title: "Cetak Struk Bluetooth",
    reason: "Kasir memakai printer thermal bluetooth",
    status: "pending",
    requested_by: "u-1",
    requested_by_name: "Budi",
    created_at: "2026-11-28T00:00:00Z",
  },
];

describe("StaffInboxHub & Dev ConsultationDetailView", () => {
  it("menampilkan 3 tab ringkas dan mengarahkan klik konsultasi langsung ke halaman detail", () => {
    const onReview = vi.fn();

    render(
      <StaffInboxHub
        pendingProjects={pendingProjects}
        consultations={consultations}
        changeRequests={changeRequests}
        onConfirmEstimate={vi.fn()}
        onSubmitBrief={vi.fn()}
        onReviewChangeRequest={onReview}
      />
    );

    expect(screen.getByRole("tab", { name: "Project (1)" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Konsultasi (1)" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Perubahan (1)" })).toBeTruthy();

    // Switch to Perubahan tab & click quick approve icon
    fireEvent.click(screen.getByRole("tab", { name: "Perubahan (1)" }));
    expect(screen.getByText("Cetak Struk")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Terima perubahan Cetak Struk" }));
    expect(onReview).toHaveBeenCalledWith("cr-1", "approved", "");

    // Switch to Konsultasi tab -> direct link to /consultations/con-1 (no inline expand)
    fireEvent.click(screen.getByRole("tab", { name: "Konsultasi (1)" }));
    const detailLink = screen.getByRole("link", { name: /CV Sinar Jaya/i });
    expect(detailLink.getAttribute("href")).toBe("/consultations/con-1");
  });

  it("menampilkan detail konsultasi dev 2 kolom dengan pratinjau/unduh lampiran dan panel tanggapan dev", () => {
    const onSubmitBrief = vi.fn();
    const onRequestClarification = vi.fn();

    render(
      <ConsultationDetailView
        consultation={consultations[0]}
        isStaff={true}
        onRequestClarification={onRequestClarification}
        onSubmitBrief={onSubmitBrief}
      />
    );

    // Left column: attachments preview + download links + discovery answers visible directly
    const imgThumb = screen.getByAltText("stok-gudang.webp") as HTMLImageElement;
    expect(imgThumb.getAttribute("src")).toBe("/api/v1/staff/assets/asset-img-1/content");
    const pdfDownload = screen.getByLabelText("Unduh sop-gudang.pdf") as HTMLAnchorElement;
    expect(pdfDownload.getAttribute("href")).toBe(
      "/api/v1/staff/assets/asset-pdf-1/content?download=1"
    );
    expect(screen.getByText("Stok antar gudang sering selisih")).toBeTruthy();
    // Empty optional fields are still shown with "-" placeholder
    expect(screen.getByText("Nama merek yang dikenal pelanggan")).toBeTruthy();
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);

    // Right column: Tanya Klarifikasi tab
    fireEvent.click(screen.getByRole("button", { name: /Tanya Klarifikasi/i }));
    fireEvent.change(screen.getByLabelText("Pertanyaan klarifikasi 1"), {
      target: { value: "Berapa jumlah gudang aktif?" },
    });
    fireEvent.change(screen.getByLabelText("Bagian terkait 1"), {
      target: { value: "D" },
    });
    fireEvent.change(screen.getByLabelText("Alasan ditanyakan 1"), {
      target: { value: "Menentukan modul transfer stok" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim Klarifikasi" }));
    expect(onRequestClarification).toHaveBeenCalledWith({
      questions: [
        {
          step_key: "D",
          question: "Berapa jumlah gudang aktif?",
          reason: "Menentukan modul transfer stok",
        },
      ],
    });

    // Right column: Susun Brief tab
    fireEvent.click(screen.getByRole("button", { name: "Susun Brief" }));
    fireEvent.change(screen.getByLabelText("Judul project brief"), {
      target: { value: "Sinkronisasi Stok Gudang" },
    });
    fireEvent.change(screen.getByLabelText("Perkiraan awal"), {
      target: { value: "2 minggu" },
    });
    fireEvent.change(screen.getByLabelText("Ringkasan brief"), {
      target: { value: "Menyatukan pencatatan stok antar gudang secara real-time." },
    });
    fireEvent.change(screen.getByLabelText("Catatan dan asumsi"), {
      target: { value: "Asumsi 2 gudang aktif." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim Brief" }));
    expect(onSubmitBrief).toHaveBeenCalledWith(
      expect.objectContaining({
        brief_title: "Sinkronisasi Stok Gudang",
        preliminary_estimate: "2 minggu",
        open_decisions: "Asumsi 2 gudang aktif.",
      })
    );
  });

  it("merender URL sebagai link tab baru dan menampilkan layout 2 kolom saat klien menjawab klarifikasi", () => {
    const onAnswerClarification = vi.fn();
    const clarifyConsult: ConsultationItem = {
      ...consultations[0],
      status: "needs_clarification",
      clarification_rounds: [
        {
          round: 1,
          asked_by_id: "staff-1",
          asked_by_name: "Dev GiLabs",
          asked_at: "2026-11-29T00:00:00Z",
          questions: [
            {
              id: "q-1",
              step_key: "D",
              question: "Berapa gudang aktif saat ini?",
              reason: "Untuk konfigurasi transfer stok",
            },
          ],
        },
      ],
    };

    render(
      <ConsultationDetailView
        consultation={clarifyConsult}
        isStaff={false}
        onAnswerClarification={onAnswerClarification}
      />
    );

    // URL in discovery answers is clickable in a new tab
    const urlLink = screen.getByRole("link", { name: "https://sinarjaya.example.com" });
    expect(urlLink.getAttribute("href")).toBe("https://sinarjaya.example.com");
    expect(urlLink.getAttribute("target")).toBe("_blank");

    // Client clarification form is visible alongside discovery answers and submits cleanly
    const answerBox = screen.getByLabelText(/Berapa gudang aktif saat ini/i);
    fireEvent.change(answerBox, { target: { value: "Saat ini ada 3 gudang di Jawa Tengah." } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim Jawaban" }));
    expect(onAnswerClarification).toHaveBeenCalledWith({
      answers: { "q-1": "Saat ini ada 3 gudang di Jawa Tengah." },
    });
  });

  it("menampilkan badge Live SSE, menaruh riwayat klarifikasi di panel kanan staf, dan membersihkan pesan sukses saat jawaban klien masuk", async () => {
    const onRequestClarification = vi.fn().mockResolvedValue(undefined);
    const onSubmitBrief = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <ConsultationDetailView
        consultation={consultations[0]}
        isStaff={true}
        streamStatus="connected"
        onRequestClarification={onRequestClarification}
        onSubmitBrief={onSubmitBrief}
      />
    );

    expect(screen.getByText("Live")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Tanya Klarifikasi/i }));
    fireEvent.change(screen.getByLabelText("Pertanyaan klarifikasi 1"), {
      target: { value: "Apakah gudang sudah pakai barcode?" },
    });
    fireEvent.change(screen.getByLabelText("Alasan ditanyakan 1"), {
      target: { value: "Menentukan kebutuhan modul scanner" },
    });
    await React.act(async () => {
      fireEvent.submit(
        screen.getByRole("button", { name: "Kirim Klarifikasi" }).closest("form")!
      );
    });

    expect(screen.getByText("Pertanyaan klarifikasi terkirim ke klien.")).toBeTruthy();

    // Simulasi SSE: klien menjawab klarifikasi secara realtime
    const answeredConsultation: ConsultationItem = {
      ...consultations[0],
      status: "submitted",
      clarification_rounds: [
        {
          round: 1,
          asked_by_name: "Dev GiLabs",
          asked_at: "2026-12-07T05:00:00Z",
          answered_at: "2026-12-07T05:01:00Z",
          questions: [
            {
              id: "q-1",
              question: "Apakah gudang sudah pakai barcode?",
              reason: "Menentukan kebutuhan modul scanner",
              answer: "Belum, saat ini baru SKU manual.",
              answered_at: "2026-12-07T05:01:00Z",
            },
          ],
        },
      ],
    };

    rerender(
      <ConsultationDetailView
        consultation={answeredConsultation}
        isStaff={true}
        streamStatus="connected"
        onRequestClarification={onRequestClarification}
        onSubmitBrief={onSubmitBrief}
      />
    );

    expect(screen.queryByText("Pertanyaan klarifikasi terkirim ke klien.")).toBeNull();
    expect(screen.getByText("Jawaban klarifikasi Putaran 1 baru masuk.")).toBeTruthy();

    const rightPanel = screen.getByRole("complementary");
    expect(rightPanel.textContent).toContain("Riwayat Klarifikasi Tertulis (1/2)");
    expect(rightPanel.textContent).toContain("Belum, saat ini baru SKU manual.");
  });
});
