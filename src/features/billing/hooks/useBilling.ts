import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { InvoiceListParams, InvoiceRecord } from '@/entities/invoice/types';
import {
  getBillingSummary,
  getInvoice,
  getInvoices,
  payInvoice,
} from '@/features/billing/api/billingApi';
import { ApiError } from '@/services/api/httpClient';

export const billingKeys = {
  all: ['billing'] as const,
  summary: () => ['billing', 'summary'] as const,
  invoices: () => ['billing', 'invoices'] as const,
  invoiceList: (params: InvoiceListParams) => ['billing', 'invoices', params] as const,
  invoiceDetails: () => ['billing', 'invoice'] as const,
  invoice: (invoiceId: string) => ['billing', 'invoice', invoiceId] as const,
};

export function useBillingSummary() {
  return useQuery({
    queryKey: billingKeys.summary(),
    queryFn: getBillingSummary,
  });
}

export function useInvoices(params: InvoiceListParams) {
  return useQuery({
    queryKey: billingKeys.invoiceList(params),
    queryFn: () => getInvoices(params),
    placeholderData: keepPreviousData,
  });
}

export function useInvoice(invoiceId?: string) {
  return useQuery({
    queryKey: billingKeys.invoice(invoiceId ?? ''),
    queryFn: () => getInvoice(invoiceId as string),
    enabled: Boolean(invoiceId),
  });
}

function useInvoicePaymentInvalidation() {
  const queryClient = useQueryClient();

  return (invoiceId: string, invoice: InvoiceRecord) => {
    queryClient.setQueryData(billingKeys.invoice(invoiceId), invoice);
    void queryClient.invalidateQueries({ queryKey: billingKeys.summary() });
    void queryClient.invalidateQueries({ queryKey: billingKeys.invoices() });
    void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
  };
}

export function usePayInvoice() {
  const updateInvoiceCache = useInvoicePaymentInvalidation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invoiceId: string) => payInvoice(invoiceId),
    onSuccess: (invoice, invoiceId) => updateInvoiceCache(invoiceId, invoice),
    onError: (error, invoiceId) => {
      if (!(error instanceof ApiError) || error.status !== 409) return;

      void queryClient.invalidateQueries({ queryKey: billingKeys.invoice(invoiceId) });
      void queryClient.invalidateQueries({ queryKey: billingKeys.summary() });
      void queryClient.invalidateQueries({ queryKey: billingKeys.invoices() });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
    },
  });
}
