// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, it, expect, vi } from "vitest";
import { NotificationsInboxView } from "../NotificationsInboxView";
import type { InAppNotification } from "../../types/notification.types";

afterEach(() => {
  cleanup();
});

vi.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sampleNotification: InAppNotification = {
  id: "notif-1",
  recipient_user_id: "user-1",
  org_id: "org-1",
  org_name_snapshot: "PT Maju Jaya",
  category: "chat",
  group_key: "chat:org-1:req:req-1",
  unread_count: 4,
  title: "Chat baru di Integrasi Payment",
  body_preview: "Apakah QRIS sudah bisa diuji di staging?",
  target_url: "/workspace?request=req-1&org=org-1",
  actor_name: "Budi Santoso",
  read_at: null,
  created_at: "2026-11-27T07:00:00Z",
  updated_at: "2026-11-27T07:55:00Z",
};

describe("NotificationsInboxView", () => {
  it("renders loading skeleton state", () => {
    render(
      <NotificationsInboxView
        notifications={[]}
        total={0}
        unreadCount={0}
        page={1}
        perPage={20}
        isStaff={true}
        statusFilter="unread"
        categoryFilter="all"
        orgFilter="all"
        searchQuery=""
        isLoading={true}
        isError={false}
        onStatusFilterChange={vi.fn()}
        onCategoryFilterChange={vi.fn()}
        onOrgFilterChange={vi.fn()}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onResetFilters={vi.fn()}
        onRetry={vi.fn()}
        onOpenNotification={vi.fn()}
        onMarkRead={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    );

    expect(screen.getByLabelText("Memuat daftar notifikasi")).toBeInTheDocument();
  });

  it("renders error state and triggers retry", () => {
    const onRetry = vi.fn();
    render(
      <NotificationsInboxView
        notifications={[]}
        total={0}
        unreadCount={0}
        page={1}
        perPage={20}
        isStaff={false}
        statusFilter="unread"
        categoryFilter="all"
        orgFilter="all"
        searchQuery=""
        isLoading={false}
        isError={true}
        onStatusFilterChange={vi.fn()}
        onCategoryFilterChange={vi.fn()}
        onOrgFilterChange={vi.fn()}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onResetFilters={vi.fn()}
        onRetry={onRetry}
        onOpenNotification={vi.fn()}
        onMarkRead={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/Gagal memuat daftar notifikasi/i);
    fireEvent.click(screen.getByRole("button", { name: /Coba Lagi/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders empty state when unread inbox is clear", () => {
    render(
      <NotificationsInboxView
        notifications={[]}
        total={0}
        unreadCount={0}
        page={1}
        perPage={20}
        isStaff={false}
        statusFilter="unread"
        categoryFilter="all"
        orgFilter="all"
        searchQuery=""
        isLoading={false}
        isError={false}
        onStatusFilterChange={vi.fn()}
        onCategoryFilterChange={vi.fn()}
        onOrgFilterChange={vi.fn()}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onResetFilters={vi.fn()}
        onRetry={vi.fn()}
        onOpenNotification={vi.fn()}
        onMarkRead={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    );

    expect(screen.getByText(/Semua notifikasi sudah dibaca/i)).toBeInTheDocument();
  });

  it("renders grouped chat notification, staff org filter, and handles open/mark read actions", () => {
    const onOpenNotification = vi.fn();
    const onMarkRead = vi.fn();
    const onMarkAllRead = vi.fn();
    const onOrgFilterChange = vi.fn();

    render(
      <NotificationsInboxView
        notifications={[sampleNotification]}
        total={1}
        unreadCount={1}
        byCategory={{ chat: 1 }}
        page={1}
        perPage={20}
        isStaff={true}
        orgs={[{ org_id: "org-1", name: "PT Maju Jaya" }]}
        statusFilter="unread"
        categoryFilter="all"
        orgFilter="all"
        searchQuery=""
        isLoading={false}
        isError={false}
        onStatusFilterChange={vi.fn()}
        onCategoryFilterChange={vi.fn()}
        onOrgFilterChange={onOrgFilterChange}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onResetFilters={vi.fn()}
        onRetry={vi.fn()}
        onOpenNotification={onOpenNotification}
        onMarkRead={onMarkRead}
        onMarkAllRead={onMarkAllRead}
      />
    );

    expect(screen.getByText("4 pesan baru")).toBeInTheDocument();
    expect(screen.getAllByText("PT Maju Jaya").length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("Filter klien"), {
      target: { value: "org-1" },
    });
    expect(onOrgFilterChange).toHaveBeenCalledWith("org-1");

    fireEvent.click(screen.getByText("Chat baru di Integrasi Payment"));
    expect(onOpenNotification).toHaveBeenCalledWith(sampleNotification);

    fireEvent.click(
      screen.getByRole("button", {
        name: /Tandai notifikasi Chat baru di Integrasi Payment dibaca/i,
      })
    );
    expect(onMarkRead).toHaveBeenCalledWith(sampleNotification);

    fireEvent.click(screen.getByRole("button", { name: /Tandai semua dibaca/i }));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
  });

  it("hides engineering/project categories when isAdmin is true", () => {
    render(
      <NotificationsInboxView
        notifications={[]}
        total={0}
        unreadCount={0}
        page={1}
        perPage={20}
        isStaff={true}
        isAdmin={true}
        statusFilter="unread"
        categoryFilter="all"
        orgFilter="all"
        searchQuery=""
        isLoading={false}
        isError={false}
        onStatusFilterChange={vi.fn()}
        onCategoryFilterChange={vi.fn()}
        onOrgFilterChange={vi.fn()}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onResetFilters={vi.fn()}
        onRetry={vi.fn()}
        onOpenNotification={vi.fn()}
        onMarkRead={vi.fn()}
        onMarkAllRead={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Masukan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tagihan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sistem" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Project" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Chat" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Asset" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aplikasi" })).not.toBeInTheDocument();
  });
});
