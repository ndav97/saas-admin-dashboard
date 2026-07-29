import { describe, expect, it } from 'vitest';

import type { BillingSummary, InvoiceListParams } from '@/entities/invoice/types';

import { hasActiveBillingFilters, readBillingParams, toBillingSearchParams } from './billingParams';
import {
  billingStatusPresentation,
  formatBillingDate,
  formatInvoiceAmount,
  summarizeBilling,
} from './billingPresentation';

describe('billing URL params', () => {
  it('reads valid search, status, page, and page size', () => {
    expect(
      readBillingParams(new URLSearchParams('search=inv_1050&status=pending&page=2&pageSize=5')),
    ).toEqual({ search: 'inv_1050', status: 'pending', page: 2, pageSize: 5 });
  });

  it('normalizes invalid status, non-positive pages, and page sizes to defaults', () => {
    expect(readBillingParams(new URLSearchParams('status=broken&page=0&pageSize=99'))).toEqual({
      search: '',
      status: undefined,
      page: 1,
      pageSize: 10,
    });
  });

  it('normalizes fractional pages and accepts page size 20', () => {
    expect(readBillingParams(new URLSearchParams('page=2.5&pageSize=20'))).toEqual({
      search: '',
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('omits defaults while preserving search, status, page, and page size order', () => {
    const params: InvoiceListParams = { search: 'inv_1050', status: 'pending', page: 2, pageSize: 5 };

    expect(toBillingSearchParams(params).toString()).toBe(
      'search=inv_1050&status=pending&page=2&pageSize=5',
    );
    expect(toBillingSearchParams({ search: '', page: 3, pageSize: 20 }).toString()).toBe(
      'page=3&pageSize=20',
    );
    expect(toBillingSearchParams({ search: '', page: 1, pageSize: 10 }).toString()).toBe('');
  });

  it('detects an active search or status filter without considering pagination', () => {
    expect(hasActiveBillingFilters({ search: 'olivia', page: 1, pageSize: 10 })).toBe(true);
    expect(hasActiveBillingFilters({ search: '', status: 'overdue', page: 1, pageSize: 10 })).toBe(
      true,
    );
    expect(hasActiveBillingFilters({ search: '', page: 2, pageSize: 20 })).toBe(false);
  });
});

describe('billing presentation', () => {
  it('formats USD amounts and UTC dates for the es-PE locale', () => {
    expect(formatInvoiceAmount(690, 'USD')).toMatch(/690/);
    expect(formatInvoiceAmount(2490, 'USD')).toMatch(/2[,.]490/);
    expect(formatBillingDate('2026-07-08T23:00:00-05:00')).toMatch(/09.*jul.*2026/i);
  });

  it('provides localized invoice status presentation', () => {
    expect(billingStatusPresentation).toEqual({
      paid: { label: 'Pagada', tone: 'success' },
      pending: { label: 'Pendiente', tone: 'info' },
      overdue: { label: 'Vencida', tone: 'danger' },
    });
  });

  it('calculates collected, outstanding, overdue, and collection rate', () => {
    expect(
      summarizeBilling([
        { amount: 100, status: 'paid' },
        { amount: 50, status: 'pending' },
        { amount: 25, status: 'overdue' },
      ]),
    ).toEqual<BillingSummary>({
      collected: 100,
      outstanding: 75,
      overdue: 25,
      collectionRate: 57.14,
    });
  });

  it('returns a zero collection rate when there are no invoices', () => {
    expect(summarizeBilling([])).toEqual({
      collected: 0,
      outstanding: 0,
      overdue: 0,
      collectionRate: 0,
    });
  });
});
