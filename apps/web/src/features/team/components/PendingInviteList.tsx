import * as React from 'react';
import { Mail, Clock, XCircle, ShieldCheck } from 'lucide-react';
import type { TeamInvite } from '../types/team.types';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { formatDate } from '@/shared/lib/format';

export interface PendingInviteListProps {
  invites: TeamInvite[];
  canManage: boolean;
  onOpenDeleteInvite: (invite: TeamInvite) => void;
}

export const PendingInviteList: React.FC<PendingInviteListProps> = ({
  invites,
  canManage,
  onOpenDeleteInvite,
}) => {
  if (invites.length === 0) {
    return (
      <div className="p-8 text-center border border-dashed border-border rounded-lg bg-surface-raised/20">
        <Mail className="w-8 h-8 mx-auto text-text-muted mb-2" />
        <h3 className="text-sm font-semibold text-text">Tidak Ada Undangan Tertunda</h3>
        <p className="text-xs text-text-muted mt-1 max-w-sm mx-auto">
          Semua undangan yang dikirimkan telah diterima atau belum ada undangan baru yang dikirimkan.
        </p>
      </div>
    );
  }

  return (
    <Table containerClassName="shadow-sm">
      <TableHeader>
        <TableRow>
          <TableHead>Email Tujuan</TableHead>
          <TableHead>Peran Ditawarkan</TableHead>
          <TableHead>Berlaku Sampai</TableHead>
          {canManage && <TableHead className="text-right">Aksi</TableHead>}
        </TableRow>
      </TableHeader>

      <TableBody>
        {invites.map((inv) => {
          const isOwner = inv.role === 'client_owner';

          return (
            <TableRow key={inv.id}>
              <TableCell className="font-mono text-xs text-text">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-text-muted shrink-0" />
                  <span>{inv.email}</span>
                </div>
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
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatDate(inv.expires_at)}</span>
                </div>
              </TableCell>

              {canManage && (
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:text-danger hover:bg-danger/10 cursor-pointer"
                    onClick={() => onOpenDeleteInvite(inv)}
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Batalkan
                  </Button>
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
