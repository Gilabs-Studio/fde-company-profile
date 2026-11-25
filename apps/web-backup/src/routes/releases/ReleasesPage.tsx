import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Plus } from 'lucide-react';
import { PageHeader } from '@/shared/ui/page-header';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { Pagination } from '@/shared/ui/pagination';
import { useSession } from '@/app/session';
import {
  ReleaseTimeline,
  ReleaseEmptyState,
  StaffReleaseForm,
  useReleases,
  useCreateRelease,
  useUpdateRelease,
  usePublishRelease,
  type Release,
  type ReleaseScope,
  type CreateReleaseDTO,
  type UpdateReleaseDTO,
} from '@/features/releases';

export const ReleasesPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, organization } = useSession();

  const isStaff = Boolean(user?.staff_role);
  const orgId = organization?.id ?? '';

  const scope: ReleaseScope =
    isStaff && orgId
      ? { scope: 'staff', orgId }
      : { scope: 'client' };

  const [page, setPage] = React.useState(1);
  const perPage = 10;

  const { data, isLoading, isError, error, refetch } = useReleases(scope, page, perPage);

  const createMutation = useCreateRelease();
  const updateMutation = useUpdateRelease();
  const publishMutation = usePublishRelease();

  // State dialog formulir staf
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingRelease, setEditingRelease] = React.useState<Release | null>(null);

  const handleOpenCreate = () => {
    setEditingRelease(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (rel: Release) => {
    setEditingRelease(rel);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingRelease(null);
  };

  const handleFormSubmit = async (payload: CreateReleaseDTO | UpdateReleaseDTO) => {
    try {
      if (editingRelease) {
        await updateMutation.mutateAsync({
          id: editingRelease.id,
          payload: payload as UpdateReleaseDTO,
        });
      } else {
        await createMutation.mutateAsync({
          orgId: orgId || 'org_default',
          payload: payload as CreateReleaseDTO,
        });
      }
      handleCloseForm();
      refetch();
    } catch {
      // Error handled by react-query / form field validation
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await publishMutation.mutateAsync(id);
      refetch();
    } catch {
      // Error handling
    }
  };

  const releases = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Catatan Rilis"
        description="Dokumentasi riwayat pembaruan sistem, fitur baru, dan perbaikan performa dari tim rekayasa GiLabs."
        breadcrumbs={[
          { label: 'Dashboard', href: '/' },
          { label: 'Catatan Rilis' },
        ]}
        actions={
          isStaff ? (
            <Button
              variant="primary"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Buat Catatan Rilis</span>
            </Button>
          ) : undefined
        }
      />

      {/* UX State: 1. Loading */}
      {isLoading && (
        <div className="space-y-6 pl-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-lg border border-border bg-surface space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-5 w-20" />
              </div>
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-14 w-full" />
            </div>
          ))}
        </div>
      )}

      {/* UX State: 2. Error */}
      {!isLoading && isError && (
        <ErrorState
          title="Gagal Memuat Catatan Rilis"
          message={error instanceof Error ? error.message : 'Terjadi gangguan jaringan saat memuat catatan rilis.'}
          onRetry={() => refetch()}
        />
      )}

      {/* UX State: 3. Empty */}
      {!isLoading && !isError && releases.length === 0 && (
        <ReleaseEmptyState isStaff={isStaff} onCreateRelease={handleOpenCreate} />
      )}

      {/* UX State: 4. Success */}
      {!isLoading && !isError && releases.length > 0 && (
        <div className="space-y-6">
          <ReleaseTimeline
            releases={releases}
            isStaff={isStaff}
            onSelectRelease={(id) => navigate(`/releases/${id}`)}
            onEditRelease={handleOpenEdit}
            onPublishRelease={handlePublish}
            isPublishing={publishMutation.isPending}
          />

          {totalPages > 1 && (
            <div className="pt-4 flex justify-center">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </div>
      )}

      {/* Dialog Form Pembuatan / Penyuntingan Rilis Staf */}
      <Dialog
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        size="xl"
        aria-labelledby="release-form-dialog-title"
      >
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded bg-primary/10 text-primary">
              <Rocket className="w-5 h-5" aria-hidden="true" />
            </div>
            <DialogTitle id="release-form-dialog-title">
              {editingRelease
                ? editingRelease.status === 'published'
                  ? 'Sunting Catatan Rilis Terbit'
                  : 'Sunting Draft Catatan Rilis'
                : 'Buat Catatan Rilis Baru'}
            </DialogTitle>
          </div>
        </DialogHeader>

        <StaffReleaseForm
          initialData={editingRelease}
          isSaving={createMutation.isPending || updateMutation.isPending}
          onSubmit={handleFormSubmit}
          onCancel={handleCloseForm}
        />
      </Dialog>
    </div>
  );
};

export default ReleasesPage;
