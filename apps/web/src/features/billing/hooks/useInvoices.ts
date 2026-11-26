import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type { Invoice, InvoiceFilterParams } from '../types/billing.types';

export const BILLING_INVOICES_KEY = ['billing', 'invoices'] as const;

export function useInvoices(
  initialParams?: InvoiceFilterParams,
  options?: { enabled?: boolean }
) {
  const [params, setParams] = useState<InvoiceFilterParams>({
    status: initialParams?.status || 'all',
    page: initialParams?.page || 1,
    per_page: initialParams?.per_page || 10,
  });

  const query = useQuery({
    queryKey: [...BILLING_INVOICES_KEY, params],
    queryFn: async () => {
      const res = await billingService.getInvoices(params);
      return {
        data: res.data ?? [],
        meta: res.meta,
      };
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2, // 2 menit
  });

  return {
    invoices: (query.data?.data || []) as Invoice[],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    params,
    setParams,
    refetch: query.refetch,
  };
}
