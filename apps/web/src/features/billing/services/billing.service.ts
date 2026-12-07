/**
 * Billing Service
 * GiLabs Portal - Billing Manual (Prompt P4c)
 * Sesuai Standar Arsitektur 2.3 & 2.7
 */

import { apiClient, type ApiMeta } from '@/shared/lib/apiClient';
import type {
  Plan,
  PlanCode,
  Subscription,
  Invoice,
  Payment,
  XenditPaymentLinkResponse,
  SubscribeCheckoutResult,
  AssignPlanRequest,
  CreateInvoiceRequest,
  RejectPaymentRequest,
  InvoiceFilterParams,
  PaymentFilterParams,
  StaffBillingAnalytics,
  StaffClientOverview,
  StaffClientOverviewParams,
} from '../types/billing.types';

export const billingService = {
  // ==================== KLIEN ENDPOINTS ====================

  async getPublicPlans(): Promise<{ data: Plan[] }> {
    return apiClient<Plan[]>('/api/v1/billing/plans');
  },

  async subscribe(planCode: PlanCode): Promise<{ data: SubscribeCheckoutResult }> {
    return apiClient<SubscribeCheckoutResult>('/api/v1/billing/subscribe', {
      method: 'POST',
      body: JSON.stringify({ plan_code: planCode }),
    });
  },

  async cancelSubscription(): Promise<{ data: Subscription }> {
    return apiClient<Subscription>('/api/v1/billing/subscription/cancel', {
      method: 'POST',
    });
  },

  async clearScheduledChange(): Promise<{ data: Subscription }> {
    return apiClient<Subscription>('/api/v1/billing/subscription/scheduled-change', {
      method: 'DELETE',
    });
  },

  /**
   * Mengambil data langganan aktif organisasi saat ini
   */
  async getSubscription(): Promise<{ data: Subscription | null }> {
    return apiClient<Subscription | null>('/api/v1/billing/subscription');
  },

  /**
   * Mengambil daftar tagihan milik organisasi klien (status: sent, paid, void)
   */
  async getInvoices(
    params?: InvoiceFilterParams
  ): Promise<{ data: Invoice[]; meta?: ApiMeta }> {
    return apiClient<Invoice[]>('/api/v1/billing/invoices', {
      params: {
        status: params?.status === 'all' ? undefined : params?.status,
        page: params?.page,
        per_page: params?.per_page,
      },
    });
  },

  /**
   * Mengambil rincian tagihan beserta baris item dan riwayat pembayaran
   */
  async getInvoice(id: string): Promise<{ data: Invoice }> {
    return apiClient<Invoice>(`/api/v1/billing/invoices/${id}`);
  },

  /**
   * Mengunggah berkas bukti pembayaran untuk tagihan yang berstatus 'sent'
   */
  async uploadPaymentProof(
    invoiceId: string,
    file: File,
    amount?: number
  ): Promise<{ data: Payment }> {
    const formData = new FormData();
    formData.append('file', file);
    if (amount && amount > 0) {
      formData.append('amount', String(amount));
    }

    return apiClient<Payment>(`/api/v1/billing/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: formData,
    });
  },

  /**
   * Membuat atau mengambil tautan pembayaran Xendit untuk tagihan berstatus 'sent'
   */
  async createXenditPayment(
    invoiceId: string
  ): Promise<{ data: XenditPaymentLinkResponse }> {
    return apiClient<XenditPaymentLinkResponse>(
      `/api/v1/billing/invoices/${invoiceId}/xendit`,
      { method: 'POST' }
    );
  },

  /**
   * Mendapatkan URL unduhan bukti transfer pembayaran
   */
  getPaymentProofUrl(paymentId: string): string {
    return `/api/v1/billing/payments/${paymentId}/proof`;
  },

  // ==================== STAF ENDPOINTS ====================

  /**
   * Mengambil seluruh katalog paket langganan (staf)
   */
  async getStaffPlans(): Promise<{ data: Plan[] }> {
    return apiClient<Plan[]>('/api/v1/staff/billing/plans');
  },

  /**
   * Memperbarui informasi paket langganan (staf)
   */
  async updateStaffPlan(
    id: string,
    data: Partial<Pick<Plan, 'name' | 'price_idr' | 'active_slots' | 'description' | 'is_active'>>
  ): Promise<{ data: Plan }> {
    return apiClient<Plan>(`/api/v1/staff/billing/plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  /**
   * Menugaskan paket langganan ke organisasi tertentu (staf)
   */
  async assignOrgSubscription(
    orgId: string,
    data: AssignPlanRequest
  ): Promise<{ data: Subscription }> {
    return apiClient<Subscription>(`/api/v1/staff/orgs/${orgId}/subscription`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  /**
   * Mengambil riwayat tagihan suatu organisasi (termasuk status draft) (staf)
   */
  async getOrgInvoices(
    orgId: string,
    params?: InvoiceFilterParams
  ): Promise<{ data: Invoice[]; meta?: ApiMeta }> {
    return apiClient<Invoice[]>(`/api/v1/staff/orgs/${orgId}/invoices`, {
      params: {
        status: params?.status === 'all' ? undefined : params?.status,
        page: params?.page,
        per_page: params?.per_page,
      },
    });
  },

  /**
   * Membuat tagihan baru untuk organisasi klien (staf)
   */
  async createOrgInvoice(
    orgId: string,
    data: CreateInvoiceRequest
  ): Promise<{ data: Invoice }> {
    return apiClient<Invoice>(`/api/v1/staff/orgs/${orgId}/invoices`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Mengirim tagihan berstatus draft ke klien (staf)
   */
  async sendInvoice(invoiceId: string): Promise<{ data: Invoice }> {
    return apiClient<Invoice>(`/api/v1/staff/invoices/${invoiceId}/send`, {
      method: 'POST',
    });
  },

  /**
   * Membatalkan/void tagihan berstatus draft atau sent tanpa pembayaran (staf)
   */
  async voidInvoice(invoiceId: string): Promise<{ data: Invoice }> {
    return apiClient<Invoice>(`/api/v1/staff/invoices/${invoiceId}/void`, {
      method: 'POST',
    });
  },

  /**
   * Mengambil antrean peninjauan pembayaran (staf)
   */
  async getStaffPayments(
    params?: PaymentFilterParams
  ): Promise<{ data: Payment[]; meta?: ApiMeta }> {
    return apiClient<Payment[]>('/api/v1/staff/payments', {
      params: {
        status: params?.status === 'all' ? undefined : params?.status,
        page: params?.page,
        per_page: params?.per_page,
      },
    });
  },

  /**
   * Mengonfirmasi bukti pembayaran secara idempoten (staf)
   */
  async confirmPayment(paymentId: string): Promise<{ data: Payment }> {
    return apiClient<Payment>(`/api/v1/staff/payments/${paymentId}/confirm`, {
      method: 'POST',
    });
  },

  /**
   * Menolak bukti pembayaran dengan alasan wajib (staf)
   */
  async rejectPayment(
    paymentId: string,
    data: RejectPaymentRequest
  ): Promise<{ data: Payment }> {
    return apiClient<Payment>(`/api/v1/staff/payments/${paymentId}/reject`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /**
   * Ringkasan klien untuk dashboard staf (urut prioritas bayar dan sisa waktu + pagination server-side)
   */
  async getStaffClientOverviews(
    params?: StaffClientOverviewParams
  ): Promise<{ data: StaffClientOverview[]; meta?: ApiMeta }> {
    return apiClient<StaffClientOverview[]>('/api/v1/staff/billing/clients', {
      params: {
        status: params?.status && params.status !== 'all' ? params.status : undefined,
        q: params?.q ? params.q.trim() : undefined,
        page: params?.page,
        per_page: params?.per_page,
      },
    });
  },

  /**
   * Mengambil analitik pembelian, tren 6 bulan, dan daftar pembeli terbaru (khusus admin)
   */
  async getStaffBillingAnalytics(): Promise<{ data: StaffBillingAnalytics }> {
    return apiClient<StaffBillingAnalytics>('/api/v1/staff/billing/analytics');
  },

  /**
   * Menyetujui langganan atau pembayaran tertunda sebuah organisasi (staf)
   */
  async approveOrgSubscription(orgId: string): Promise<{ data: Subscription }> {
    return apiClient<Subscription>(`/api/v1/staff/orgs/${orgId}/subscription/approve`, {
      method: 'POST',
    });
  },

  /**
   * Menolak langganan atau pembayaran tertunda dengan catatan wajib (staf)
   */
  async rejectOrgSubscription(
    orgId: string,
    data: RejectPaymentRequest
  ): Promise<{ data: unknown }> {
    return apiClient<unknown>(`/api/v1/staff/orgs/${orgId}/subscription/reject`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
