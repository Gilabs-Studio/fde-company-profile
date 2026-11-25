"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TeamMemberList, InviteMemberModal, useTeam, useInviteMember, type InviteMemberRequest } from "@/features/team";
import { AppShell } from "@/components/layout/AppShell";

export function TeamPage() {
  const { members, isLoading } = useTeam();
  const { inviteMember, isInviting } = useInviteMember();
  const [isInviteOpen, setIsInviteOpen] = React.useState(false);

  const handleInvite = async (values: { email: string; role: string }) => {
    await inviteMember({ email: values.email, role: values.role as InviteMemberRequest['role'] });
    setIsInviteOpen(false);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground tracking-tight">Team</h1>
            <p className="text-xs text-muted-foreground">Kelola anggota organisasi Anda</p>
          </div>

          <Button variant="default" size="sm" onClick={() => setIsInviteOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" />
            Undang Anggota
          </Button>
        </div>

        <TeamMemberList members={members || []} isLoading={isLoading} />

        <InviteMemberModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
          onSubmit={handleInvite}
          isLoading={isInviting}
        />
      </div>
    </AppShell>
  );
}
