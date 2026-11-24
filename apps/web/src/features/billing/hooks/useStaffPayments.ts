import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type { Payment, PaymentFilterParams, RejectPaymentRequest } from '../types/billing.types';

export const STAFF_PAYMENTS_KEY = ['staff', 'billing', 'payments'] as const;

export function useStaffPayments(initialParams?: PaymentFilterParams) {
  const queryClient = useQueryClient();
  const [params, setParams] = useState<PaymentFilterParams>({
    status: initialParams?.status || 'pending',
    page: initialParams?.page || 1,
    per_page: initialParams?.per_page || 10,
  });

  const query = useQuery({
    queryKey: [...STAFF_PAYMENTS_KEY, params],
    queryFn: async () => {
      return billingService.getStaffPayments(params);
    },
    staleTime: 1000 * 30, // 30 detik
  });

  // Mutasi: Konfirmasi pembayaran
  const confirmMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      const res = await billingService.confirmPayment(paymentId);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_PAYMENTS_KEY });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });

  // Mutasi: Tolak pembayaran
  const rejectMutation = useMutation({
    mutationFn: async ({
      paymentId,
      data,
    }: {
      paymentId: string;
      data: RejectPaymentRequest;
    }) => {
      const res = await billingService.rejectPayment(paymentId, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_PAYMENTS_KEY });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });

  return {
    payments: (query.data?.data || []) as Payment[],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    params,
    setParams,
    confirmPayment: confirmMutation.mutateAsync,
    isConfirming: confirmMutation.isPending,
    rejectPayment: rejectMutation.mutateAsync,
    isRejecting: rejectMutation.isPending,
    refetch: query.refetch,
  };
}
