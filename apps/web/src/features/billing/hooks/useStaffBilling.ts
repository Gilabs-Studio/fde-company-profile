import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { billingService } from '../services/billing.service';
import type {
  Plan,
  AssignPlanRequest,
  CreateInvoiceRequest,
} from '../types/billing.types';

export const STAFF_PLANS_KEY = ['staff', 'billing', 'plans'] as const;
export const STAFF_ORG_INVOICES_KEY = ['staff', 'billing', 'org-invoices'] as const;

export function useStaffBilling(orgId?: string) {
  const queryClient = useQueryClient();

  // Katalog paket
  const plansQuery = useQuery({
    queryKey: STAFF_PLANS_KEY,
    queryFn: async () => {
      const res = await billingService.getStaffPlans();
      return res.data;
    },
    staleTime: 1000 * 60 * 10,
  });

  // Tagihan organisasi spesifik (jika orgId diberikan)
  const orgInvoicesQuery = useQuery({
    queryKey: [...STAFF_ORG_INVOICES_KEY, orgId],
    queryFn: async () => {
      if (!orgId) return { data: [] };
      return billingService.getOrgInvoices(orgId);
    },
    enabled: !!orgId,
    staleTime: 1000 * 60 * 2,
  });

  // Mutasi: Tetapkan paket ke organisasi
  const assignPlanMutation = useMutation({
    mutationFn: async ({ targetOrgId, data }: { targetOrgId: string; data: AssignPlanRequest }) => {
      const res = await billingService.assignOrgSubscription(targetOrgId, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      queryClient.invalidateQueries({ queryKey: ['staff', 'billing'] });
    },
  });

  // Mutasi: Buat tagihan baru
  const createInvoiceMutation = useMutation({
    mutationFn: async ({ targetOrgId, data }: { targetOrgId: string; data: CreateInvoiceRequest }) => {
      const res = await billingService.createOrgInvoice(targetOrgId, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_ORG_INVOICES_KEY });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });

  // Mutasi: Kirim tagihan (draft -> sent)
  const sendInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await billingService.sendInvoice(invoiceId);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_ORG_INVOICES_KEY });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });

  // Mutasi: Batalkan tagihan (draft/sent -> void)
  const voidInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await billingService.voidInvoice(invoiceId);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STAFF_ORG_INVOICES_KEY });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
    },
  });

  return {
    plans: (plansQuery.data || []) as Plan[],
    isPlansLoading: plansQuery.isLoading,
    orgInvoices: (orgInvoicesQuery.data?.data || []),
    isOrgInvoicesLoading: orgInvoicesQuery.isLoading,
    assignPlan: assignPlanMutation.mutateAsync,
    isAssigningPlan: assignPlanMutation.isPending,
    createInvoice: createInvoiceMutation.mutateAsync,
    isCreatingInvoice: createInvoiceMutation.isPending,
    sendInvoice: sendInvoiceMutation.mutateAsync,
    isSendingInvoice: sendInvoiceMutation.isPending,
    voidInvoice: voidInvoiceMutation.mutateAsync,
    isVoidingInvoice: voidInvoiceMutation.isPending,
    refetchPlans: plansQuery.refetch,
    refetchOrgInvoices: orgInvoicesQuery.refetch,
  };
}
