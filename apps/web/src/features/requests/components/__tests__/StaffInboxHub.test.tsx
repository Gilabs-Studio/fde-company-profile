// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { StaffInboxHub } from "../StaffInboxHub";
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
    status: "requested",
    quota_consumed: false,
    requested_by: "u-2",
    requested_by_name: "Sari",
    created_at: "2026-11-28T00:00:00Z",
    updated_at: "2026-11-28T00:00:00Z",
    proposed_roadmap: [],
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

describe("StaffInboxHub", () => {
  it("menampilkan 3 tab ringkas, filter klien, dan aksi cepat pada perubahan & konsultasi", () => {
    const onReview = vi.fn();
    const onSubmitBrief = vi.fn();

    render(
      <StaffInboxHub
        pendingProjects={pendingProjects}
        consultations={consultations}
        changeRequests={changeRequests}
        onConfirmEstimate={vi.fn()}
        onSubmitBrief={onSubmitBrief}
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

    // Switch to Konsultasi tab & expand — no separate Jadwalkan button; schedule is unified in Kirim Brief
    fireEvent.click(screen.getByRole("tab", { name: "Konsultasi (1)" }));
    fireEvent.click(screen.getByRole("button", { name: /Stok antar gudang sering selisih/i }));
    expect(screen.queryByRole("button", { name: "Jadwalkan" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Catatan jadwal konsultasi"), {
      target: { value: "Meet Senin 10:00 WIB" },
    });
    fireEvent.change(screen.getByLabelText("Judul project brief"), {
      target: { value: "Sinkronisasi Stok Gudang" },
    });
    fireEvent.change(screen.getByLabelText("Perkiraan awal"), {
      target: { value: "2 minggu" },
    });
    fireEvent.change(screen.getByLabelText("Ringkasan brief"), {
      target: { value: "Menyatukan pencatatan stok antar gudang secara real-time." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim Brief" }));
    expect(onSubmitBrief).toHaveBeenCalledWith(
      "con-1",
      expect.objectContaining({
        scheduled_note: "Meet Senin 10:00 WIB",
        brief_title: "Sinkronisasi Stok Gudang",
        preliminary_estimate: "2 minggu",
      })
    );
  });
});
