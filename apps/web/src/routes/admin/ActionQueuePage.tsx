import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Inbox,
  Clock,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { requestService, type RequestItem } from '@/features/requests';
import {
  useStaffPayments,
  StaffPaymentReviewModal,
  billingService,
  type Payment,
} from '@/features/billing';
import { adminService } from './admin.service';
import { PageHeader } from '@/shared/ui/page-header';
import { Card, CardContent } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Tabs, TabList, TabTrigger, TabPanel } from '@/shared/ui/tabs';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/shared/ui/table';
import { Skeleton } from '@/shared/ui/skeleton';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogFooter,
} from '@/shared/ui/dialog';
import { FormField, FieldLabel } from '@/shared/ui/form-field';
import { Select } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';
import { formatDate, formatRupiah } from '@/shared/lib/format';

export const ActionQueuePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = React.useState('inbox');

  // Selected request for transition dialog
  const [transitionTarget, setTransitionTarget] = React.useState<RequestItem | null>(null);
  const [targetStatus, setTargetStatus] = React.useState<string>('backlog');
  const [transitionReason, setTransitionReason] = React.useState<string>('');
  const [transitionError, setTransitionError] = React.useState<string | null>(null);

  // Selected payment for review modal
  const [selectedPayment, setSelectedPayment] = React.useState<Payment | null>(null);

  // 1. Inbox Requests Query
  const inboxQuery = useQuery({
    queryKey: ['staff', 'requests', 'inbox'],
    queryFn: async () => {
      const res = await requestService.getRequests(
        { status: 'inbox', per_page: 50 },
        { staff: true, orgId: '' }
      );
      return res.data;
    },
  });

  // 2. In-Review Requests Query
  const inReviewQuery = useQuery({
    queryKey: ['staff', 'requests', 'in_review'],
    queryFn: async () => {
      const res = await requestService.getRequests(
        { status: 'in_review', per_page: 50 },
        { staff: true, orgId: '' }
      );
      return res.data;
    },
  });

  // 3. Pending Payments Query
  const {
    payments: pendingPayments,
    isLoading: isPaymentsLoading,
    isError: isPaymentsError,
    refetch: refetchPayments,
    confirmPayment,
    isConfirming,
    rejectPayment,
    isRejecting,
  } = useStaffPayments({ status: 'pending', per_page: 50 });

  // Transition mutation
  const transitionMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      return adminService.transitionRequest(id, status, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff', 'requests'] });
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      setTransitionTarget(null);
      setTransitionReason('');
      setTransitionError(null);
    },
    onError: (err: Error) => {
      setTransitionError(err.message || 'Gagal mengubah status request.');
    },
  });

  const handleOpenTransition = (item: RequestItem, defaultNextStatus: string) => {
    setTransitionTarget(item);
    setTargetStatus(defaultNextStatus);
    setTransitionReason('');
    setTransitionError(null);
  };

  const handleConfirmTransition = () => {
    if (!transitionTarget) return;
    transitionMutation.mutate({
      id: transitionTarget.id,
      status: targetStatus,
      reason: transitionReason.trim() || undefined,
    });
  };

  const inboxCount = inboxQuery.data?.length ?? 0;
  const inReviewCount = inReviewQuery.data?.length ?? 0;
  const paymentsCount = pendingPayments?.length ?? 0;
  const totalCount = inboxCount + inReviewCount + paymentsCount;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Antrean Perlu Tindakan"
        description="Daftar permintaan klien dan bukti pembayaran yang memerlukan penanganan atau konfirmasi staf."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={totalCount > 0 ? 'warning' : 'secondary'} size="md">
              {totalCount} Tindakan Tertunda
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                inboxQuery.refetch();
                inReviewQuery.refetch();
                refetchPayments();
              }}
              className="cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 mr-1.5" />
              Segarkan
            </Button>
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('inbox')}
          className="text-left w-full cursor-pointer focus-visible:outline-none"
        >
          <Card
            className={`transition-all hover:border-primary ${
              activeTab === 'inbox' ? 'border-primary ring-1 ring-primary' : ''
            }`}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Request Inbox</p>
                <p className="text-2xl font-bold text-text mt-1">{inboxCount}</p>
                <p className="text-xs text-text-muted mt-0.5">Menunggu respon awal</p>
              </div>
              <div className="w-10 h-10 rounded-md bg-warning/10 text-warning flex items-center justify-center">
                <Inbox className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('in_review')}
          className="text-left w-full cursor-pointer focus-visible:outline-none"
        >
          <Card
            className={`transition-all hover:border-primary ${
              activeTab === 'in_review' ? 'border-primary ring-1 ring-primary' : ''
            }`}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Request In Review</p>
                <p className="text-2xl font-bold text-text mt-1">{inReviewCount}</p>
                <p className="text-xs text-text-muted mt-0.5">Menunggu validasi hasil</p>
              </div>
              <div className="w-10 h-10 rounded-md bg-info/10 text-info flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className="text-left w-full cursor-pointer focus-visible:outline-none"
        >
          <Card
            className={`transition-all hover:border-primary ${
              activeTab === 'payments' ? 'border-primary ring-1 ring-primary' : ''
            }`}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Bukti Pembayaran</p>
                <p className="text-2xl font-bold text-text mt-1">{paymentsCount}</p>
                <p className="text-xs text-text-muted mt-0.5">Menunggu verifikasi</p>
              </div>
              <div className="w-10 h-10 rounded-md bg-success/10 text-success flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </button>
      </div>

      {/* Tabs Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabList>
          <TabTrigger value="inbox" className="cursor-pointer">
            Request Baru Inbox ({inboxCount})
          </TabTrigger>
          <TabTrigger value="in_review" className="cursor-pointer">
            Request Dalam Review ({inReviewCount})
          </TabTrigger>
          <TabTrigger value="payments" className="cursor-pointer">
            Pembayaran Menunggu Tinjauan ({paymentsCount})
          </TabTrigger>
        </TabList>

        {/* Tab 1: Inbox Requests */}
        <TabPanel value="inbox" className="pt-4">
          {inboxQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {inboxQuery.isError && (
            <ErrorState
              title="Gagal Memuat Antrean Inbox"
              message="Terjadi kendala saat mengambil data request inbox."
              onRetry={() => inboxQuery.refetch()}
            />
          )}

          {!inboxQuery.isLoading && !inboxQuery.isError && inboxCount === 0 && (
            <EmptyState
              icon={<CheckCircle2 className="w-10 h-10 text-success" />}
              title="Antrean Inbox Bersih"
              description="Tidak ada request baru dari klien yang menunggu pemrosesan."
              className="py-12"
            />
          )}

          {!inboxQuery.isLoading && !inboxQuery.isError && inboxCount > 0 && (
            <div className="border border-border rounded-lg overflow-hidden bg-surface">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Request</TableHead>
                    <TableHead>Judul</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Prioritas</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inboxQuery.data?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-semibold text-text">
                        #{item.formatted_number || item.request_number}
                      </TableCell>
                      <TableCell className="font-medium text-text max-w-xs truncate">
                        {item.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral" size="sm">
                          {item.kind}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.priority === 'urgent'
                              ? 'danger'
                              : item.priority === 'high'
                              ? 'warning'
                              : 'secondary'
                          }
                          size="sm"
                        >
                          {item.priority}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-text-muted">
                        {formatDate(item.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {item.org_id && (
                            <Link
                              to={`/admin/clients/${item.org_id}?tab=requests`}
                              className="inline-flex items-center text-xs text-text-muted hover:text-primary transition-colors cursor-pointer mr-2"
                              title="Buka konteks klien"
                            >
                              <ExternalLink className="w-3.5 h-3.5 mr-1" />
                              Klien
                            </Link>
                          )}
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleOpenTransition(item, 'backlog')}
                            className="cursor-pointer"
                          >
                            Proses
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabPanel>

        {/* Tab 2: In-Review Requests */}
        <TabPanel value="in_review" className="pt-4">
          {inReviewQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {inReviewQuery.isError && (
            <ErrorState
              title="Gagal Memuat Antrean Review"
              message="Terjadi kendala saat mengambil data request in_review."
              onRetry={() => inReviewQuery.refetch()}
            />
          )}

          {!inReviewQuery.isLoading && !inReviewQuery.isError && inReviewCount === 0 && (
            <EmptyState
              icon={<CheckCircle2 className="w-10 h-10 text-success" />}
              title="Antrean Review Kosong"
              description="Tidak ada request yang sedang menunggu review atau penyelesaian saat ini."
              className="py-12"
            />
          )}

          {!inReviewQuery.isLoading && !inReviewQuery.isError && inReviewCount > 0 && (
            <div className="border border-border rounded-lg overflow-hidden bg-surface">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Request</TableHead>
                    <TableHead>Judul</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Prioritas</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inReviewQuery.data?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-semibold text-text">
                        #{item.formatted_number || item.request_number}
                      </TableCell>
                      <TableCell className="font-medium text-text max-w-xs truncate">
                        {item.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral" size="sm">
                          {item.kind}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.priority === 'urgent'
                              ? 'danger'
                              : item.priority === 'high'
                              ? 'warning'
                              : 'secondary'
                          }
                          size="sm"
                        >
                          {item.priority}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-text-muted">
                        {formatDate(item.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {item.org_id && (
                            <Link
                              to={`/admin/clients/${item.org_id}?tab=requests`}
                              className="inline-flex items-center text-xs text-text-muted hover:text-primary transition-colors cursor-pointer mr-2"
                              title="Buka konteks klien"
                            >
                              <ExternalLink className="w-3.5 h-3.5 mr-1" />
                              Klien
                            </Link>
                          )}
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleOpenTransition(item, 'done')}
                            className="cursor-pointer"
                          >
                            Selesaikan
                            <CheckCircle2 className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabPanel>

        {/* Tab 3: Pending Payments */}
        <TabPanel value="payments" className="pt-4">
          {isPaymentsLoading && (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {isPaymentsError && (
            <ErrorState
              title="Gagal Memuat Antrean Pembayaran"
              message="Terjadi kendala saat mengambil data bukti pembayaran."
              onRetry={() => refetchPayments()}
            />
          )}

          {!isPaymentsLoading && !isPaymentsError && paymentsCount === 0 && (
            <EmptyState
              icon={<CheckCircle2 className="w-10 h-10 text-success" />}
              title="Tidak Ada Pembayaran Menunggu Tinjauan"
              description="Semua konfirmasi transfer bank telah diverifikasi atau belum ada kiriman baru."
              className="py-12"
            />
          )}

          {!isPaymentsLoading && !isPaymentsError && paymentsCount > 0 && (
            <div className="border border-border rounded-lg overflow-hidden bg-surface">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID Pembayaran</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Jumlah</TableHead>
                    <TableHead>Pengirim / Rekening</TableHead>
                    <TableHead>Tanggal Transfer</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs text-text-muted">
                        {p.id.slice(0, 8)}...
                      </TableCell>
                      <TableCell className="font-semibold text-text">
                        {p.invoice?.number || p.invoice_id?.slice(0, 8) || '-'}
                      </TableCell>
                      <TableCell className="font-medium text-text">
                        {formatRupiah(p.amount)}
                      </TableCell>
                      <TableCell className="text-xs text-text-muted">
                        <span className="font-semibold text-text block">
                          Transfer Bank
                        </span>
                        ID: {p.id.slice(0, 8)}
                      </TableCell>
                      <TableCell className="text-xs text-text-muted">
                        {formatDate(p.paid_date || p.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => setSelectedPayment(p)}
                          className="cursor-pointer"
                        >
                          Tinjau Bukti
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabPanel>
      </Tabs>

      {/* Transition Request Dialog */}
      {transitionTarget && (
        <Dialog
          isOpen={true}
          onClose={() => setTransitionTarget(null)}
          size="md"
        >
          <DialogHeader>
            <DialogTitle>
              Tindak Lanjuti Request #{transitionTarget.formatted_number || transitionTarget.request_number}
            </DialogTitle>
            <DialogDescription>
              {transitionTarget.title} (Status saat ini: {transitionTarget.status})
            </DialogDescription>
          </DialogHeader>

          <DialogContent className="space-y-4">
            {transitionError && (
              <div className="p-3 bg-danger/10 text-danger text-xs rounded-md flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{transitionError}</span>
              </div>
            )}

            <FormField isRequired>
              <FieldLabel>Pilih Status Baru</FieldLabel>
              <Select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                options={[
                  { value: 'backlog', label: 'Terima ke Backlog' },
                  { value: 'in_progress', label: 'Sedang Dikerjakan (In Progress)' },
                  { value: 'in_review', label: 'Siap Direview (In Review)' },
                  { value: 'done', label: 'Selesai (Done)' },
                  { value: 'rejected', label: 'Tolak Request (Rejected)' },
                ]}
              />
            </FormField>

            <FormField>
              <FieldLabel>Catatan / Alasan (Opsional)</FieldLabel>
              <Textarea
                placeholder="Tuliskan catatan internal atau alasan keputusan status..."
                value={transitionReason}
                onChange={(e) => setTransitionReason(e.target.value)}
                rows={3}
              />
            </FormField>
          </DialogContent>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTransitionTarget(null)}
              disabled={transitionMutation.isPending}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmTransition}
              isLoading={transitionMutation.isPending}
              className="cursor-pointer"
            >
              Perbarui Status
            </Button>
          </DialogFooter>
        </Dialog>
      )}

      {/* Payment Review Modal */}
      {selectedPayment && (
        <StaffPaymentReviewModal
          isOpen={true}
          onClose={() => setSelectedPayment(null)}
          payment={selectedPayment}
          onConfirm={async (id) => {
            await confirmPayment(id);
            setSelectedPayment(null);
            refetchPayments();
          }}
          onReject={async (id, reviewNote) => {
            await rejectPayment({ paymentId: id, data: { review_note: reviewNote } });
            setSelectedPayment(null);
            refetchPayments();
          }}
          onDownloadProof={(id) => {
            window.open(billingService.getPaymentProofUrl(id), '_blank');
          }}
          isConfirming={isConfirming}
          isRejecting={isRejecting}
        />
      )}
    </div>
  );
};

export default ActionQueuePage;
