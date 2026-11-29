"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AppShell } from "@/components/layout/AppShell";
import { AdminDevelopersPageSkeleton } from "@/components/layout/PageSkeletons";
import { useSession } from "@/app/session";
import {
  StaffTeamManagementView,
  useCreateStaffMember,
  useDeleteStaffMember,
  useResetStaffPassword,
  useRevokeStaffSessions,
  useStaffTeam,
  useStaffTeamUIStore,
  useUpdateStaffMember,
  type CreateStaffMemberPayload,
  type ResetStaffPasswordPayload,
  type StaffMember,
  type UpdateStaffMemberPayload,
} from "@/features/staff-team";

const StaffMemberFormModal = dynamic(
  () => import("@/features/staff-team").then((m) => m.StaffMemberFormModal),
  { ssr: false }
);
const StaffResetPasswordModal = dynamic(
  () => import("@/features/staff-team").then((m) => m.StaffResetPasswordModal),
  { ssr: false }
);
const StaffConfirmActionModal = dynamic(
  () => import("@/features/staff-team").then((m) => m.StaffConfirmActionModal),
  { ssr: false }
);

type ConfirmIntent =
  | { type: "revoke"; member: StaffMember }
  | { type: "toggle-status"; member: StaffMember }
  | { type: "delete"; member: StaffMember }
  | null;

