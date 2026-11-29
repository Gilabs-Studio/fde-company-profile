// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StaffTeamManagementView } from "../StaffTeamManagementView";
import type { StaffMember, StaffTeamSummary } from "../../types/staffTeam.types";

afterEach(() => {
  cleanup();
});

const summaryFixture: StaffTeamSummary = {
  total_staff: 2,
  total_engineers: 1,
  total_admins: 1,
  active_count: 2,
  suspended_count: 0,
};

const membersFixture: StaffMember[] = [
  {
    id: "admin-1",
    email: "admin@gilabs.id",
    name: "Admin Utama",
    whatsapp: "+628111111111",
    staff_role: "staff_admin",
    status: "active",
    active_session_count: 1,
    last_seen_at: "2026-11-28T10:00:00Z",
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-28T10:00:00Z",
  },
  {
    id: "eng-1",
    email: "raka@gilabs.id",
    name: "Raka Developer",
    whatsapp: "+628222222222",
    staff_role: "staff_engineer",
    status: "active",
    active_session_count: 2,
    last_seen_at: "2026-11-28T11:00:00Z",
    created_at: "2026-11-05T00:00:00Z",
    updated_at: "2026-11-28T11:00:00Z",
  },
];

function makeBaseProps() {
  return {
    items: membersFixture,
    summary: summaryFixture,
    total: 2,
    page: 1,
    perPage: 20,
    currentUserId: "admin-1",
    roleFilter: "all" as const,
    statusFilter: "all" as const,
    searchQuery: "",
    isLoading: false,
    isError: false,
    onRoleFilterChange: vi.fn(),
    onStatusFilterChange: vi.fn(),
    onSearchQueryChange: vi.fn(),
    onPageChange: vi.fn(),
    onResetFilters: vi.fn(),
    onRetry: vi.fn(),
    onOpenCreate: vi.fn(),
    onOpenEdit: vi.fn(),
    onOpenResetPassword: vi.fn(),
    onRequestRevokeSessions: vi.fn(),
    onRequestToggleStatus: vi.fn(),
    onRequestDelete: vi.fn(),
  };
}

describe("StaffTeamManagementView", () => {
  it("menampilkan skeleton loading saat memuat data", () => {
    render(<StaffTeamManagementView {...makeBaseProps()} items={[]} isLoading={true} />);
    expect(screen.getByLabelText("Memuat daftar tim developer")).toBeInTheDocument();
  });

  it("menampilkan error state dengan tombol Coba Lagi", () => {
    const props = makeBaseProps();
    render(<StaffTeamManagementView {...props} items={[]} isError={true} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/Gagal memuat daftar tim/i);
    fireEvent.click(screen.getByRole("button", { name: /Coba Lagi/i }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("menampilkan empty state dan memanggil reset filter saat filter aktif", () => {
    const props = makeBaseProps();
    render(
      <StaffTeamManagementView
        {...props}
        items={[]}
        total={0}
        roleFilter="staff_engineer"
      />
    );
    expect(screen.getByText(/Tidak ada anggota yang sesuai filter/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reset Filter/i }));
    expect(props.onResetFilters).toHaveBeenCalledTimes(1);
  });

  it("merender daftar tim, filter peran, dan melindungi aksi suspend/hapus pada akun sendiri", () => {
    const props = makeBaseProps();
    render(<StaffTeamManagementView {...props} />);

    expect(screen.getByRole("heading", { name: /Tim Developer & Staf/i })).toBeInTheDocument();
    expect(screen.getByText("Raka Developer")).toBeInTheDocument();
    expect(screen.getByText("2 sesi aktif")).toBeInTheDocument();
    expect(screen.getByText("Anda")).toBeInTheDocument();

    // Tombol nonaktifkan dan hapus untuk akun sendiri harus disabled
    expect(screen.getByRole("button", { name: "Nonaktifkan Admin Utama" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hapus Admin Utama" })).toBeDisabled();

    // Tombol aksi untuk developer aktif dan memanggil handler
    fireEvent.click(screen.getByRole("button", { name: "Edit Raka Developer" }));
    expect(props.onOpenEdit).toHaveBeenCalledWith(membersFixture[1]);

    fireEvent.click(screen.getByRole("button", { name: /Daftarkan Developer/i }));
    expect(props.onOpenCreate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Developer\s*1/i }));
    expect(props.onRoleFilterChange).toHaveBeenCalledWith("staff_engineer");
  });
});
