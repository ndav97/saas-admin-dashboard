import type { Customer } from '@/entities/customer/types';

export type InvoiceStatus = 'paid' | 'pending' | 'overdue';
export type InvoicePageSize = 5 | 10 | 20;

export type Invoice = {
  id: string;
  customerId: string;
  amount: number;
  currency: 'USD';
  status: InvoiceStatus;
  issuedAt: string;
  dueAt: string;
};

export type InvoiceListParams = {
  search: string;
  status?: InvoiceStatus;
  page: number;
  pageSize: InvoicePageSize;
};

export type InvoiceRecord = { invoice: Invoice; customer: Customer };

export type BillingSummary = {
  collected: number;
  outstanding: number;
  overdue: number;
  collectionRate: number;
};
