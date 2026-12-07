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

export type SubscriptionStatus = 'pending' | 'active' | 'past_due' | 'paused' | 'cancelled';

export interface Subscription {
  id: string;
  org_id: string;
  plan_id: string;
  scheduled_plan_id?: string | null;
  cancel_at_period_end?: boolean;
  grace_period_end?: string | null;
  status: SubscriptionStatus;
  current_period_start: string;
  current_period_end: string;
  created_at: string;
  updated_at: string;
  plan?: Plan;
  scheduled_plan?: Plan | null;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'void' | 'expired';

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
  invoice_kind?: 'subscription' | 'maintenance' | 'upgrade';
  target_plan_id?: string | null;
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

export interface ProrationBreakdown {
  old_plan_price_idr: number;
  new_plan_price_idr: number;
  unused_credit_idr: number;
  remaining_cost_idr: number;
  amount_due_idr: number;
  remaining_days: number;
  total_days: number;
}

export type SubscribeAction = 'new' | 'upgrade' | 'downgrade_scheduled' | 'kept_current';

export interface SubscribeCheckoutResult {
  action: SubscribeAction;
  subscription: Subscription;
  invoice?: Invoice | null;
  proration?: ProrationBreakdown;
  payment_url?: string;
  message?: string;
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
  org_name?: string;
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

export interface StaffClientOverviewParams {
  status?: 'all' | 'active' | 'inactive';
  q?: string;
  page?: number;
  per_page?: number;
}

export interface StaffClientOverview {
  org_id: string;
  org_name: string;
  org_slug: string;
  subscription_status: SubscriptionStatus | 'expired' | 'none';
  plan_code?: string;
  plan_name?: string;
  active_slot_limit?: number;
  price_idr: number;
  current_period_start?: string | null;
  current_period_end?: string | null;
  days_remaining: number;
  total_days: number;
  progress_segments: number;
  pending_payment_id?: string;
  pending_invoice_number?: string;
  pending_amount_idr?: number;
  has_payment_proof: boolean;
  created_at: string;
}

export interface BillingAnalyticsSummary {
  active_clients: number;
  active_mrr_idr: number;
  purchases_30d: number;
  revenue_30d_idr: number;
  expiring_soon_count: number;
}

export interface BillingMonthlyTrendPoint {
  month_key: string;
  label: string;
  purchase_count: number;
  revenue_idr: number;
}

export interface BillingRecentBuyer {
  org_id: string;
  org_name: string;
  plan_name?: string;
  amount_idr: number;
  purchased_at: string;
  status: string;
  invoice_number?: string;
}

export interface StaffBillingAnalytics {
  summary: BillingAnalyticsSummary;
  monthly_trend: BillingMonthlyTrendPoint[];
  recent_buyers: BillingRecentBuyer[];
}
