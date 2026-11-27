// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { FeedbackFormView } from "../FeedbackFormView";
import { AdminFeedbackListView } from "../AdminFeedbackListView";

vi.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("FeedbackFormView", () => {
  it("validates short feedback message before submitting and submits valid input", async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<FeedbackFormView onSubmit={onSubmit} isSubmitting={false} />);

    fireEvent.click(screen.getByRole("button", { name: /Kirim Masukan/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Pesan masukan minimal 5 karakter/i);
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText("Kendala / Bug"));
    fireEvent.change(screen.getByLabelText(/Isi Masukan/i), {
      target: { value: "Tombol filter tanggal di timeline kurang terlihat di layar kecil." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kirim Masukan/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        category: "bug",
        message: "Tombol filter tanggal di timeline kurang terlihat di layar kecil.",
      });
    });
    expect(screen.getByRole("status")).toHaveTextContent(/masukan Anda sudah terkirim/i);
  });
});

describe("AdminFeedbackListView", () => {
  it("renders list items and toggles read status", () => {
    const onToggleReadStatus = vi.fn();
    render(
      <AdminFeedbackListView
        feedbacks={[
          {
            id: "fb-1",
            org_id: "org-1",
            org_name_snapshot: "Toko Maju",
            user_id: "u-1",
            user_name_snapshot: "Budi",
            user_email_snapshot: "budi@example.com",
            user_role_snapshot: "client_owner",
            category: "saran",
            message: "Mohon tambahkan filter status di daftar aset.",
            status: "unread",
            created_at: "2026-11-27T04:00:00Z",
          },
        ]}
        total={1}
        unreadCount={1}
        page={1}
        perPage={20}
        statusFilter="all"
        categoryFilter="all"
        searchQuery=""
        isLoading={false}
        isError={false}
        onStatusFilterChange={vi.fn()}
        onCategoryFilterChange={vi.fn()}
        onSearchQueryChange={vi.fn()}
        onPageChange={vi.fn()}
        onResetFilters={vi.fn()}
        onRetry={vi.fn()}
        onToggleReadStatus={onToggleReadStatus}
      />
    );

    expect(screen.getByText("1 belum dibaca")).toBeInTheDocument();
    expect(screen.getByText("Toko Maju")).toBeInTheDocument();
    expect(screen.getByText("Mohon tambahkan filter status di daftar aset.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Tandai Dibaca/i }));
    expect(onToggleReadStatus).toHaveBeenCalledTimes(1);
  });
});
