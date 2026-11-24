import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import { BILLING_INVOICES_KEY } from './useInvoices';
import { BILLING_INVOICE_DETAIL_KEY } from './useInvoiceDetail';

export function useUploadPayment(invoiceId: string) {
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const mutation = useMutation({
    mutationFn: async (file: File) => {
      setUploadProgress(20);
      const interval = setInterval(() => {
        setUploadProgress((prev) => (prev < 90 ? prev + 15 : prev));
      }, 100);

      try {
        const res = await billingService.uploadPaymentProof(invoiceId, file);
        clearInterval(interval);
        setUploadProgress(100);
        return res.data;
      } catch (err) {
        clearInterval(interval);
        setUploadProgress(0);
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BILLING_INVOICES_KEY });
      queryClient.invalidateQueries({ queryKey: [...BILLING_INVOICE_DETAIL_KEY, invoiceId] });
    },
  });

  return {
    uploadProof: mutation.mutateAsync,
    isUploading: mutation.isPending,
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error,
    uploadProgress,
    reset: () => {
      mutation.reset();
      setUploadProgress(0);
    },
  };
}
