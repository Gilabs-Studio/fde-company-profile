import * as React from 'react';
import { Shield, UserMinus, MoreVertical, ShieldCheck } from 'lucide-react';
import type { TeamMember } from '../types/team.types';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuDivider,
} from '@/shared/ui/dropdown-menu';
import { formatDate } from '@/shared/lib/format';

export interface TeamMemberListProps {
  members: TeamMember[];
  canManage: boolean;
  currentUserId?: string;
  onOpenChangeRole: (member: TeamMember) => void;
  onOpenDeleteMember: (member: TeamMember) => void;
}

export const TeamMemberList: React.FC<TeamMemberListProps> = ({
  members,
  canManage,
  currentUserId,
  onOpenChangeRole,
  onOpenDeleteMember,
}) => {
  return (
    <Table containerClassName="shadow-sm">
      <TableHeader>
        <TableRow>
          <TableHead>Anggota</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Peran</TableHead>
          <TableHead>Bergabung</TableHead>
          {canManage && <TableHead className="text-right">Aksi</TableHead>}
        </TableRow>
      </TableHeader>

      <TableBody>
        {members.map((m) => {
          const isCurrentUser = currentUserId && m.user_id === currentUserId;
          const isOwner = m.role === 'client_owner';

          return (
            <TableRow key={m.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar
                    name={m.user?.name || m.user?.email || 'User'}
                    src={m.user?.avatar_url}
                    size="sm"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 font-medium text-text">
                      <span>{m.user?.name || 'Tanpa Nama'}</span>
                      {isCurrentUser && (
                        <Badge variant="secondary" size="sm">
                          Anda
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </TableCell>

              <TableCell className="text-text-muted font-mono text-xs">
                {m.user?.email || '-'}
              </TableCell>

              <TableCell>
                {isOwner ? (
                  <Badge variant="primary" size="sm" className="flex items-center gap-1 w-fit">
                    <ShieldCheck className="w-3 h-3" />
                    Pemilik
                  </Badge>
                ) : (
                  <Badge variant="secondary" size="sm" className="w-fit">
                    Anggota
                  </Badge>
                )}
              </TableCell>

              <TableCell className="text-text-muted text-xs whitespace-nowrap">
                {formatDate(m.created_at)}
              </TableCell>

              {canManage && (
                <TableCell className="text-right">
                  <DropdownMenu
                    align="right"
                    trigger={
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Opsi untuk ${m.user?.name || m.user?.email}`}
                        className="cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    }
                  >
                    <DropdownMenuItem
                      icon={<Shield className="w-4 h-4" />}
                      onClick={() => onOpenChangeRole(m)}
                    >
                      Ubah Peran
                    </DropdownMenuItem>
                    <DropdownMenuDivider />
                    <DropdownMenuItem
                      variant="danger"
                      icon={<UserMinus className="w-4 h-4" />}
                      onClick={() => onOpenDeleteMember(m)}
                    >
                      Keluarkan dari Tim
                    </DropdownMenuItem>
                  </DropdownMenu>
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
