import * as React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Rocket } from 'lucide-react';
import { Dialog, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { useSession } from '@/app/session';
import {
  ReleaseDetail,
  StaffReleaseForm,
  useReleaseDetail,
  useUpdateRelease,
  usePublishRelease,
  type ReleaseScope,
  type UpdateReleaseDTO,
} from '@/features/releases';

export const ReleaseDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, organization } = useSession();

  const isStaff = Boolean(user?.staff_role);
  const orgId = organization?.id ?? '';

  const scope: ReleaseScope =
    isStaff && orgId
      ? { scope: 'staff', orgId }
      : { scope: 'client' };

  const { data: release, isLoading, isError, error, refetch } = useReleaseDetail(scope, id);

  const updateMutation = useUpdateRelease();
  const publishMutation = usePublishRelease();

  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  const handleEditSubmit = async (payload: UpdateReleaseDTO) => {
    try {
      await updateMutation.mutateAsync({
        id,
        payload,
      });
      setIsEditDialogOpen(false);
      refetch();
    } catch {
      // Error handled by mutation
    }
  };

  const handlePublish = async () => {
    try {
      await publishMutation.mutateAsync(id);
      refetch();
    } catch {
      // Error handled by mutation
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 pt-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-28" />
        </div>
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-28 w-full" />
        <div className="space-y-4 pt-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !release) {
    return (
      <div className="max-w-4xl mx-auto pt-8">
        <ErrorState
          title="Catatan Rilis Tidak Ditemukan"
          message={
            error instanceof Error
              ? error.message
              : 'Catatan rilis yang Anda cari tidak tersedia atau belum diterbitkan.'
          }
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <>
      <ReleaseDetail
        release={release}
        isStaff={isStaff}
        onBack={() => navigate('/releases')}
        onEditRelease={() => setIsEditDialogOpen(true)}
        onPublishRelease={handlePublish}
        isPublishing={publishMutation.isPending}
      />

      {/* Dialog Sunting Rilis Staf */}
      {isStaff && (
        <Dialog
          isOpen={isEditDialogOpen}
          onClose={() => setIsEditDialogOpen(false)}
          size="xl"
          aria-labelledby="edit-release-dialog-title"
        >
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded bg-primary/10 text-primary">
                <Rocket className="w-5 h-5" aria-hidden="true" />
              </div>
              <DialogTitle id="edit-release-dialog-title">
                {release.status === 'published'
                  ? 'Sunting Catatan Rilis Terbit'
                  : 'Sunting Draft Catatan Rilis'}
              </DialogTitle>
            </div>
          </DialogHeader>

          <StaffReleaseForm
            initialData={release}
            isSaving={updateMutation.isPending}
            onSubmit={handleEditSubmit}
            onCancel={() => setIsEditDialogOpen(false)}
          />
        </Dialog>
      )}
    </>
  );
};

export default ReleaseDetailPage;
