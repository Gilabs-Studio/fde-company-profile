import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { TeamMember } from "../types/team.types";

export interface TeamMemberListProps {
  members: TeamMember[];
  isLoading: boolean;
  onRemoveMember?: (member: TeamMember) => void;
}

export function TeamMemberList({ members, isLoading }: TeamMemberListProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-foreground">Anggota Tim</h3>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-muted-foreground animate-pulse">
          Memuat anggota tim...
        </div>
      ) : members.length === 0 ? (
        <div className="p-6 rounded-xl bg-card text-center text-xs text-muted-foreground">
          Belum ada anggota tim terdaftar.
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((m) => {
            const userName = m.user?.name || "Anggota Tim";
            const userEmail = m.user?.email || "-";
            return (
              <div
                key={m.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-card hover:bg-secondary/60 transition-colors select-none"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={userName} size="default" />
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">{userName}</h4>
                    <p className="text-xs text-muted-foreground">{userEmail}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={m.role === "client_owner" ? "default" : "secondary"}>
                    {m.role === "client_owner" ? "Owner" : "Member"}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
