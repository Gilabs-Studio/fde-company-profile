import * as React from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Users,
  CreditCard,
  Rocket,
  ListTodo,
  AlertCircle,
} from 'lucide-react';
import { adminService } from './admin.service';
import { PageHeader } from '@/shared/ui/page-header';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Tabs, TabList, TabTrigger, TabPanel } from '@/shared/ui/tabs';
import { Skeleton } from '@/shared/ui/skeleton';
import { ErrorState } from '@/shared/ui/error-state';
import { EmptyState } from '@/shared/ui/empty-state';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from '@/shared/ui/dialog';
import { FormField, FieldLabel, FieldDescription } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { formatDate } from '@/shared/lib/format';

// Feature modules reused strictly via public index
import {
  useRequests,
  RequestListView,
  RequestDetailView,
  useRequestDetail,
  useTransitionRequest,
  useComments,
  type RequestItem,
  type RequestStatus,
} from '@/features/requests';

import {
  useReleases,
  useCreateRelease,
  usePublishRelease,
  ReleaseTimeline,
  StaffReleaseForm,
  type CreateReleaseDTO,
} from '@/features/releases';

import {
  useStaffBilling,
  InvoiceList,
  StaffAssignPlanModal,
  StaffCreateInvoiceModal,
  type Invoice,
} from '@/features/billing';

import {
  TeamMemberList,
  PendingInviteList,
  type TeamMember,
  type TeamInvite,
} from '@/features/team';

