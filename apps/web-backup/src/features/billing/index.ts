/**
 * Billing Feature Public Entrypoint
 * GiLabs Portal - Billing Manual (Prompt P4c)
 * Sesuai Standar Arsitektur 2.3
 */

// Types
export * from './types/billing.types';

// Schemas
export * from './schemas/billing.schema';

// Services
export { billingService } from './services/billing.service';

// Hooks
export { useSubscription, BILLING_SUBSCRIPTION_KEY } from './hooks/useSubscription';
export { useInvoices, BILLING_INVOICES_KEY } from './hooks/useInvoices';
export { useInvoiceDetail, BILLING_INVOICE_DETAIL_KEY } from './hooks/useInvoiceDetail';
export { useUploadPayment } from './hooks/useUploadPayment';
export { useStaffBilling, STAFF_PLANS_KEY, STAFF_ORG_INVOICES_KEY } from './hooks/useStaffBilling';
export { useStaffPayments, STAFF_PAYMENTS_KEY } from './hooks/useStaffPayments';

// Components
export { SubscriptionCard } from './components/SubscriptionCard';
export { InvoiceList } from './components/InvoiceList';
export { InvoiceDetailView } from './components/InvoiceDetailView';
export { PaymentUploadModal } from './components/PaymentUploadModal';
export { StaffAssignPlanModal } from './components/StaffAssignPlanModal';
export { StaffCreateInvoiceModal } from './components/StaffCreateInvoiceModal';
export { StaffPaymentReviewModal } from './components/StaffPaymentReviewModal';
