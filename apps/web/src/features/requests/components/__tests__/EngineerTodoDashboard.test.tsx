// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { EngineerTodoDashboard } from "../EngineerTodoDashboard";
import type { RequestItem } from "../../types/request.types";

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

const mockRequests: RequestItem[] = [
  {
    id: "req-1",
    org_id: "org-1",
    org_name: "PT Karya Digital",
    title: "Marketplace B2B",
    description: "Platform pengadaan.",
    status: "active",
    priority: "high",
    kind: "feature",
    request_number: 1,
    requested_by_name: "Budi",
    created_at: "2026-11-20T00:00:00Z",
    roadmap_items: [
      {
        id: "feat-1",
        title: "Checkout Invoice Tempo",
        kind: "feature",
        priority_order: 1,
        done: false,
        start_date: "2026-11-10",
        end_date: "2020-01-01",
      },
      {
        id: "feat-2",
        title: "Sync Gudang ERP",
        kind: "integration",
        priority_order: 2,
        done: false,
        start_date: "2026-11-25",
        end_date: "2099-12-31",
      },
      {
        id: "feat-done",
        title: "Sudah Selesai",
        kind: "feature",
        priority_order: 3,
        done: true,
      },
    ],
  },
];

describe("EngineerTodoDashboard", () => {
  it("fokus pada TODO fitur, deadline terdekat, dan Lagi Dikerjakan tanpa data langganan klien", () => {
    const onToggleFocus = vi.fn();
    const onToggleFeatureDone = vi.fn();
    const onTabChange = vi.fn();
    const onSearchChange = vi.fn();

    render(
      <EngineerTodoDashboard
        requests={mockRequests}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        focusedFeatureIds={["req-1:feat-1"]}
        onToggleFocus={onToggleFocus}
        activeTab="all"
        onTabChange={onTabChange}
        searchQuery=""
        onSearchChange={onSearchChange}
        onToggleFeatureDone={onToggleFeatureDone}
        pendingCount={2}
      />
    );

    expect(screen.getByText("Dashboard Engineer")).toBeTruthy();
    // Pastikan tidak ada data billing/langganan
    expect(screen.queryByText(/Langganan Klien/i)).toBeNull();
    expect(screen.queryByText(/MRR/i)).toBeNull();
    expect(screen.queryByText(/Pembeli Terbaru/i)).toBeNull();

    // Item selesai tidak muncul di TODO
    expect(screen.queryByText("Sudah Selesai")).toBeNull();

    // Item focused muncul di Lagi Dikerjakan + Deadline Terdekat
    expect(screen.getAllByText("Checkout Invoice Tempo").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Terlambat/i).length).toBeGreaterThanOrEqual(1);

    // Toggle bintang focus
    const starBtns = screen.getAllByRole("button", { name: /Tandai Sync Gudang ERP Lagi Dikerjakan/i });
    fireEvent.click(starBtns[0]);
    expect(onToggleFocus).toHaveBeenCalledWith("req-1:feat-2");

    // Toggle selesai checkbox
    const checkboxes = screen.getAllByRole("checkbox", { name: /Tandai selesai Sync Gudang ERP/i });
    fireEvent.click(checkboxes[0]);
    expect(onToggleFeatureDone).toHaveBeenCalledWith(mockRequests[0], "feat-2");
  });

  it("mendukung pencarian TODO fitur", () => {
    const onSearchChange = vi.fn();
    render(
      <EngineerTodoDashboard
        requests={mockRequests}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        focusedFeatureIds={[]}
        onToggleFocus={vi.fn()}
        activeTab="all"
        onTabChange={vi.fn()}
        searchQuery="Gudang"
        onSearchChange={onSearchChange}
        onToggleFeatureDone={vi.fn()}
      />
    );

    const list = screen.getByRole("list", { name: "Daftar TODO Fitur" });
    expect(list.textContent).toContain("Sync Gudang ERP");
    expect(list.textContent).not.toContain("Checkout Invoice Tempo");
  });
});