export const ClientDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const orgId = id || '';
  const currentTab = searchParams.get('tab') || 'overview';

  const handleTabChange = (val: string) => {
    setSearchParams({ tab: val });
  };

  // 1. Org Detail Query
  const orgQuery = useQuery({
    queryKey: ['staff', 'org', orgId],
    queryFn: () => adminService.getOrg(orgId),
    enabled: Boolean(orgId),
  });
  const org = orgQuery.data;

  // 2. Slot Limit Modal State
  const [isSlotModalOpen, setIsSlotModalOpen] = React.useState(false);
  const [newSlotLimit, setNewSlotLimit] = React.useState(2);
  const [slotError, setSlotError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (org?.active_slot_limit) {
      setNewSlotLimit(org.active_slot_limit);
    }
  }, [org?.active_slot_limit]);

  const updateSlotMutation = useMutation({
    mutationFn: async (slots: number) => {
      return adminService.updateOrg(orgId, { active_slot_limit: slots });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff', 'org', orgId] });
      queryClient.invalidateQueries({ queryKey: ['staff', 'orgs'] });
      setIsSlotModalOpen(false);
      setSlotError(null);
    },
    onError: (err: Error) => {
      setSlotError(err.message || 'Gagal mengubah kapasitas slot.');
    },
  });

  // 3. Suspend / Activate Confirm Dialog State
  const [isSuspendConfirmOpen, setIsSuspendConfirmOpen] = React.useState(false);
  const [isActivateConfirmOpen, setIsActivateConfirmOpen] = React.useState(false);

  const updateStatusMutation = useMutation({
    mutationFn: async (status: 'active' | 'suspended') => {
      return adminService.updateOrg(orgId, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff', 'org', orgId] });
      queryClient.invalidateQueries({ queryKey: ['staff', 'orgs'] });
      setIsSuspendConfirmOpen(false);
      setIsActivateConfirmOpen(false);
    },
  });

  // 4. Tab Requests State & Queries
  const [selectedRequest, setSelectedRequest] = React.useState<RequestItem | null>(null);
  const { requests, isLoading: isRequestsLoading, isError: isRequestsError, refetch: refetchRequests } =
    useRequests({ staff: true, orgId });

  const { request: requestDetail, history, isLoading: isDetailLoading } = useRequestDetail(
    selectedRequest?.id || ''
  );
  const { comments, addComment, isAdding: isAddingComment } = useComments(
    selectedRequest?.id || ''
  );
  const { transitionRequest: doTransition, isTransitioning, errorMessage: transitionError } =
    useTransitionRequest({ staff: true, orgId });

  // 5. Tab Releases State & Queries
  const [isCreateReleaseOpen, setIsCreateReleaseOpen] = React.useState(false);
  const { data: releasesData, isLoading: isReleasesLoading, refetch: refetchReleases } =
    useReleases({ scope: 'staff', orgId });
  const releasesList = releasesData?.data || [];

  const createReleaseMutation = useCreateRelease();
  const publishReleaseMutation = usePublishRelease();

  // 6. Tab Billing State & Queries
  const {
    plans,
    orgInvoices,
    isOrgInvoicesLoading,
    assignPlan,
    isAssigningPlan,
    createInvoice,
    isCreatingInvoice,
    sendInvoice,
    voidInvoice,
    refetchOrgInvoices,
  } = useStaffBilling(orgId);

  const [isAssignPlanOpen, setIsAssignPlanOpen] = React.useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = React.useState(false);
  const [billingError, setBillingError] = React.useState<string | null>(null);
  const invoices = (orgInvoices || []) as unknown as Invoice[];

  // 7. Tab Team State & Queries
  const teamQuery = useQuery({
    queryKey: ['staff', 'org', orgId, 'members'],
    queryFn: () => adminService.getOrgMembers(orgId),
    enabled: Boolean(orgId) && currentTab === 'team',
  });
  const members = (teamQuery.data?.members || []) as unknown as TeamMember[];
  const invites = (teamQuery.data?.invites || []) as unknown as TeamInvite[];

  const [isInviteModalOpen, setIsInviteModalOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState('');
  const [inviteError, setInviteError] = React.useState<string | null>(null);

  const inviteMemberMutation = useMutation({
    mutationFn: async (email: string) => {
      return adminService.inviteFirstOwner(orgId, email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff', 'org', orgId, 'members'] });
      setIsInviteModalOpen(false);
      setInviteEmail('');
      setInviteError(null);
    },
    onError: (err: Error) => {
      setInviteError(err.message || 'Gagal mengirimkan undangan.');
    },
  });

  if (orgQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (orgQuery.isError || !org) {
    return (
      <ErrorState
        title="Organisasi Klien Tidak Ditemukan"
        message="Data klien tidak dapat dimuat atau tidak ditemukan di sistem."
        onRetry={() => orgQuery.refetch()}
      />
    );
  }

  const isActive = org.status === 'active';

  return (
    <div className="space-y-6">
      {/* Page Header with Breadcrumbs & Actions */}
      <PageHeader
        title={org.name}
        description={`Domain / Slug: ${org.slug} • Terdaftar sejak ${formatDate(org.created_at)}`}
        breadcrumbs={[
          { label: 'Konsol Staf', href: '/admin' },
          { label: 'Daftar Klien', href: '/admin/clients' },
          { label: org.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isActive ? 'success' : 'danger'} size="md">
              {isActive ? 'Aktif' : 'Ditangguhkan'}
            </Badge>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSlotModalOpen(true)}
              className="cursor-pointer"
            >
              <Sliders className="w-4 h-4 mr-1.5" />
              Ubah Kuota ({org.active_slot_limit} Slot)
            </Button>

            {isActive ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setIsSuspendConfirmOpen(true)}
                className="cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 mr-1.5" />
                Tangguhkan Klien
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsActivateConfirmOpen(true)}
                className="cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                Aktifkan Klien
              </Button>
            )}
          </div>
        }
      />

      {/* 5 Main Tabs */}
      <Tabs value={currentTab} onValueChange={handleTabChange}>
        <TabList>
          <TabTrigger value="overview" className="cursor-pointer">
            <Building2 className="w-4 h-4 mr-1.5" />
            Ringkasan
          </TabTrigger>
          <TabTrigger value="requests" className="cursor-pointer">
            <ListTodo className="w-4 h-4 mr-1.5" />
            Requests ({requests.length})
          </TabTrigger>
          <TabTrigger value="releases" className="cursor-pointer">
            <Rocket className="w-4 h-4 mr-1.5" />
            Catatan Rilis ({releasesList.length})
          </TabTrigger>
          <TabTrigger value="invoices" className="cursor-pointer">
            <CreditCard className="w-4 h-4 mr-1.5" />
            Tagihan & Paket
          </TabTrigger>
          <TabTrigger value="team" className="cursor-pointer">
            <Users className="w-4 h-4 mr-1.5" />
            Tim Klien
          </TabTrigger>
        </TabList>

        {/* TAB 1: RINGKASAN (OVERVIEW) */}
        <TabPanel value="overview" className="pt-4 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Slot Capacity Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Kapasitas Task Aktif</span>
                  <Badge variant="primary" size="sm">
                    {org.active_slot_limit} Slot
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-text-muted">
                  Batas pengerjaan request secara bersamaan yang diizinkan untuk organisasi ini.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSlotModalOpen(true)}
                  className="w-full cursor-pointer"
                >
                  Ubah Batas Slot
                </Button>
              </CardContent>
            </Card>

            {/* Subscription Info Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Paket Langganan</span>
                  <CreditCard className="w-4 h-4 text-primary" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-text-muted">
                  Atur atau perbarui paket langganan aktif organisasi klien ini.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsAssignPlanOpen(true)}
                  className="w-full cursor-pointer"
                >
                  Ganti / Tetapkan Paket
                </Button>
              </CardContent>
            </Card>

            {/* Status & Identitas Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Identitas Klien</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-border-subtle">
                  <span className="text-text-muted">ID Organisasi</span>
                  <span className="font-mono text-text truncate max-w-40">{org.id}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border-subtle">
                  <span className="text-text-muted">Slug URL</span>
                  <span className="font-mono text-text">{org.slug}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-text-muted">Status Akses</span>
                  <span className="font-semibold text-text">
                    {isActive ? 'Aktif Penuh' : 'Ditangguhkan'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabPanel>

        {/* TAB 2: REQUESTS */}
        <TabPanel value="requests" className="pt-4 space-y-4">
          <RequestListView
            requests={requests}
            isLoading={isRequestsLoading}
            isError={isRequestsError}
            onRetry={refetchRequests}
            onSelectRequest={(r) => setSelectedRequest(r)}
            canCreate={false}
          />
        </TabPanel>

        {/* TAB 3: CATATAN RILIS */}
        <TabPanel value="releases" className="pt-4 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-semibold text-text">Riwayat Rilis Klien</h3>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateReleaseOpen(true)}
              className="cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Buat Draf Rilis Baru
            </Button>
          </div>

          {isReleasesLoading && (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          )}

          {!isReleasesLoading && releasesList.length === 0 && (
            <EmptyState
              icon={<Rocket className="w-10 h-10 text-text-muted" />}
              title="Belum Ada Rilis"
              description="Organisasi ini belum memiliki riwayat catatan rilis atau draf."
              actionNode={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsCreateReleaseOpen(true)}
                  className="cursor-pointer"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Buat Draf Pertama
                </Button>
              }
              className="py-12"
            />
          )}

          {!isReleasesLoading && releasesList.length > 0 && (
            <ReleaseTimeline
              releases={releasesList}
              isStaff={true}
              onSelectRelease={() => {}}
              onPublishRelease={async (relId) => {
                await publishReleaseMutation.mutateAsync(relId);
                refetchReleases();
              }}
              isPublishing={publishReleaseMutation.isPending}
            />
          )}
        </TabPanel>

        {/* TAB 4: TAGIHAN & PAKET */}
        <TabPanel value="invoices" className="pt-4 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-semibold text-text">Daftar Tagihan (Invoice)</h3>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAssignPlanOpen(true)}
                className="cursor-pointer"
              >
                Ganti Paket
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateInvoiceOpen(true)}
                className="cursor-pointer"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Buat Invoice Manual
              </Button>
            </div>
          </div>

          <InvoiceList
            invoices={invoices}
            isLoading={isOrgInvoicesLoading}
            isStaff={true}
            onViewInvoice={() => {}}
            onSendInvoice={async (inv) => {
              await sendInvoice(inv.id);
            }}
            onVoidInvoice={async (inv) => {
              await voidInvoice(inv.id);
            }}
          />
        </TabPanel>

        {/* TAB 5: TIM KLIEN */}
        <TabPanel value="team" className="pt-4 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-semibold text-text">Anggota Tim Klien</h3>
              <p className="text-xs text-text-muted">
                Daftar pengguna yang memiliki akses ke organisasi klien ini.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsInviteModalOpen(true)}
              className="cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Undang Anggota Klien
            </Button>
          </div>

          {teamQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {teamQuery.isError && (
            <ErrorState
              title="Gagal Memuat Tim Klien"
              message="Terjadi kendala saat mengambil data anggota dan undangan tim."
              onRetry={() => teamQuery.refetch()}
            />
          )}

          {!teamQuery.isLoading && !teamQuery.isError && (
            <div className="space-y-6">
              <TeamMemberList
                members={members}
                canManage={false}
                onOpenChangeRole={() => {}}
                onOpenDeleteMember={() => {}}
              />

              <div>
                <h4 className="text-sm font-semibold text-text mb-3">Undangan Tertunda</h4>
                <PendingInviteList
                  invites={invites}
                  canManage={false}
                  onOpenDeleteInvite={() => {}}
                />
              </div>
            </div>
          )}
        </TabPanel>
      </Tabs>

      {/* Slot Limit Modal */}
      <Dialog
        isOpen={isSlotModalOpen}
        onClose={() => setIsSlotModalOpen(false)}
        size="sm"
      >
        <DialogHeader>
          <DialogTitle>Ubah Kuota Slot Task Aktif</DialogTitle>
          <DialogDescription>
            Tentukan jumlah slot task maksimal yang dapat dikerjakan secara paralel untuk {org.name}.
          </DialogDescription>
        </DialogHeader>

        <DialogContent className="space-y-4">
          {slotError && (
            <div className="p-3 bg-danger/10 text-danger text-xs rounded-md flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{slotError}</span>
            </div>
          )}

          <FormField isRequired>
            <FieldLabel>Kapasitas Slot Task</FieldLabel>
            <Input
              type="number"
              min={1}
              max={50}
              value={newSlotLimit}
              onChange={(e) => setNewSlotLimit(parseInt(e.target.value, 10) || 1)}
              autoFocus
            />
            <FieldDescription>
              Rentang nilai yang disarankan: 1 hingga 20 slot sesuai kesepakatan paket klien.
            </FieldDescription>
          </FormField>
        </DialogContent>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setIsSlotModalOpen(false)}
            disabled={updateSlotMutation.isPending}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            onClick={() => updateSlotMutation.mutate(newSlotLimit)}
            isLoading={updateSlotMutation.isPending}
            className="cursor-pointer"
          >
            Simpan Perubahan
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Suspend Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isSuspendConfirmOpen}
        onClose={() => setIsSuspendConfirmOpen(false)}
        onConfirm={async () => {
          await updateStatusMutation.mutateAsync('suspended');
        }}
        title="Tangguhkan Organisasi Klien?"
        description={`Anda akan menangguhkan akses organisasi "${org.name}". Seluruh anggota klien tidak akan dapat masuk ke sistem hingga status diaktifkan kembali.`}
        confirmLabel="Ya, Tangguhkan"
        cancelLabel="Batal"
        isDestructive={true}
        isLoading={updateStatusMutation.isPending}
      />

      {/* Activate Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isActivateConfirmOpen}
        onClose={() => setIsActivateConfirmOpen(false)}
        onConfirm={async () => {
          await updateStatusMutation.mutateAsync('active');
        }}
        title="Aktifkan Kembali Organisasi Klien?"
        description={`Akses untuk organisasi "${org.name}" akan dibuka kembali dan seluruh anggota tim dapat masuk ke portal seperti biasa.`}
        confirmLabel="Ya, Aktifkan"
        cancelLabel="Batal"
        isDestructive={false}
        isLoading={updateStatusMutation.isPending}
      />

      {/* Create Release Modal */}
      {isCreateReleaseOpen && (
        <Dialog
          isOpen={true}
          onClose={() => setIsCreateReleaseOpen(false)}
          size="lg"
        >
          <DialogHeader>
            <DialogTitle>Buat Draf Rilis Baru</DialogTitle>
            <DialogDescription>
              Susun catatan rilis untuk organisasi {org.name}.
            </DialogDescription>
          </DialogHeader>
          <DialogContent>
            <StaffReleaseForm
              isSaving={createReleaseMutation.isPending}
              onSubmit={async (payload) => {
                await createReleaseMutation.mutateAsync({
                  orgId,
                  payload: payload as CreateReleaseDTO,
                });
                setIsCreateReleaseOpen(false);
                refetchReleases();
              }}
              onCancel={() => setIsCreateReleaseOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Assign Plan Modal */}
      <StaffAssignPlanModal
        isOpen={isAssignPlanOpen}
        onClose={() => setIsAssignPlanOpen(false)}
        orgId={orgId}
        orgName={org.name}
        plans={plans}
        isAssigning={isAssigningPlan}
        assignError={billingError}
        onAssign={async (planId: string) => {
          setBillingError(null);
          try {
            await assignPlan({ targetOrgId: orgId, data: { plan_id: planId } });
            setIsAssignPlanOpen(false);
            refetchOrgInvoices();
          } catch (err) {
            setBillingError((err as Error).message);
          }
        }}
      />

      {/* Create Manual Invoice Modal */}
      <StaffCreateInvoiceModal
        isOpen={isCreateInvoiceOpen}
        onClose={() => setIsCreateInvoiceOpen(false)}
        orgId={orgId}
        orgName={org.name}
        isCreating={isCreatingInvoice}
        createError={billingError}
        onCreateInvoice={async (data) => {
          setBillingError(null);
          try {
            await createInvoice({ targetOrgId: orgId, data });
            setIsCreateInvoiceOpen(false);
            refetchOrgInvoices();
          } catch (err) {
            setBillingError((err as Error).message);
          }
        }}
      />

      {/* Request Detail View Dialog */}
      {selectedRequest && (
        <RequestDetailView
          isOpen={true}
          onClose={() => setSelectedRequest(null)}
          request={requestDetail || null}
          history={history}
          comments={comments}
          isLoading={isDetailLoading}
          isError={false}
          onTransition={async (targetStatus: RequestStatus, notes) => {
            if (selectedRequest) {
              await doTransition({ id: selectedRequest.id, toStatus: targetStatus, notes });
              refetchRequests();
            }
          }}
          onEdit={() => {}}
          onAddComment={async (c) => {
            await addComment(c);
          }}
          isTransitioning={isTransitioning}
          isAddingComment={isAddingComment}
          transitionError={transitionError}
          isStaff={true}
          canEdit={true}
        />
      )}

      {/* Invite Client Member Modal */}
      <Dialog
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        size="sm"
      >
        <DialogHeader>
          <DialogTitle>Undang Anggota ke {org.name}</DialogTitle>
          <DialogDescription>
            Kirimkan tautan undangan pendaftaran ke email anggota klien.
          </DialogDescription>
        </DialogHeader>

        <DialogContent className="space-y-4">
          {inviteError && (
            <div className="p-3 bg-danger/10 text-danger text-xs rounded-md flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{inviteError}</span>
            </div>
          )}

          <FormField isRequired>
            <FieldLabel>Email Anggota</FieldLabel>
            <Input
              type="email"
              placeholder="nama@perusahaan.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              autoFocus
            />
          </FormField>
        </DialogContent>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setIsInviteModalOpen(false)}
            disabled={inviteMemberMutation.isPending}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            variant="primary"
            onClick={() => inviteMemberMutation.mutate(inviteEmail)}
            isLoading={inviteMemberMutation.isPending}
            className="cursor-pointer"
          >
            Kirim Undangan
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};

export default ClientDetailPage;