function AdminDevelopersPageContent() {
  const { user } = useSession();
  const isAdmin = user?.staff_role === "staff_admin";

  const {
    roleFilter,
    statusFilter,
    searchQuery,
    page,
    setRoleFilter,
    setStatusFilter,
    setSearchQuery,
    setPage,
    resetFilters,
  } = useStaffTeamUIStore();

  const perPage = 20;
  const teamQuery = useStaffTeam(
    {
      role: roleFilter,
      status: statusFilter,
      q: searchQuery.trim() || undefined,
      page,
      per_page: perPage,
    },
    { enabled: isAdmin }
  );

  const createApi = useCreateStaffMember();
  const updateApi = useUpdateStaffMember();
  const resetPasswordApi = useResetStaffPassword();
  const revokeApi = useRevokeStaffSessions();
  const deleteApi = useDeleteStaffMember();

  const [formState, setFormState] = React.useState<{
    open: boolean;
    mode: "create" | "edit";
    member: StaffMember | null;
  }>({ open: false, mode: "create", member: null });
  const [resetTarget, setResetTarget] = React.useState<StaffMember | null>(null);
  const [confirmIntent, setConfirmIntent] = React.useState<ConfirmIntent>(null);
  const [announcement, setAnnouncement] = React.useState("");

  const handleOpenCreate = () => {
    createApi.resetError();
    setFormState({ open: true, mode: "create", member: null });
  };

  const handleOpenEdit = (member: StaffMember) => {
    updateApi.resetError();
    setFormState({ open: true, mode: "edit", member });
  };

  const handleCreate = async (payload: CreateStaffMemberPayload) => {
    const created = await createApi.createMember(payload);
    setFormState({ open: false, mode: "create", member: null });
    setAnnouncement(`Akun ${created.name} berhasil didaftarkan.`);
  };

  const handleUpdate = async (id: string, payload: UpdateStaffMemberPayload) => {
    const updated = await updateApi.updateMember({ id, payload });
    setFormState({ open: false, mode: "edit", member: null });
    setAnnouncement(`Data ${updated.name} berhasil diperbarui.`);
  };

  const handleResetPassword = async (id: string, payload: ResetStaffPasswordPayload) => {
    const res = await resetPasswordApi.resetPassword({ id, payload });
    setResetTarget(null);
    setAnnouncement(res.message);
  };

  const handleConfirmAction = async () => {
    if (!confirmIntent) return;
    if (confirmIntent.type === "revoke") {
      const res = await revokeApi.revokeSessions(confirmIntent.member.id);
      setAnnouncement(res.message);
    } else if (confirmIntent.type === "toggle-status") {
      const nextStatus =
        confirmIntent.member.status === "suspended" ? "active" : "suspended";
      await updateApi.updateMember({
        id: confirmIntent.member.id,
        payload: { status: nextStatus },
      });
      setAnnouncement(
        nextStatus === "suspended"
          ? `Akun ${confirmIntent.member.name} dinonaktifkan.`
          : `Akun ${confirmIntent.member.name} diaktifkan kembali.`
      );
    } else if (confirmIntent.type === "delete") {
      await deleteApi.deleteMember(confirmIntent.member.id);
      setAnnouncement(`Akun ${confirmIntent.member.name} berhasil dihapus.`);
    }
    setConfirmIntent(null);
  };

  const confirmCopy = React.useMemo(() => {
    if (!confirmIntent) {
      return {
        title: "",
        description: "",
        confirmLabel: "",
        destructive: false,
        isLoading: false,
        errorMessage: null as string | null,
      };
    }
    if (confirmIntent.type === "revoke") {
      return {
        title: "Cabut Semua Sesi Aktif",
        description: `Seluruh sesi login ${confirmIntent.member.name} (${confirmIntent.member.active_session_count} sesi) akan dihentikan paksa dan harus masuk ulang.`,
        confirmLabel: "Cabut Sesi",
        destructive: false,
        isLoading: revokeApi.isRevoking,
        errorMessage: revokeApi.errorMessage,
      };
    }
    if (confirmIntent.type === "toggle-status") {
      const isSuspended = confirmIntent.member.status === "suspended";
      return {
        title: isSuspended ? "Aktifkan Kembali Akun" : "Nonaktifkan Akun Staf",
        description: isSuspended
          ? `Akun ${confirmIntent.member.name} akan diaktifkan kembali sehingga dapat masuk ke portal.`
          : `Akun ${confirmIntent.member.name} akan dinonaktifkan dan semua sesi aktifnya dicabut segera.`,
        confirmLabel: isSuspended ? "Aktifkan Akun" : "Nonaktifkan",
        destructive: !isSuspended,
        isLoading: updateApi.isUpdating,
        errorMessage: updateApi.errorMessage,
      };
    }
    return {
      title: "Hapus Akun Staf",
      description: `Akun ${confirmIntent.member.name} (${confirmIntent.member.email}) akan dihapus dari tim internal dan semua sesinya dicabut.`,
      confirmLabel: "Hapus Akun",
      destructive: true,
      isLoading: deleteApi.isDeleting,
      errorMessage: deleteApi.errorMessage,
    };
  }, [
    confirmIntent,
    deleteApi.errorMessage,
    deleteApi.isDeleting,
    revokeApi.errorMessage,
    revokeApi.isRevoking,
    updateApi.errorMessage,
    updateApi.isUpdating,
  ]);

  return (
    <AppShell isStaff staffOverviewMode>
      <StaffTeamManagementView
        items={teamQuery.items}
        summary={teamQuery.summary}
        total={teamQuery.meta?.total ?? teamQuery.items.length}
        page={page}
        perPage={perPage}
        currentUserId={user?.id}
        roleFilter={roleFilter}
        statusFilter={statusFilter}
        searchQuery={searchQuery}
        isLoading={teamQuery.isLoading}
        isError={teamQuery.isError}
        announcement={announcement}
        onRoleFilterChange={setRoleFilter}
        onStatusFilterChange={setStatusFilter}
        onSearchQueryChange={setSearchQuery}
        onPageChange={setPage}
        onResetFilters={resetFilters}
        onRetry={() => void teamQuery.refetch()}
        onOpenCreate={handleOpenCreate}
        onOpenEdit={handleOpenEdit}
        onOpenResetPassword={(member) => {
          resetPasswordApi.resetError();
          setResetTarget(member);
        }}
        onRequestRevokeSessions={(member) => {
          revokeApi.resetError();
          setConfirmIntent({ type: "revoke", member });
        }}
        onRequestToggleStatus={(member) => {
          updateApi.resetError();
          setConfirmIntent({ type: "toggle-status", member });
        }}
        onRequestDelete={(member) => {
          deleteApi.resetError();
          setConfirmIntent({ type: "delete", member });
        }}
      />

      <StaffMemberFormModal
        isOpen={formState.open}
        mode={formState.mode}
        initialMember={formState.member}
        isSelf={Boolean(user?.id && formState.member?.id === user.id)}
        isSubmitting={formState.mode === "create" ? createApi.isCreating : updateApi.isUpdating}
        errorMessage={
          formState.mode === "create" ? createApi.errorMessage : updateApi.errorMessage
        }
        onClose={() => setFormState({ open: false, mode: "create", member: null })}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <StaffResetPasswordModal
        isOpen={Boolean(resetTarget)}
        member={resetTarget}
        isSubmitting={resetPasswordApi.isResetting}
        errorMessage={resetPasswordApi.errorMessage}
        onClose={() => setResetTarget(null)}
        onSubmit={handleResetPassword}
      />

      <StaffConfirmActionModal
        isOpen={Boolean(confirmIntent)}
        onClose={() => setConfirmIntent(null)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel={confirmCopy.confirmLabel}
        destructive={confirmCopy.destructive}
        isLoading={confirmCopy.isLoading}
        errorMessage={confirmCopy.errorMessage}
        onConfirm={handleConfirmAction}
      />
    </AppShell>
  );
}

export function AdminDevelopersPage() {
  return (
    <React.Suspense
      fallback={
        <AppShell isStaff staffOverviewMode>
          <AdminDevelopersPageSkeleton />
        </AppShell>
      }
    >
      <AdminDevelopersPageContent />
    </React.Suspense>
  );
}
