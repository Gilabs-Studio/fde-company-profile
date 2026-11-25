/**
 * Billing Module Types
 * GiLabs Portal - Billing Manual (Prompt P4c)
 * Sesuai Standar Arsitektur 2.3 & Aturan Global GiLabs Portal
 */

export type PlanCode = 'starter' | 'growth' | 'scale';

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  price_idr: number;
  active_slots: number;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SubscriptionStatus = 'pending' | 'active' | 'paused' | 'cancelled';

export interface Subscription {
  id: string;
  org_id: string;
  plan_id: string;
  status: SubscriptionStatus;
  current_period_start: string;
  current_period_end: string;
  created_at: string;
  updated_at: string;
  plan?: Plan;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'void';

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  qty: number;
  unit_price: number;
  amount: number;
  created_at: string;
}

export interface Invoice {
  id: string;
  org_id: string;
  number: string;
  period_start: string;
  period_end: string;
  total: number;
  status: InvoiceStatus;
  due_date: string;
  issued_at?: string | null;
  paid_at?: string | null;
  xendit_invoice_id?: string | null;
  xendit_invoice_url?: string | null;
  items?: InvoiceItem[];
  payments?: Payment[];
  created_at: string;
  updated_at: string;
}

export interface XenditPaymentLinkResponse {
  xendit_invoice_id: string;
  payment_url: string;
}

export interface SubscribeCheckoutResult {
  subscription: Subscription;
  invoice: Invoice;
  payment_url?: string;
  xendit_configured: boolean;
}

export type PaymentStatus = 'pending' | 'confirmed' | 'rejected';

export interface Payment {
  id: string;
  invoice_id: string;
  org_id: string;
  amount: number;
  paid_date: string;
  proof_key: string;
  status: PaymentStatus;
  review_note?: string | null;
  reviewed_by?: string | null;
  created_at: string;
  updated_at: string;
  invoice?: Invoice;
}

// Request & Filter DTOs
export interface AssignPlanRequest {
  plan_id: string;
}

export interface CreateInvoiceItemRequest {
  description: string;
  qty: number;
  unit_price: number;
}

export interface CreateInvoiceRequest {
  period_start: string;
  period_end: string;
  due_date: string;
  items: CreateInvoiceItemRequest[];
}

export interface RejectPaymentRequest {
  review_note: string;
}

export interface InvoiceFilterParams {
  status?: InvoiceStatus | 'all';
  page?: number;
  per_page?: number;
}

export interface PaymentFilterParams {
  status?: PaymentStatus | 'all';
  page?: number;
  per_page?: number;
}
