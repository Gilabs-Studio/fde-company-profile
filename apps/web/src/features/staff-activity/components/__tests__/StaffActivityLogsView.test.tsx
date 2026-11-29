// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StaffActivityLogsView } from "../StaffActivityLogsView";
import type {
  StaffActivityDeveloperSummary,
  StaffActivityItem,
  StaffActivityPeriodInfo,
  StaffActivitySummary,
  StaffActorOption,
} from "../../types/staffActivity.types";

afterEach(() => {
  cleanup();
});

const periodFixture: StaffActivityPeriodInfo = {
  mode: "this_month",
  from_date: "2026-11-01",
  to_date: "2026-11-30",
  label: "Bulan Ini (November 2026)",
};

const summaryFixture: StaffActivitySummary = {
  total_actions: 5,
  features_shipped: 3,
  estimates_and_reviews: 2,
  consultations_and_changes: 0,
  maintenance_actions: 1,
};

const developersFixture: StaffActivityDeveloperSummary[] = [
  {
    actor_id: "dev-1",
    actor_name: "Raka Developer",
    actor_email: "raka@gilabs.id",
    actor_role: "staff_engineer",
    total_actions: 3,
    features_shipped: 2,
    estimates_confirmed: 1,
    reviews_submitted: 0,
    consultations_handled: 0,
    maintenance_actions: 0,
  },
  {
    actor_id: "dev-2",
    actor_name: "Sari Developer",
    actor_email: "sari@gilabs.id",
    actor_role: "staff_engineer",
    total_actions: 2,
    features_shipped: 1,
    estimates_confirmed: 0,
    reviews_submitted: 1,
    consultations_handled: 0,
    maintenance_actions: 1,
  },
];

const staffOptionsFixture: StaffActorOption[] = [
  { id: "dev-1", name: "Raka Developer", email: "raka@gilabs.id", staff_role: "staff_engineer" },
  { id: "dev-2", name: "Sari Developer", email: "sari@gilabs.id", staff_role: "staff_engineer" },
];

const itemsFixture: StaffActivityItem[] = [
  {
    id: "act-1",
    actor_id: "dev-1",
    actor_name: "Raka Developer",
    actor_email: "raka@gilabs.id",
    actor_role: "staff_engineer",
    org_id: "org-1",
    org_name: "PT Maju Bersama",
    module: "backlog",
    action: "FEATURE_SHIPPED",
    action_label: "Menyelesaikan Fitur",
    project_ref: "req-1",
    project_number: "REQ-12",
    project_title: "Portal Kasir Multi Cabang",
    item_ref: "feat-1",
    item_title: "Integrasi Pembayaran QRIS Dinamis",
    item_kind: "integration",
    priority: "high",
    context_preview: "Menghubungkan webhook callback QRIS dan verifikasi signature HMAC.",
    outcome_preview: "Sudah diuji di sandbox dan lolos verifikasi callback.",
    created_at: "2026-11-29T05:30:00Z",
  },
];

function makeBaseProps() {
  return {
    periodInfo: periodFixture,
    summary: summaryFixture,
    developers: developersFixture,
    staffOptions: staffOptionsFixture,
    items: itemsFixture,
    total: 1,
    page: 1,
    perPage: 25,
    period: "this_month" as const,
    fromDate: "",
    toDate: "",
    actorId: "all",
    category: "all" as const,
    searchQuery: "",
    exportCsvUrl: "/api/v1/staff/activity-logs/export?period=this_month",
    isLoading: false,
    isFetching: false,
    isError: false,
    announcement: "",
    copiedPrompt: false,
    onPeriodChange: vi.fn(),
    onFromDateChange: vi.fn(),
    onToDateChange: vi.fn(),
    onActorIdChange: vi.fn(),
    onCategoryChange: vi.fn(),
    onSearchQueryChange: vi.fn(),
    onPageChange: vi.fn(),
    onResetFilters: vi.fn(),
    onRetry: vi.fn(),
    onCopyAiPrompt: vi.fn(),
  };
}

describe("StaffActivityLogsView", () => {
  it("menampilkan skeleton loading saat memuat data", () => {
    render(<StaffActivityLogsView {...makeBaseProps()} items={[]} developers={[]} isLoading={true} />);
    expect(screen.getByLabelText("Memuat log kontribusi developer")).toBeInTheDocument();
  });

  it("menampilkan error state dengan tombol Coba Lagi", () => {
    const props = makeBaseProps();
    render(<StaffActivityLogsView {...props} items={[]} developers={[]} isError={true} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Gagal memuat log kontribusi/i);
    fireEvent.click(screen.getByRole("button", { name: /Coba Lagi/i }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("menampilkan empty state dan tombol Reset Filter saat filter aktif", () => {
    const props = makeBaseProps();
    render(
      <StaffActivityLogsView
        {...props}
        items={[]}
        developers={[]}
        total={0}
        actorId="dev-1"
      />
    );
    expect(screen.getByText(/Tidak ada log kontribusi yang sesuai filter/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /Reset Filter/i })[0]);
    expect(props.onResetFilters).toHaveBeenCalledTimes(1);
  });

  it("merender ringkasan developer, baris log, ekspansi detail teks, dan tautan ekspor CSV", () => {
    const props = makeBaseProps();
    render(<StaffActivityLogsView {...props} />);

    expect(screen.getByRole("heading", { name: /Log Kontribusi Developer/i })).toBeInTheDocument();
    expect(screen.getAllByText("Raka Developer").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Integrasi Pembayaran QRIS Dinamis").length).toBeGreaterThanOrEqual(1);

    const exportLink = screen.getByRole("link", { name: /Download CSV/i });
    expect(exportLink).toHaveAttribute(
      "href",
      "/api/v1/staff/activity-logs/export?period=this_month"
    );

    fireEvent.click(screen.getByRole("button", { name: /Salin Prompt AI/i }));
    expect(props.onCopyAiPrompt).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Tahun Ini" }));
    expect(props.onPeriodChange).toHaveBeenCalledWith("this_year");

    // Expand full text context & outcome drawer
    fireEvent.click(screen.getByRole("button", { name: "Lihat" }));
    expect(screen.getAllByText("Konteks Deskripsi Kerja").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/Menghubungkan webhook callback QRIS dan verifikasi signature HMAC/i).length
    ).toBeGreaterThanOrEqual(1);
  });
});
