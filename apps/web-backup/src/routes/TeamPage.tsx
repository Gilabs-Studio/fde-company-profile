import * as React from 'react';
import {
  TeamView,
  useTeam,
  useInviteMember,
  useUpdateMemberRole,
  useDeleteMember,
  useDeleteInvite,
} from '@/features/team';

export const TeamPage: React.FC = () => {
  const {
    members,
    invites,
    isLoading,
    isError,
    errorMessage,
    refetch,
    canInvite,
    canManage,
    currentUser,
  } = useTeam();

  const {
    inviteMember,
    isInviting,
    errorMessage: inviteError,
  } = useInviteMember();

  const {
    updateRole,
    isUpdating: isUpdatingRole,
    errorMessage: updateRoleError,
  } = useUpdateMemberRole();

  const {
    deleteMember,
    isDeleting: isDeletingMember,
  } = useDeleteMember();

  const {
    deleteInvite,
    isDeleting: isDeletingInvite,
  } = useDeleteInvite();

  return (
    <TeamView
      members={members}
      invites={invites}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={() => refetch()}
      canInvite={canInvite}
      canManage={canManage}
      currentUser={currentUser}
      onInviteMember={inviteMember}
      isInviting={isInviting}
      inviteError={inviteError}
      onUpdateRole={(memberId, role) => updateRole({ memberId, role })}
      isUpdatingRole={isUpdatingRole}
      updateRoleError={updateRoleError}
      onDeleteMember={deleteMember}
      isDeletingMember={isDeletingMember}
      onDeleteInvite={deleteInvite}
      isDeletingInvite={isDeletingInvite}
    />
  );
};

export default TeamPage;
