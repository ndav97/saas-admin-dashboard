import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { Customer } from '@/entities/customer/types';
import type { BillingSummary, InvoiceRecord } from '@/entities/invoice/types';
import type { PaginatedResponse } from '@/services/api/types';

import { getBillingSummary, getInvoice, getInvoices, payInvoice } from './billingApi';

const customer: Customer = {
  id: 'cus_004',
  name: 'Lucas Pereira',
  email: 'lucas@atlas.test',
  company: 'Atlas Consulting',
  plan: 'growth',
  status: 'active',
  createdAt: '2026-02-18T00:00:00.000Z',
};

const invoiceRecord: InvoiceRecord = {
  invoice: {
    id: 'inv_1050',
    customerId: 'cus_004',
    amount: 690,
    currency: 'USD',
    status: 'pending',
    issuedAt: '2026-07-01T00:00:00.000Z',
    dueAt: '2026-07-15T00:00:00.000Z',
  },
  customer,
};

const handlers = [
  http.get('/api/billing/summary', () =>
    HttpResponse.json<BillingSummary>({
      collected: 8160,
      outstanding: 1570,
      overdue: 690,
      collectionRate: 83.86,
    }),
  ),
  http.get('/api/invoices', ({ request }) => {
    const url = new URL(request.url);

    expect(url.search).toBe('?search=Lucas&status=pending&page=3&pageSize=5');

    return HttpResponse.json<PaginatedResponse<InvoiceRecord>>({
      data: [invoiceRecord],
      meta: { page: 3, pageSize: 5, total: 11, totalPages: 3 },
    });
  }),
  http.get('/api/invoices/:invoiceId', ({ params }) => {
    expect(params.invoiceId).toBe('inv_1050');
    return HttpResponse.json(invoiceRecord);
  }),
  http.post('/api/invoices/:invoiceId/pay', ({ params }) => {
    expect(params.invoiceId).toBe('inv_1050');

    return HttpResponse.json<InvoiceRecord>({
      ...invoiceRecord,
      invoice: { ...invoiceRecord.invoice, status: 'paid' },
    });
  }),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('billingApi', () => {
  it('gets the billing summary', async () => {
    await expect(getBillingSummary()).resolves.toEqual({
      collected: 8160,
      outstanding: 1570,
      overdue: 690,
      collectionRate: 83.86,
    });
  });

  it('serializes invoice list filters and pagination', async () => {
    await expect(
      getInvoices({ search: 'Lucas', status: 'pending', page: 3, pageSize: 5 }),
    ).resolves.toEqual({
      data: [invoiceRecord],
      meta: { page: 3, pageSize: 5, total: 11, totalPages: 3 },
    });
  });

  it('gets one invoice by id', async () => {
    await expect(getInvoice('inv_1050')).resolves.toEqual(invoiceRecord);
  });

  it('posts a payment for the selected invoice', async () => {
    await expect(payInvoice('inv_1050')).resolves.toMatchObject({
      invoice: { id: 'inv_1050', status: 'paid' },
      customer: { id: 'cus_004' },
    });
  });
});
