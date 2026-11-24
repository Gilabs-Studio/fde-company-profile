import * as React from 'react';
import { UserPlus, Users, Mail } from 'lucide-react';
import { TeamMemberList } from './TeamMemberList';
import { PendingInviteList } from './PendingInviteList';
import { InviteMemberDialog } from './InviteMemberDialog';
import { ChangeRoleDialog } from './ChangeRoleDialog';
import type { TeamMember, TeamInvite, InviteMemberRequest } from '../types/team.types';
import type { User } from '@/app/session/types';
import { PageHeader } from '@/shared/ui/page-header';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Tabs, TabList, TabTrigger, TabPanel } from '@/shared/ui/tabs';

export interface TeamViewProps {
  members: TeamMember[];
  invites: TeamInvite[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string | null;
  onRetry: () => void;
  canInvite: boolean;
  canManage: boolean;
  currentUser?: User | null;

  // Invite Member
  onInviteMember: (values: InviteMemberRequest) => void;
  isInviting: boolean;
  inviteError?: string | null;

  // Change Role
  onUpdateRole: (memberId: string, role: 'client_owner' | 'client_member') => void;
  isUpdatingRole: boolean;
  updateRoleError?: string | null;

  // Delete Member
  onDeleteMember: (memberId: string) => void;
  isDeletingMember: boolean;

  // Delete Invite
  onDeleteInvite: (inviteId: string) => void;
  isDeletingInvite: boolean;
}

export const TeamView: React.FC<TeamViewProps> = ({
  members,
  invites,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  canInvite,
  canManage,
  currentUser,
  onInviteMember,
  isInviting,
  inviteError,
  onUpdateRole,
  isUpdatingRole,
  updateRoleError,
  onDeleteMember,
  isDeletingMember,
  onDeleteInvite,
  isDeletingInvite,
}) => {
  const [isInviteOpen, setIsInviteOpen] = React.useState(false);
  const [selectedMemberForRole, setSelectedMemberForRole] = React.useState<TeamMember | null>(null);
  const [selectedMemberForDelete, setSelectedMemberForDelete] = React.useState<TeamMember | null>(null);
  const [selectedInviteForDelete, setSelectedInviteForDelete] = React.useState<TeamInvite | null>(null);

  const handleConfirmDeleteMember = () => {
    if (!selectedMemberForDelete) return;
    onDeleteMember(selectedMemberForDelete.id);
    setSelectedMemberForDelete(null);
  };

  const handleConfirmDeleteInvite = () => {
    if (!selectedInviteForDelete) return;
    onDeleteInvite(selectedInviteForDelete.id);
    setSelectedInviteForDelete(null);
  };

  const handleInviteSubmit = (values: InviteMemberRequest) => {
    onInviteMember(values);
    setIsInviteOpen(false);
  };

  const handleRoleSubmit = (memberId: string, role: 'client_owner' | 'client_member') => {
    onUpdateRole(memberId, role);
    setSelectedMemberForRole(null);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        title="Anggota Tim & Hak Akses"
        description="Kelola anggota organisasi, atur peran wewenang, dan pantau undangan tertunda."
        actions={
          canInvite ? (
            <Button
              onClick={() => setIsInviteOpen(true)}
              className="flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Undang Anggota
            </Button>
          ) : undefined
        }
      />

      {/* Keadaan 1: Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <div className="rounded-md border border-border p-4 space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      )}

      {/* Keadaan 2: Error State */}
      {!isLoading && isError && (
        <ErrorState
          title="Gagal Memuat Anggota Tim"
          message={errorMessage || 'Terjadi kesalahan saat memuat data tim organisasi.'}
          onRetry={onRetry}
        />
      )}

      {/* Keadaan 3: Empty State */}
      {!isLoading && !isError && members.length === 0 && invites.length === 0 && (
        <EmptyState
          title="Belum Ada Anggota Tim"
          description="Undang rekan kerja Anda untuk mulai berkolaborasi di GiLabs Portal."
          icon={<Users className="w-8 h-8" />}
          actionNode={
            canInvite ? (
              <Button onClick={() => setIsInviteOpen(true)} className="cursor-pointer">
                <UserPlus className="w-4 h-4 mr-2" />
                Undang Anggota Pertama
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Keadaan 4: Data Success */}
      {!isLoading && !isError && (members.length > 0 || invites.length > 0) && (
        <Tabs defaultValue="members">
          <TabList className="mb-6">
            <TabTrigger value="members" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Anggota Aktif ({members.length})
            </TabTrigger>
            <TabTrigger value="invites" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Undangan Tertunda ({invites.length})
            </TabTrigger>
          </TabList>

          <TabPanel value="members">
            <TeamMemberList
              members={members}
              canManage={canManage}
              currentUserId={currentUser?.id}
              onOpenChangeRole={setSelectedMemberForRole}
              onOpenDeleteMember={setSelectedMemberForDelete}
            />
          </TabPanel>

          <TabPanel value="invites">
            <PendingInviteList
              invites={invites}
              canManage={canManage}
              onOpenDeleteInvite={setSelectedInviteForDelete}
            />
          </TabPanel>
        </Tabs>
      )}

      {/* Dialog Modal: Undang Anggota */}
      <InviteMemberDialog
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onSubmit={handleInviteSubmit}
        isLoading={isInviting}
        errorMessage={inviteError}
      />

      {/* Dialog Modal: Ubah Peran */}
      <ChangeRoleDialog
        member={selectedMemberForRole}
        isOpen={!!selectedMemberForRole}
        onClose={() => setSelectedMemberForRole(null)}
        onSubmit={handleRoleSubmit}
        isLoading={isUpdatingRole}
        errorMessage={updateRoleError}
      />

      {/* Dialog Konfirmasi: Hapus Anggota */}
      <ConfirmDialog
        isOpen={!!selectedMemberForDelete}
        onClose={() => setSelectedMemberForDelete(null)}
        onConfirm={handleConfirmDeleteMember}
        title="Keluarkan Anggota Tim"
        description={`Apakah Anda yakin ingin mengeluarkan ${
          selectedMemberForDelete?.user?.name || selectedMemberForDelete?.user?.email || 'anggota ini'
        } dari tim? Anggota tersebut akan kehilangan seluruh akses ke proyek dan backlog organisasi ini.`}
        confirmLabel="Keluarkan Anggota"
        cancelLabel="Batal"
        isDestructive
        isLoading={isDeletingMember}
      />

      {/* Dialog Konfirmasi: Batalkan Undangan */}
      <ConfirmDialog
        isOpen={!!selectedInviteForDelete}
        onClose={() => setSelectedInviteForDelete(null)}
        onConfirm={handleConfirmDeleteInvite}
        title="Batalkan Undangan"
        description={`Apakah Anda yakin ingin membatalkan undangan untuk ${selectedInviteForDelete?.email}? Tautan yang telah dikirimkan tidak akan dapat digunakan lagi.`}
        confirmLabel="Batalkan Undangan"
        cancelLabel="Kembali"
        isDestructive
        isLoading={isDeletingInvite}
      />
    </div>
  );
};
