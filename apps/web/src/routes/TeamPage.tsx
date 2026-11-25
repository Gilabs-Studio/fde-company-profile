"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  TeamMemberList,
  InviteMemberModal,
  useTeam,
  useInviteMember,
  useDeleteInvite,
  type InviteMemberRequest,
} from "@/features/team";
import { AppShell } from "@/components/layout/AppShell";

export function TeamPage() {
  const { members, invites, isLoading, isError, refetch, canInvite, canManage } = useTeam();
  const {
    inviteMember,
    isInviting,
    isSuccess,
    errorMessage: inviteError,
    clearError,
  } = useInviteMember();
  const { deleteInvite, isDeleting } = useDeleteInvite();
  const [isInviteOpen, setIsInviteOpen] = React.useState(false);

  React.useEffect(() => {
    if (isSuccess) {
      setIsInviteOpen(false);
    }
  }, [isSuccess]);

  const handleOpenInvite = () => {
    clearError();
    setIsInviteOpen(true);
  };

  const handleInvite = (values: { email: string; role: string }) => {
    inviteMember({
      email: values.email,
      role: values.role as InviteMemberRequest["role"],
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-foreground tracking-tight">Team</h1>
            <p className="text-xs text-muted-foreground">Kelola anggota organisasi Anda</p>
          </div>

          {canInvite && (
            <Button
              variant="default"
              size="sm"
              onClick={handleOpenInvite}
              className="min-h-[44px] sm:min-h-0"
            >
              <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Undang Anggota
            </Button>
          )}
        </div>

        <TeamMemberList
          members={members || []}
          invites={invites || []}
          isLoading={isLoading}
          isError={isError}
          canManage={canManage}
          onRetry={() => refetch()}
          onCancelInvite={(id) => deleteInvite(id)}
          isCancellingInvite={isDeleting}
        />

        <InviteMemberModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
          onSubmit={handleInvite}
          isLoading={isInviting}
          errorMessage={inviteError}
        />
      </div>
    </AppShell>
  );
}
