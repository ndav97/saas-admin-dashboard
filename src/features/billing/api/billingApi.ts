import type { BillingSummary, InvoiceListParams, InvoiceRecord } from '@/entities/invoice/types';
import { toBillingSearchParams } from '@/features/billing/lib/billingParams';
import { apiEndpoints } from '@/services/api/endpoints';
import { apiRequest } from '@/services/api/httpClient';
import type { PaginatedResponse } from '@/services/api/types';

export function getBillingSummary(): Promise<BillingSummary> {
  return apiRequest<BillingSummary>(apiEndpoints.billingSummary);
}

export function getInvoices(params: InvoiceListParams): Promise<PaginatedResponse<InvoiceRecord>> {
  const query = toBillingSearchParams(params).toString();
  const path = query ? `${apiEndpoints.invoices}?${query}` : apiEndpoints.invoices;

  return apiRequest<PaginatedResponse<InvoiceRecord>>(path);
}

export function getInvoice(invoiceId: string): Promise<InvoiceRecord> {
  return apiRequest<InvoiceRecord>(apiEndpoints.invoice(invoiceId));
}

export function payInvoice(invoiceId: string): Promise<InvoiceRecord> {
  return apiRequest<InvoiceRecord>(apiEndpoints.markInvoicePaid(invoiceId), { method: 'POST' });
}
