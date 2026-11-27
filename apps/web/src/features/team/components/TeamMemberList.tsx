import * as React from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateID } from "@/shared/lib/format";
import type { TeamInvite, TeamMember } from "../types/team.types";

export interface TeamMemberListProps {
  members: TeamMember[];
  invites?: TeamInvite[];
  isLoading: boolean;
  isError?: boolean;
  canManage?: boolean;
  onRetry?: () => void;
  onCancelInvite?: (inviteId: string) => void;
  isCancellingInvite?: boolean;
}

export function TeamMemberList({
  members,
  invites = [],
  isLoading,
  isError = false,
  canManage = false,
  onRetry,
  onCancelInvite,
  isCancellingInvite = false,
}: TeamMemberListProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-foreground">Anggota Tim</h2>

        <div className="threads-container overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : isError ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-destructive">Gagal memuat daftar tim.</p>
              {onRetry && (
                <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Coba Lagi
                </Button>
              )}
            </div>
          ) : members.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Belum ada anggota tim terdaftar.
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {members.map((m) => {
                const userName = m.user?.name || "Anggota Tim";
                const userEmail = m.user?.email || "-";
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between p-4 hover:bg-surface-raised transition-colors select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={userName} size="default" />
                      <div className="min-w-0">
                        <h3 className="text-xs font-semibold text-foreground truncate">{userName}</h3>
                        <p className="text-xs text-muted-foreground truncate">
                          {userEmail}
                          {m.user?.whatsapp ? ` • WA: ${m.user.whatsapp}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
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
      </div>

      {invites.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Undangan Tertunda</h2>
          <div className="threads-container overflow-hidden divide-y divide-border/40">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 p-4 hover:bg-surface-raised transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold text-foreground truncate">{inv.email}</div>
                  <div className="text-xs text-muted-foreground">
                    {inv.role === "client_owner" ? "Owner" : "Member"} • Berlaku hingga{" "}
                    {formatDateID(inv.expires_at)}
                  </div>
                </div>

                {canManage && onCancelInvite && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isCancellingInvite}
                    onClick={() => onCancelInvite(inv.id)}
                    aria-label={`Batalkan undangan ${inv.email}`}
                    className="text-muted-foreground hover:text-destructive shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    Batalkan
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
