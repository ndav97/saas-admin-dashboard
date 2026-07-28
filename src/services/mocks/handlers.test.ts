import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { Customer } from '@/entities/customer/types';
import type { Invoice } from '@/entities/invoice/types';
import type { ApiErrorPayload, DashboardSummary, PaginatedResponse } from '@/services/api/types';
import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

const server = setupServer(...handlers);
const apiOrigin = window.location.origin;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  server.resetHandlers();
  resetMockDatabase();
});

afterAll(() => server.close());

describe('mock API contracts', () => {
  it('returns a computed dashboard summary', async () => {
    const response = await fetch(`${apiOrigin}/api/dashboard`);
    const summary = (await response.json()) as DashboardSummary;

    expect(response.status).toBe(200);
    expect(summary.metrics).toEqual({
      mrr: 9920,
      activeCustomers: 8,
      churnRate: 16.7,
      pendingRevenue: 1570,
    });
    expect(summary.revenue).toHaveLength(12);
    expect(summary.revenue.at(-1)?.month).toBe('Jul');
  });

  it('filters and paginates customers', async () => {
    const response = await fetch(
      `${apiOrigin}/api/customers?search=lumina&status=active&page=1&pageSize=5`,
    );
    const result = (await response.json()) as PaginatedResponse<Customer>;

    expect(result.meta).toMatchObject({ page: 1, pageSize: 5, total: 1 });
    expect(result.data[0]?.company).toBe('Lumina Labs');
  });

  it('validates and creates a customer', async () => {
    const invalidResponse = await fetch(`${apiOrigin}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A' }),
    });
    expect(invalidResponse.status).toBe(422);

    const response = await fetch(`${apiOrigin}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Morgan',
        email: 'alex@example.com',
        company: 'Example Co',
        plan: 'growth',
      }),
    });
    const customer = (await response.json()) as Customer;

    expect(response.status).toBe(201);
    expect(customer).toMatchObject({ name: 'Alex Morgan', status: 'trial' });
  });

  it('returns PATCH validation details for an invalid email', async () => {
    const response = await fetch(`${apiOrigin}/api/customers/cus_001`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid' }),
    });
    const result = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(422);
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.details?.email).toBeDefined();
  });

  it('marks an invoice as paid', async () => {
    const response = await fetch(`${apiOrigin}/api/invoices/inv_1052/pay`, {
      method: 'POST',
    });
    const invoice = (await response.json()) as Invoice;

    expect(response.status).toBe(200);
    expect(invoice.status).toBe('paid');
  });
});
