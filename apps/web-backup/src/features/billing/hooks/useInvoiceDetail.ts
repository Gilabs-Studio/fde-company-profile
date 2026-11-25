import { useQuery } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type { Invoice } from '../types/billing.types';

export const BILLING_INVOICE_DETAIL_KEY = ['billing', 'invoice-detail'] as const;

export function useInvoiceDetail(invoiceId: string | null) {
  const query = useQuery({
    queryKey: [...BILLING_INVOICE_DETAIL_KEY, invoiceId],
    queryFn: async () => {
      if (!invoiceId) return null;
      const res = await billingService.getInvoice(invoiceId);
      return res.data;
    },
    enabled: !!invoiceId,
    staleTime: 1000 * 60 * 2,
  });

  return {
    invoice: query.data as Invoice | null | undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
