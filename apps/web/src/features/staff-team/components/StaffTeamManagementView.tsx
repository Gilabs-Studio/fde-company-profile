import * as React from "react";
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/shared/lib/cn";
import { formatDateTimeID } from "@/shared/lib/format";
import type {
  StaffAccountStatus,
  StaffMember,
  StaffRole,
  StaffTeamSummary,
} from "../types/staffTeam.types";

export interface StaffTeamManagementViewProps {
  items: StaffMember[];
  summary: StaffTeamSummary;
  total: number;
  page: number;
  perPage: number;
  currentUserId?: string;
  roleFilter: StaffRole | "all";
  statusFilter: StaffAccountStatus | "all";
  searchQuery: string;
  isLoading: boolean;
  isError: boolean;
  announcement?: string;
  onRoleFilterChange: (role: StaffRole | "all") => void;
  onStatusFilterChange: (status: StaffAccountStatus | "all") => void;
  onSearchQueryChange: (q: string) => void;
  onPageChange: (page: number) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onOpenCreate: () => void;
  onOpenEdit: (member: StaffMember) => void;
  onOpenResetPassword: (member: StaffMember) => void;
  onRequestRevokeSessions: (member: StaffMember) => void;
  onRequestToggleStatus: (member: StaffMember) => void;
  onRequestDelete: (member: StaffMember) => void;
}

function getRoleMeta(role: StaffRole): { label: string; badgeClass: string } {
  if (role === "staff_admin") {
    return { label: "Admin", badgeClass: "bg-info-subtle text-info" };
  }
  return { label: "Developer", badgeClass: "bg-secondary text-foreground" };
}

function getStatusMeta(status: StaffAccountStatus): { label: string; badgeClass: string } {
  if (status === "suspended") {
    return { label: "Nonaktif", badgeClass: "bg-danger-subtle text-danger" };
  }
  return { label: "Aktif", badgeClass: "bg-success-subtle text-success" };
}

