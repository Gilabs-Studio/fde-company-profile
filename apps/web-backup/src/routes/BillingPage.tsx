import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSession } from '@/app/session';
import { PageHeader } from '@/shared/ui/page-header';
import { Tabs, TabList, TabTrigger, TabPanel } from '@/shared/ui/tabs';
import { Button } from '@/shared/ui/button';
import {
  useSubscription,
  useInvoices,
  useInvoiceDetail,
  useUploadPayment,
  useStaffBilling,
  useStaffPayments,
  SubscriptionCard,
  InvoiceList,
  InvoiceDetailView,
  PaymentUploadModal,
  StaffAssignPlanModal,
  StaffCreateInvoiceModal,
  StaffPaymentReviewModal,
  billingService,
  type Invoice,
  type Payment,
  type InvoiceStatus,
} from '@/features/billing';

export const BillingPage: React.FC = () => {
  const { user, organization } = useSession();
  const isStaff = Boolean(user?.staff_role);
  const orgId = organization?.id || '';
  const orgName = organization?.name || '';

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedInvoiceId = searchParams.get('invoiceId');

  // Client Hooks
  const {
    subscription,
    isLoading: isSubLoading,
    refetch: refetchSub,
  } = useSubscription();

  const {
    invoices,
    isLoading: isInvoicesLoading,
    params: invoiceParams,
    setParams: setInvoiceParams,
    refetch: refetchInvoices,
  } = useInvoices();

  // Invoice Detail Hook
  const {
    invoice: detailInvoice,
    isLoading: isDetailLoading,
    refetch: refetchDetail,
  } = useInvoiceDetail(selectedInvoiceId);

  // Upload Payment Modal State
  const [payingInvoice, setPayingInvoice] = React.useState<Invoice | null>(null);
  const {
    uploadProof,
    isUploading,
    uploadProgress,
    error: uploadError,
    reset: resetUpload,
  } = useUploadPayment(payingInvoice?.id || '');

  // Staff Hooks
  const {
    plans,
    isPlansLoading: _isPlansLoading,
    assignPlan,
    isAssigningPlan,
    createInvoice,
    isCreatingInvoice,
    sendInvoice,
    voidInvoice,
    refetchOrgInvoices,
  } = useStaffBilling(orgId);

  const {
    payments,
    isLoading: isPaymentsLoading,
    confirmPayment,
    isConfirming,
    rejectPayment,
    isRejecting,
    refetch: refetchPayments,
  } = useStaffPayments();

  // Staff Modals State
  const [isAssignPlanOpen, setIsAssignPlanOpen] = React.useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = React.useState(false);
  const [reviewingPayment, setReviewingPayment] = React.useState<Payment | null>(null);

  // Download Proof Handler
  const handleDownloadProof = (paymentId: string) => {
    const url = billingService.getPaymentProofUrl(paymentId);
    window.open(url, '_blank');
  };

  // Navigasi Invoice Detail
  const handleViewInvoice = (inv: Invoice) => {
    setSearchParams({ invoiceId: inv.id });
  };

  const handleBackToList = () => {
    searchParams.delete('invoiceId');
    setSearchParams(searchParams);
  };

  // Staff Action Handlers
  const handleSendInvoice = async (inv: Invoice) => {
    try {
      await sendInvoice(inv.id);
      refetchInvoices();
      refetchOrgInvoices();
      if (selectedInvoiceId === inv.id) refetchDetail();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mengirim tagihan.');
    }
  };

  const handleVoidInvoice = async (inv: Invoice) => {
    if (!confirm(`Apakah Anda yakin ingin membatalkan tagihan ${inv.number}?`)) return;
    try {
      await voidInvoice(inv.id);
      refetchInvoices();
      refetchOrgInvoices();
      if (selectedInvoiceId === inv.id) refetchDetail();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membatalkan tagihan.');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Print CSS Stylesheet */}
      <style>{`
        @media print {
          nav, header, aside, .print\\:hidden {
            display: none !important;
          }
          main, body, #root {
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .invoice-printable {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Header Halaman (Disembunyikan saat cetak) */}
      <div className="print:hidden">
        <PageHeader
          title="Langganan & Tagihan"
          description="Kelola paket langganan pengerjaan, pantau riwayat tagihan resmi, dan lakukan konfirmasi transfer bank."
        />
      </div>

      {/* Tampilan Detail Tagihan Penuh */}
      {selectedInvoiceId ? (
        <InvoiceDetailView
          invoice={detailInvoice}
          isLoading={isDetailLoading}
          onBack={handleBackToList}
          onPay={() => detailInvoice && setPayingInvoice(detailInvoice)}
          onDownloadProof={handleDownloadProof}
          isStaff={isStaff}
        />
      ) : (
        /* Tampilan Utama Berbasis Tab (Jika Staff) atau Langsung (Jika Klien) */
        <div className="space-y-6 print:hidden">
          {isStaff ? (
            <Tabs defaultValue="client-view" className="w-full space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
                <TabList className="bg-surface-raised p-1 rounded-lg">
                  <TabTrigger value="client-view" className="cursor-pointer text-xs font-semibold px-3 py-1.5">
                    Tampilan Klien
                  </TabTrigger>
                  <TabTrigger value="payments-queue" className="cursor-pointer text-xs font-semibold px-3 py-1.5">
                    Antrean Pembayaran {payments.filter(p => p.status === 'pending').length > 0 && `(${payments.filter(p => p.status === 'pending').length})`}
                  </TabTrigger>
                  <TabTrigger value="staff-actions" className="cursor-pointer text-xs font-semibold px-3 py-1.5">
                    Kelola Tagihan & Paket
                  </TabTrigger>
                </TabList>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsAssignPlanOpen(true)}
                    className="cursor-pointer text-xs"
                  >
                    Tetapkan Paket
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsCreateInvoiceOpen(true)}
                    className="cursor-pointer text-xs"
                  >
                    + Buat Tagihan
                  </Button>
                </div>
              </div>

              {/* Tab 1: Tampilan Klien */}
              <TabPanel value="client-view" className="space-y-6">
                <SubscriptionCard
                  subscription={subscription}
                  isLoading={isSubLoading}
                  onRefresh={() => refetchSub()}
                />

                <div className="space-y-3">
                  <h2 className="text-base font-bold text-text">Riwayat Tagihan</h2>
                  <InvoiceList
                    invoices={invoices}
                    isLoading={isInvoicesLoading}
                    selectedStatus={invoiceParams.status}
                    onStatusChange={(status: InvoiceStatus | 'all') =>
                      setInvoiceParams((prev) => ({ ...prev, status, page: 1 }))
                    }
                    onViewInvoice={handleViewInvoice}
                    onPayInvoice={(inv) => setPayingInvoice(inv)}
                    onSendInvoice={handleSendInvoice}
                    onVoidInvoice={handleVoidInvoice}
                    isStaff={isStaff}
                  />
                </div>
              </TabPanel>

              {/* Tab 2: Antrean Pembayaran Staf */}
              <TabPanel value="payments-queue" className="space-y-4">
                <div className="rounded-lg border border-border bg-surface p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-base font-bold text-text">Antrean Peninjauan Bukti Transfer</h2>
                      <p className="text-xs text-text-muted mt-0.5">
                        Verifikasi bukti transfer dari klien. Konfirmasi pembayaran akan otomatis memperpanjang masa aktif langganan klien 1 bulan kalender secara idempoten.
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => refetchPayments()}
                      className="cursor-pointer text-xs"
                    >
                      Segarkan
                    </Button>
                  </div>

                  {isPaymentsLoading ? (
                    <div className="space-y-2 py-4">
                      <div className="h-12 bg-surface-raised animate-pulse rounded-lg" />
                      <div className="h-12 bg-surface-raised animate-pulse rounded-lg" />
                    </div>
                  ) : payments.length === 0 ? (
                    <div className="text-center py-8 text-xs text-text-muted">
                      Tidak ada bukti transfer yang perlu ditinjau saat ini.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {payments.map((pmt) => (
                        <div
                          key={pmt.id}
                          className="rounded-lg border border-border bg-surface-raised p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-text">
                                Tagihan: {pmt.invoice?.number || pmt.invoice_id}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                pmt.status === 'confirmed'
                                  ? 'bg-success-subtle text-success'
                                  : pmt.status === 'rejected'
                                  ? 'bg-danger-subtle text-danger'
                                  : 'bg-warning-subtle text-warning-foreground'
                              }`}>
                                {pmt.status === 'confirmed' ? 'Lunas' : pmt.status === 'rejected' ? 'Ditolak' : 'Perlu Ditinjau'}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-primary">
                              {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(pmt.amount)}
                            </p>
                            <p className="text-text-subtle">
                              Tanggal Transfer: {pmt.paid_date}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleDownloadProof(pmt.id)}
                              className="cursor-pointer text-xs"
                            >
                              Unduh Berkas
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setReviewingPayment(pmt)}
                              className="cursor-pointer text-xs"
                            >
                              Tinjau Bukti
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabPanel>

              {/* Tab 3: Kelola Tagihan & Paket */}
              <TabPanel value="staff-actions" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {plans.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-border bg-surface p-4 space-y-2 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-text text-sm">{p.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                            {p.active_slots} Slot
                          </span>
                        </div>
                        <p className="text-base font-bold text-primary mt-1">
                          {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(p.price_idr)}
                          <span className="text-xs font-normal text-text-muted"> / bln</span>
                        </p>
                        <p className="text-xs text-text-subtle mt-2">{p.description}</p>
                      </div>

                      <div className="pt-3 border-t border-border-subtle">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setIsAssignPlanOpen(true)}
                          className="cursor-pointer w-full text-xs"
                        >
                          Terapkan ke Klien
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TabPanel>
            </Tabs>
          ) : (
            /* Tampilan Klien Reguler */
            <div className="space-y-6">
              <div className="min-h-32">
                <SubscriptionCard
                  subscription={subscription}
                  isLoading={isSubLoading}
                  onRefresh={() => refetchSub()}
                />
              </div>

              <div className="space-y-3 min-h-80">
                <h2 className="text-base font-bold text-text">Riwayat Tagihan</h2>
                <InvoiceList
                  invoices={invoices}
                  isLoading={isInvoicesLoading}
                  selectedStatus={invoiceParams.status}
                  onStatusChange={(status: InvoiceStatus | 'all') =>
                    setInvoiceParams((prev) => ({ ...prev, status, page: 1 }))
                  }
                  onViewInvoice={handleViewInvoice}
                  onPayInvoice={(inv) => setPayingInvoice(inv)}
                  isStaff={false}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Upload Bukti Pembayaran */}
      <PaymentUploadModal
        isOpen={Boolean(payingInvoice)}
        onClose={() => {
          setPayingInvoice(null);
          resetUpload();
        }}
        invoice={payingInvoice}
        onUpload={async (file) => {
          await uploadProof(file);
          refetchInvoices();
          if (selectedInvoiceId) refetchDetail();
        }}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        uploadError={uploadError ? (uploadError instanceof Error ? uploadError.message : 'Gagal mengunggah berkas') : null}
      />

      {/* Modal Tetapkan Paket (Staf) */}
      {isStaff && (
        <StaffAssignPlanModal
          isOpen={isAssignPlanOpen}
          onClose={() => setIsAssignPlanOpen(false)}
          orgId={orgId}
          orgName={orgName}
          plans={plans}
          onAssign={async (planId) => {
            await assignPlan({ targetOrgId: orgId, data: { plan_id: planId } });
            refetchSub();
          }}
          isAssigning={isAssigningPlan}
        />
      )}

      {/* Modal Buat Tagihan (Staf) */}
      {isStaff && (
        <StaffCreateInvoiceModal
          isOpen={isCreateInvoiceOpen}
          onClose={() => setIsCreateInvoiceOpen(false)}
          orgId={orgId}
          orgName={orgName}
          onCreateInvoice={async (data) => {
            await createInvoice({ targetOrgId: orgId, data });
            refetchInvoices();
            refetchOrgInvoices();
          }}
          isCreating={isCreatingInvoice}
        />
      )}

      {/* Modal Peninjauan Pembayaran (Staf) */}
      {isStaff && (
        <StaffPaymentReviewModal
          isOpen={Boolean(reviewingPayment)}
          onClose={() => setReviewingPayment(null)}
          payment={reviewingPayment}
          onConfirm={async (pmtId) => {
            await confirmPayment(pmtId);
            refetchPayments();
            refetchSub();
            refetchInvoices();
          }}
          onReject={async (pmtId, note) => {
            await rejectPayment({ paymentId: pmtId, data: { review_note: note } });
            refetchPayments();
            refetchInvoices();
          }}
          onDownloadProof={handleDownloadProof}
          isConfirming={isConfirming}
          isRejecting={isRejecting}
        />
      )}
    </div>
  );
};

export default BillingPage;
