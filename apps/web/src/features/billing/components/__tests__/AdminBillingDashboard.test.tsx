// @vitest-environment jsdom
import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { AdminBillingDashboard } from "../AdminBillingDashboard";
import type { StaffBillingAnalytics } from "../../types/billing.types";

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

const mockAnalytics: StaffBillingAnalytics = {
  summary: {
    active_clients: 4,
    active_mrr_idr: 18800000,
    purchases_30d: 3,
    revenue_30d_idr: 11100000,
    expiring_soon_count: 1,
  },
  monthly_trend: [
    { month_key: "2026-06", label: "Jun", purchase_count: 1, revenue_idr: 1700000 },
    { month_key: "2026-07", label: "Jul", purchase_count: 2, revenue_idr: 9400000 },
    { month_key: "2026-08", label: "Agu", purchase_count: 0, revenue_idr: 0 },
    { month_key: "2026-09", label: "Sep", purchase_count: 3, revenue_idr: 17000000 },
    { month_key: "2026-10", label: "Okt", purchase_count: 2, revenue_idr: 15400000 },
    { month_key: "2026-11", label: "Nov", purchase_count: 3, revenue_idr: 11100000 },
  ],
  recent_buyers: [
    {
      org_id: "org-1",
      org_name: "PT Nusantara Maju",
      plan_name: "Growth",
      amount_idr: 7700000,
      purchased_at: "2026-11-20T10:00:00Z",
      status: "paid",
      invoice_number: "INV-2026-009",
    },
  ],
};

describe("AdminBillingDashboard", () => {
  it("menampilkan KPI pembelian, tren 6 bulan SVG, dan daftar pembeli terbaru", () => {
    const onSelectClient = vi.fn();

    render(
      <AdminBillingDashboard
        analytics={mockAnalytics}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onSelectClient={onSelectClient}
      />
    );

    expect(screen.getByText("Dashboard Admin")).toBeTruthy();
    expect(screen.getByText("Klien Aktif")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
    expect(screen.getByText("Tren Pembelian (6 Bulan)")).toBeTruthy();
    expect(screen.getByRole("img", { name: /Grafik tren jumlah pembelian 6 bulan terakhir/i })).toBeTruthy();
    expect(screen.getByText("Pembeli Terbaru")).toBeTruthy();

    const buyerLink = screen.getByRole("link", { name: /PT Nusantara Maju/i });
    expect(buyerLink).toBeTruthy();
    fireEvent.click(buyerLink);
    expect(onSelectClient).toHaveBeenCalledWith("org-1");
  });

  it("menampilkan error state dengan tombol Coba Lagi saat gagal memuat", () => {
    const onRetry = vi.fn();
    render(
      <AdminBillingDashboard
        analytics={null}
        isLoading={false}
        isError={true}
        onRetry={onRetry}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Coba Lagi" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