export function StaffTeamManagementView({
  items,
  summary,
  total,
  page,
  perPage,
  currentUserId,
  roleFilter,
  statusFilter,
  searchQuery,
  isLoading,
  isError,
  announcement = "",
  onRoleFilterChange,
  onStatusFilterChange,
  onSearchQueryChange,
  onPageChange,
  onResetFilters,
  onRetry,
  onOpenCreate,
  onOpenEdit,
  onOpenResetPassword,
  onRequestRevokeSessions,
  onRequestToggleStatus,
  onRequestDelete,
}: StaffTeamManagementViewProps) {
  const searchId = React.useId();
  const statusSelectId = React.useId();
  const hasFilters =
    roleFilter !== "all" || statusFilter !== "all" || searchQuery.trim() !== "";

  return (
    <div className="w-full max-w-7xl mx-auto py-3 space-y-4">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Top Bar */}
        <header className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              Tim Developer &amp; Staf
            </h1>
            <p className="text-xs text-muted-foreground">
              Pendaftaran akun engineer, pengaturan peran, pemantauan sesi, dan akses sistem internal
            </p>
          </div>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onOpenCreate}
            className="min-h-[44px] sm:min-h-9 gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daftarkan Developer</span>
          </Button>
        </header>

        {/* Top 4-Column Metric Strip (Consistent with StaffClientsListView) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border-b border-border bg-surface-raised/30">
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Total Staf</div>
            <div className="text-lg font-bold text-foreground tabular-nums">
              {summary.total_staff}
            </div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Developer (Engineer)</div>
            <div className="text-lg font-bold text-foreground tabular-nums">
              {summary.total_engineers}
            </div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Akun Aktif</div>
            <div className="text-lg font-bold text-success tabular-nums">
              {summary.active_count}
            </div>
          </div>
          <div className="px-5 py-3.5 space-y-0.5">
            <div className="text-xs text-muted-foreground">Dinonaktifkan</div>
            <div className="text-lg font-bold text-muted-foreground tabular-nums">
              {summary.suspended_count}
            </div>
          </div>
        </div>

        {/* 2-Column Split Body: Left Role Rail + Right Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border p-3.5 space-y-2 bg-surface-sunken/40">
            <div className="px-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Peran Staf</span>
              <span className="text-muted-foreground tabular-nums">{summary.total_staff}</span>
            </div>

            <div className="space-y-1" role="group" aria-label="Filter peran staf">
              {(
                [
                  { id: "all", label: "Semua Staf", count: summary.total_staff, icon: Users },
                  {
                    id: "staff_engineer",
                    label: "Developer",
                    count: summary.total_engineers,
                    icon: UserCog,
                  },
                  { id: "staff_admin", label: "Admin Sistem", count: summary.total_admins, icon: Shield },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const selected = roleFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onRoleFilterChange(opt.id)}
                    className={cn(
                      "w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer min-h-[44px] sm:min-h-9",
                      selected
                        ? "bg-secondary text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    )}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span className="tabular-nums text-xs">{opt.count}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="lg:col-span-9 flex flex-col min-w-0">
            {/* Search & Status Filter Bar */}
            <search className="px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                <div className="relative flex-1 min-w-44 max-w-xs">
                  <Search
                    className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor={searchId} className="sr-only">
                    Cari anggota tim developer
                  </label>
                  <Input
                    id={searchId}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchQueryChange(e.target.value)}
                    placeholder="Cari nama, email, WhatsApp..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="h-9 pl-8 text-xs"
                  />
                </div>

                <div>
                  <label htmlFor={statusSelectId} className="sr-only">
                    Filter status akun
                  </label>
                  <select
                    id={statusSelectId}
                    value={statusFilter}
                    onChange={(e) =>
                      onStatusFilterChange(e.target.value as StaffAccountStatus | "all")
                    }
                    className="native-select h-9 text-xs min-h-[44px] sm:min-h-9"
                  >
                    <option value="all">Semua Status</option>
                    <option value="active">Aktif</option>
                    <option value="suspended">Nonaktif</option>
                  </select>
                </div>
              </div>

              <span className="text-xs text-muted-foreground tabular-nums">
                {total} akun
              </span>
            </search>

            {/* 4 Async States */}
            {isLoading ? (
              <div className="p-4 space-y-2.5" aria-busy="true" aria-label="Memuat daftar tim developer">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            ) : isError ? (
              <div className="p-8 text-center space-y-3" role="alert">
                <p className="text-xs text-destructive">
                  Gagal memuat daftar tim developer &amp; staf.
                </p>
                <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Coba Lagi
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <div className="mx-auto h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                  <UserCog className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {hasFilters
                      ? "Tidak ada anggota yang sesuai filter"
                      : "Belum ada developer terdaftar"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hasFilters
                      ? "Coba ubah kata kunci atau reset filter untuk melihat seluruh akun staf."
                      : "Daftarkan akun developer agar tim dapat mengakses ruang kerja proyek dan pemeliharaan aplikasi."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {hasFilters ? (
                    <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
                      Reset Filter
                    </Button>
                  ) : (
                    <Button type="button" variant="default" size="sm" onClick={onOpenCreate}>
                      <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      Daftarkan Developer
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-max border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border bg-surface-raised/60 text-muted-foreground text-left">
                      <th scope="col" className="px-4 py-2.5 font-medium">Anggota</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Peran</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Sesi &amp; Aktivitas</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {items.map((member) => {
                      const roleMeta = getRoleMeta(member.staff_role);
                      const statusMeta = getStatusMeta(member.status);
                      const isSelf = Boolean(currentUserId && member.id === currentUserId);
                      const isSuspended = member.status === "suspended";

                      return (
                        <tr key={member.id} className="hover:bg-muted/25 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar name={member.name} size="sm" />
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-foreground truncate">
                                    {member.name}
                                  </span>
                                  {isSelf && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-secondary text-muted-foreground text-xs font-medium">
                                      Anda
                                    </span>
                                  )}
                                </div>
                                <div className="text-muted-foreground truncate">{member.email}</div>
                                {member.whatsapp && (
                                  <a
                                    href={`https://wa.me/${member.whatsapp.replace(/[^\d]/g, "")}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-success hover:underline tabular-nums cursor-pointer"
                                  >
                                    <Phone className="h-3 w-3" aria-hidden="true" />
                                    <span>{member.whatsapp}</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-md font-medium inline-block",
                                roleMeta.badgeClass
                              )}
                            >
                              {roleMeta.label}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-md font-medium inline-flex items-center gap-1",
                                statusMeta.badgeClass
                              )}
                            >
                              {isSuspended ? (
                                <ShieldOff className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>{statusMeta.label}</span>
                            </span>
                          </td>

                          <td className="px-4 py-3 text-muted-foreground space-y-0.5">
                            <div className="font-medium text-foreground tabular-nums">
                              {member.active_session_count} sesi aktif
                            </div>
                            <div className="tabular-nums">
                              {member.last_seen_at
                                ? `Aktif ${formatDateTimeID(member.last_seen_at)}`
                                : "Belum pernah masuk"}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => onOpenEdit(member)}
                                aria-label={`Edit ${member.name}`}
                                title="Edit profil & peran"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary-hover text-foreground font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-8"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenResetPassword(member)}
                                aria-label={`Reset sandi ${member.name}`}
                                title="Atur ulang kata sandi"
                                className="inline-flex items-center justify-center p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer min-h-[44px] min-w-[44px] sm:min-h-8 sm:min-w-8"
                              >
                                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>

                              <button
                                type="button"
                                disabled={member.active_session_count === 0}
                                onClick={() => onRequestRevokeSessions(member)}
                                aria-label={`Cabut sesi ${member.name}`}
                                title="Cabut semua sesi aktif"
                                className="inline-flex items-center justify-center p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px] min-w-[44px] sm:min-h-8 sm:min-w-8"
                              >
                                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>

                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => onRequestToggleStatus(member)}
                                aria-label={
                                  isSuspended
                                    ? `Aktifkan ${member.name}`
                                    : `Nonaktifkan ${member.name}`
                                }
                                title={
                                  isSelf
                                    ? "Tidak dapat menonaktifkan akun sendiri"
                                    : isSuspended
                                    ? "Aktifkan kembali akun"
                                    : "Nonaktifkan akun"
                                }
                                className={cn(
                                  "inline-flex items-center justify-center p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px] min-w-[44px] sm:min-h-8 sm:min-w-8",
                                  isSuspended
                                    ? "text-success hover:bg-success-subtle"
                                    : "text-warning hover:bg-warning-subtle"
                                )}
                              >
                                {isSuspended ? (
                                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => onRequestDelete(member)}
                                aria-label={`Hapus ${member.name}`}
                                title={
                                  isSelf
                                    ? "Tidak dapat menghapus akun sendiri"
                                    : "Hapus akun staf"
                                }
                                className="inline-flex items-center justify-center p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-danger-subtle transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px] min-w-[44px] sm:min-h-8 sm:min-w-8"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {total > perPage && (
              <div className="px-4 py-2.5 border-t border-border">
                <PaginationBar
                  page={page}
                  perPage={perPage}
                  total={total}
                  onPageChange={onPageChange}
                  ariaLabel="Halaman Daftar Tim Developer"
                  itemLabel="anggota"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
