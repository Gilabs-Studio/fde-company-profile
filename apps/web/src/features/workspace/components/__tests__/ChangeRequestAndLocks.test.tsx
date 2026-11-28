// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { WorkspaceView } from "../WorkspaceView";
import type { WorkspaceRequestSummary } from "../../types/workspace.types";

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

const basePlannedReq: WorkspaceRequestSummary = {
  id: "req-1",
  org_id: "org-1",
  request_number: 1,
  title: "Portal Kasir",
  description: "Kasir toko dan laporan harian.",
  kind: "feature",
  priority: "normal",
  status: "planned",
  origin: "consultation",
  original_problem_text: "Masalah awal: stok toko sering selisih.",
  version: 2,
  requested_by_name: "Owner",
  created_at: "2026-11-28T00:00:00Z",
  roadmap_items: [
    {
      id: "done-1",
      title: "Login Kasir",
      kind: "feature",
      priority_order: 1,
      done: true,
      status: "done",
    },
    {
      id: "queued-1",
      title: "Laporan Harian",
      kind: "feature",
      priority_order: 2,
      done: false,
      status: "queued",
    },
  ],
};

describe("WorkspaceView Edit & Change Request Locks", () => {
  it("mengunci fitur selesai dari edit/ajukan ubah dan mewajibkan Ajukan Ubah setelah keluar dari inbox", () => {
    const onSubmitChangeRequest = vi.fn();

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[basePlannedReq]}
        isRequestsLoading={false}
        selectedRequest={basePlannedReq}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onEditProject={vi.fn()}
        onCancelProject={vi.fn()}
        onEditFeature={vi.fn()}
        onDeleteFeature={vi.fn()}
        onSubmitChangeRequest={onSubmitChangeRequest}
      />
    );

    // Origin badge & original problem collapsible visible
    expect(screen.getByText("Hasil Konsultasi")).toBeTruthy();
    expect(screen.getByText("Masalah Awal Klien")).toBeTruthy();

    // Status planned: direct inbox edit/delete must NOT appear; Ajukan Ubah appears
    expect(screen.queryByRole("button", { name: "Edit project" })).toBeNull();
    expect(screen.getByRole("button", { name: "Ajukan Ubah" })).toBeTruthy();

    // Done feature must NOT have edit or change-request icon
    expect(screen.queryByRole("button", { name: "Edit fitur Login Kasir" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ajukan ubah fitur Login Kasir" })).toBeNull();

    // Queued feature in planned has "Ajukan ubah fitur"
    const crBtn = screen.getByRole("button", { name: "Ajukan ubah fitur Laporan Harian" });
    fireEvent.click(crBtn);

    fireEvent.change(screen.getByLabelText("Usulan Judul"), {
      target: { value: "Laporan Harian & Mingguan" },
    });
    fireEvent.change(screen.getByLabelText(/Alasan Perubahan/i), {
      target: { value: "Butuh rekap mingguan untuk tutup buku." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim Usulan" }));

    expect(onSubmitChangeRequest).toHaveBeenCalledWith(
      "req-1",
      expect.objectContaining({
        target_type: "feature",
        target_item_id: "queued-1",
        action: "edit",
        proposed_title: "Laporan Harian & Mingguan",
      })
    );
  });

  it("mengizinkan edit langsung pada project & fitur saat masih di inbox", () => {
    const inboxReq: WorkspaceRequestSummary = {
      ...basePlannedReq,
      status: "inbox",
    };

    render(
      <WorkspaceView
        isStaff={false}
        activeChannel="req:req-1"
        onSelectChannel={vi.fn()}
        mobilePane="roadmap"
        onSelectMobilePane={vi.fn()}
        threads={[]}
        requests={[inboxReq]}
        isRequestsLoading={false}
        selectedRequest={inboxReq}
        messages={[]}
        isLoadingMessages={false}
        isMessagesError={false}
        onRetryMessages={vi.fn()}
        onSendMessage={vi.fn()}
        isSending={false}
        streamStatus="connected"
        onCreateRequest={vi.fn()}
        onEditProject={vi.fn()}
        onCancelProject={vi.fn()}
        onEditFeature={vi.fn()}
        onDeleteFeature={vi.fn()}
        onSubmitChangeRequest={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Edit project" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Batalkan project" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit fitur Laporan Harian" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hapus fitur Laporan Harian" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ajukan Ubah" })).toBeNull();
  });
});
