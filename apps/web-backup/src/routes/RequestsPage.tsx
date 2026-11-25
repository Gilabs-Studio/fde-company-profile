import * as React from 'react';
import { useSession } from '@/app/session';
import {
  useRequests,
  useCapacity,
  useRequestDetail,
  useComments,
  useCreateRequest,
  useUpdateRequest,
  useTransitionRequest,
  useRequestFilters,
  useRequestUIStore,
  CapacityMeter,
  RequestFilterBar,
  RequestListView,
  RequestBoardView,
  RequestFormModal,
  RequestDetailView,
  type RequestItem,
  type CreateRequestFormValues,
  type RequestStatus,
  type ServiceScope,
  type PaginationMeta,
} from '@/features/requests';
import { PageHeader } from '@/shared/ui/page-header';

export const RequestsPage: React.FC = () => {
  const { user, organization, permissions } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const scope: ServiceScope = React.useMemo(
    () =>
      isStaff
        ? { staff: true, orgId: organization?.id || '' }
        : { client: true },
    [isStaff, organization?.id]
  );

  const canCreate =
    permissions.includes('*') ||
    permissions.includes('backlog:create') ||
    isStaff;

  // Filter params synced with URL
  const { filters, setFilter, setPage, resetFilters } = useRequestFilters();

  // Zustand UI Store
  const {
    viewMode,
    setViewMode,
    selectedRequestId,
    setSelectedRequestId,
    isCreateModalOpen,
    setIsCreateModalOpen,
    isEditModalOpen,
    setIsEditModalOpen,
  } = useRequestUIStore();

  // Queries
  const {
    requests,
    meta,
    isLoading: isRequestsLoading,
    isError: isRequestsError,
    error: requestsError,
    refetch: refetchRequests,
  } = useRequests(filters, scope);

  const {
    capacity,
    isLoading: isCapacityLoading,
    refetch: refetchCapacity,
  } = useCapacity(scope);

  const isSlotFull = capacity
    ? capacity.active_slots_used >= capacity.active_slot_limit
    : false;

  const {
    request: selectedRequest,
    history,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useRequestDetail(selectedRequestId, scope);

  const {
    comments,
    isLoading: isCommentsLoading,
    addComment,
    isAdding: isAddingComment,
    addError: commentError,
  } = useComments(selectedRequestId, scope);

  // Mutations
  const {
    createRequest,
    isCreating,
    errorMessage: createError,
  } = useCreateRequest(scope);

  const {
    updateRequest,
    isUpdating,
    errorMessage: updateError,
  } = useUpdateRequest(scope);

  const {
    transitionStatus,
    isTransitioning,
    errorMessage: transitionError,
  } = useTransitionRequest(scope);

  // Pagination meta adapter
  const paginationMeta: PaginationMeta | undefined = React.useMemo(() => {
    if (!meta || meta.page === undefined || meta.per_page === undefined || meta.total === undefined) {
      return undefined;
    }
    return {
      page: meta.page,
      per_page: meta.per_page,
      total: meta.total,
      total_items: meta.total,
      total_pages: Math.ceil(meta.total / (meta.per_page || 10)),
    };
  }, [meta]);

  // Handlers
  const handleSelectRequest = (req: RequestItem) => {
    setSelectedRequestId(req.id);
  };

  const handleCloseDetail = () => {
    setSelectedRequestId(null);
  };

  const handleCreateSubmit = async (values: CreateRequestFormValues) => {
    await createRequest(values);
    setIsCreateModalOpen(false);
    refetchRequests();
    refetchCapacity();
  };

  const handleEditSubmit = async (values: CreateRequestFormValues) => {
    if (!selectedRequestId) return;
    await updateRequest({ id: selectedRequestId, data: values });
    setIsEditModalOpen(false);
    refetchDetail();
    refetchRequests();
  };

  const handleTransition = async (targetStatus: RequestStatus, notes?: string) => {
    if (!selectedRequestId) return;
    try {
      await transitionStatus({ id: selectedRequestId, toStatus: targetStatus, notes });
      refetchDetail();
      refetchRequests();
      refetchCapacity();
    } catch {
      // Handled via transitionError state in hook
    }
  };

  const handleAddComment = async (data: { body: string; is_internal?: boolean }) => {
    await addComment({ body: data.body, isInternal: data.is_internal });
  };

  const handleOpenEdit = () => {
    setIsEditModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Backlog & Permintaan"
        description="Kelola daftar permintaan fitur, perbaikan bug, dan pantau kapasitas slot aktif tim engineering."
      />

      {/* Capacity Meter */}
      <div className="min-h-20">
        <CapacityMeter
          capacity={capacity}
          isLoading={isCapacityLoading}
          isSlotFull={isSlotFull}
        />
      </div>

      {/* Filter Bar */}
      <RequestFilterBar
        filters={filters}
        onFilterChange={setFilter}
        onReset={resetFilters}
        onCreateNew={() => setIsCreateModalOpen(true)}
        canCreate={canCreate}
        viewMode={viewMode}
        onToggleView={setViewMode}
      />

      {/* Main View: List or Board */}
      <div className="min-h-96">
        {viewMode === 'list' ? (
          <RequestListView
            requests={requests}
            isLoading={isRequestsLoading}
            isError={isRequestsError}
            errorMessage={requestsError?.message}
            onRetry={refetchRequests}
            onSelectRequest={handleSelectRequest}
            onCreateNew={() => setIsCreateModalOpen(true)}
            canCreate={canCreate}
            meta={paginationMeta}
            onPageChange={setPage}
          />
        ) : (
          <RequestBoardView
            requests={requests}
            isLoading={isRequestsLoading}
            isError={isRequestsError}
            errorMessage={requestsError?.message}
            onRetry={refetchRequests}
            onSelectRequest={handleSelectRequest}
            onCreateNew={() => setIsCreateModalOpen(true)}
            canCreate={canCreate}
          />
        )}
      </div>

      {/* Create Modal */}
      <RequestFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateSubmit}
        isLoading={isCreating}
        errorMessage={createError}
      />

      {/* Edit Modal */}
      {selectedRequest && isEditModalOpen && (
        <RequestFormModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          initialData={selectedRequest}
          onSubmit={handleEditSubmit}
          isLoading={isUpdating}
          errorMessage={updateError}
        />
      )}

      {/* Detail View Modal */}
      <RequestDetailView
        isOpen={Boolean(selectedRequestId && selectedRequest)}
        onClose={handleCloseDetail}
        request={selectedRequest}
        history={history}
        comments={comments}
        isLoading={isDetailLoading}
        isError={isDetailError}
        errorMessage={detailError?.message}
        onTransition={handleTransition}
        onEdit={handleOpenEdit}
        onAddComment={handleAddComment}
        isTransitioning={isTransitioning}
        isAddingComment={isCommentsLoading || isAddingComment}
        transitionError={transitionError}
        commentError={commentError}
        isStaff={isStaff}
        canEdit={Boolean(selectedRequest && selectedRequest.status === 'inbox')}
        isSlotFull={isSlotFull}
      />
    </div>
  );
};

export default RequestsPage;
