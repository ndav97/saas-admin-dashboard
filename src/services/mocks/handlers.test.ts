import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { Customer } from '@/entities/customer/types';
import type { BillingSummary, InvoiceRecord } from '@/entities/invoice/types';
import type { ReportsSummary } from '@/entities/report/types';
import type { SubscriptionRecord, SubscriptionSummary } from '@/entities/subscription/types';
import type { UserSettings } from '@/entities/user/types';
import type { ApiErrorPayload, DashboardSummary, PaginatedResponse } from '@/services/api/types';
import {
  mockDatabase,
  reportHistoryFixtures,
  resetMockDatabase,
} from '@/services/mocks/data';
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
  it('returns the settings fixture as isolated snapshots', async () => {
    const response = await fetch(`${apiOrigin}/api/settings`);
    const settings = (await response.json()) as UserSettings;

    settings.profile.name = 'Changed locally';
    settings.preferences.emailDigest = false;

    const nextResponse = await fetch(`${apiOrigin}/api/settings`);
    const nextSettings = (await nextResponse.json()) as UserSettings;

    expect(response.status).toBe(200);
    expect(nextSettings).toMatchObject({
      profile: {
        id: 'usr_001',
        name: 'Natalia Silva',
        email: 'natalia@nimbus.app',
        jobTitle: 'Head of Operations',
        role: 'admin',
      },
      preferences: { timezone: 'America/Lima', emailDigest: true },
    });
    expect(Number.isNaN(Date.parse(nextSettings.updatedAt))).toBe(false);
  });

  it('updates profile values while preserving its immutable fields', async () => {
    const beforeResponse = await fetch(`${apiOrigin}/api/settings`);
    const before = (await beforeResponse.json()) as UserSettings;
    const response = await fetch(`${apiOrigin}/api/settings/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'usr_other',
        name: 'Nati Silva',
        email: 'nati@nimbus.app',
        jobTitle: 'COO',
        role: 'viewer',
      }),
    });
    const updated = (await response.json()) as UserSettings;

    expect(response.status).toBe(200);
    expect(updated.profile).toEqual({
      id: 'usr_001',
      name: 'Nati Silva',
      email: 'nati@nimbus.app',
      jobTitle: 'COO',
      role: 'admin',
    });
    expect(updated.updatedAt).not.toBe(before.updatedAt);
    expect(Number.isNaN(Date.parse(updated.updatedAt))).toBe(false);
  });

  it('replaces preferences and returns the complete updated settings snapshot', async () => {
    const response = await fetch(`${apiOrigin}/api/settings/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timezone: 'America/Bogota',
        dateFormat: 'mm/dd/yyyy',
        weekStart: 'sunday',
        density: 'compact',
        emailDigest: false,
        billingAlerts: false,
        productUpdates: true,
      }),
    });
    const updated = (await response.json()) as UserSettings;

    expect(response.status).toBe(200);
    expect(updated).toMatchObject({
      profile: { id: 'usr_001', role: 'admin' },
      preferences: {
        timezone: 'America/Bogota',
        dateFormat: 'mm/dd/yyyy',
        weekStart: 'sunday',
        density: 'compact',
        emailDigest: false,
        billingAlerts: false,
        productUpdates: true,
      },
    });
    expect(Number.isNaN(Date.parse(updated.updatedAt))).toBe(false);
  });

  it.each([
    {
      resource: 'profile',
      body: { name: 'N', email: 'invalid', jobTitle: '' },
      expectedError: {
        code: 'VALIDATION_ERROR',
        message: 'Revisa los datos del perfil.',
        details: {
          name: ['Ingresa tu nombre.'],
          email: ['Ingresa un email valido.'],
          jobTitle: ['Ingresa tu cargo.'],
        },
      },
    },
    {
      resource: 'preferences',
      body: { timezone: 'UTC' },
      expectedError: {
        code: 'VALIDATION_ERROR',
        message: 'Revisa las preferencias.',
        details: {
          timezone: ['Selecciona una zona horaria.'],
          dateFormat: ['Selecciona un formato de fecha.'],
          weekStart: ['Selecciona el inicio de semana.'],
          density: ['Selecciona una densidad.'],
          emailDigest: ['Invalid input: expected boolean, received undefined'],
          billingAlerts: ['Invalid input: expected boolean, received undefined'],
          productUpdates: ['Invalid input: expected boolean, received undefined'],
        },
      },
    },
  ])('returns exact validation details for an ordinary invalid $resource update', async ({
    resource,
    body,
    expectedError,
  }) => {
    const response = await fetch(`${apiOrigin}/api/settings/${resource}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const error = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(422);
    expect(error).toEqual(expectedError);
  });

  it('returns validation details for malformed profile JSON', async () => {
    const response = await fetch(`${apiOrigin}/api/settings/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: '{"name":',
    });
    const error = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(422);
    expect(error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos del perfil.',
      details: {},
    });
  });

  it('returns validation details for an empty preferences body', async () => {
    const response = await fetch(`${apiOrigin}/api/settings/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });
    const error = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(422);
    expect(error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Revisa las preferencias.',
      details: {},
    });
  });

  it('resets settings after an update', async () => {
    await fetch(`${apiOrigin}/api/settings/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Nati Silva', email: 'nati@nimbus.app', jobTitle: 'COO' }),
    });

    resetMockDatabase();

    const response = await fetch(`${apiOrigin}/api/settings`);
    const settings = (await response.json()) as UserSettings;

    expect(settings.profile).toMatchObject({
      id: 'usr_001',
      name: 'Natalia Silva',
      email: 'natalia@nimbus.app',
      jobTitle: 'Head of Operations',
      role: 'admin',
    });
    expect(response.status).toBe(200);
  });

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

  it('returns a filtered reports summary', async () => {
    const response = await fetch(`${apiOrigin}/api/reports?period=3m&plan=growth`);
    const report = (await response.json()) as ReportsSummary;

    expect(response.status).toBe(200);
    expect(report.filters).toEqual({ period: '3m', plan: 'growth' });
    expect(report.trend).toHaveLength(3);
    expect(report.planPerformance.map((row) => row.plan)).toEqual(['growth']);
  });

  it.each([
    ['6m', ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07']],
    [
      '12m',
      [
        '2025-08',
        '2025-09',
        '2025-10',
        '2025-11',
        '2025-12',
        '2026-01',
        '2026-02',
        '2026-03',
        '2026-04',
        '2026-05',
        '2026-06',
        '2026-07',
      ],
    ],
  ])('returns the exact %s report history slice', async (period, expectedMonths) => {
    const response = await fetch(`${apiOrigin}/api/reports?period=${period}`);
    const report = (await response.json()) as ReportsSummary;

    expect(response.status).toBe(200);
    expect(report.trend.map((point) => point.month)).toEqual(expectedMonths);
  });

  it('recalculates report plan performance from the current subscription state', async () => {
    const growthSubscription = mockDatabase.subscriptions.find(
      (subscription) =>
        subscription.plan === 'growth' && subscription.status === 'active',
    );
    if (!growthSubscription)
      throw new Error('Expected an active growth subscription fixture.');
    growthSubscription.status = 'paused';

    const response = await fetch(`${apiOrigin}/api/reports?plan=growth`);
    const report = (await response.json()) as ReportsSummary;

    expect(response.status).toBe(200);
    expect(report.planPerformance).toEqual([
      expect.objectContaining({ plan: 'growth', activeSubscriptions: 2, mrr: 1380 }),
    ]);
  });

  it('normalizes invalid report filters', async () => {
    const response = await fetch(`${apiOrigin}/api/reports?period=bad&plan=bad`);
    const report = (await response.json()) as ReportsSummary;

    expect(response.status).toBe(200);
    expect(report.filters).toEqual({ period: '6m' });
  });

  it('keeps report history immutable across requests', async () => {
    const julyGrowth = reportHistoryFixtures.at(-1)?.plans.growth;
    if (!julyGrowth) throw new Error('Expected a July growth history fixture.');

    expect(Reflect.set(julyGrowth, 'revenue', 0)).toBe(false);

    const response = await fetch(`${apiOrigin}/api/reports?period=3m&plan=growth`);
    const report = (await response.json()) as ReportsSummary;

    expect(response.status).toBe(200);
    expect(report.trend.at(-1)?.revenue).toBe(13800);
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
    const record = (await response.json()) as InvoiceRecord;

    expect(response.status).toBe(200);
    expect(record.invoice.status).toBe('paid');
  });

  it('returns the subscription status summary', async () => {
    const response = await fetch(`${apiOrigin}/api/subscriptions/summary`);
    const summary = (await response.json()) as SubscriptionSummary;

    expect(response.status).toBe(200);
    expect(summary).toEqual({ active: 8, trialing: 2, paused: 0, canceled: 2 });
  });

  it('filters, joins, and paginates subscriptions', async () => {
    const response = await fetch(
      `${apiOrigin}/api/subscriptions?search=northstar&status=active&plan=enterprise&page=1&pageSize=5`,
    );
    const result = (await response.json()) as PaginatedResponse<SubscriptionRecord>;

    expect(response.status).toBe(200);
    expect(result.meta).toMatchObject({ page: 1, pageSize: 5, total: 1, totalPages: 1 });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      subscription: { id: 'sub_001', plan: 'enterprise', status: 'active' },
      customer: { id: 'cus_001', company: 'Northstar' },
    });
  });

  it('ignores an invalid subscription status while retaining a valid plan filter', async () => {
    const response = await fetch(
      `${apiOrigin}/api/subscriptions?status=invalid&plan=enterprise&page=1&pageSize=5`,
    );
    const result = (await response.json()) as PaginatedResponse<SubscriptionRecord>;

    expect(response.status).toBe(200);
    expect(result.meta).toMatchObject({ page: 1, pageSize: 5, total: 3, totalPages: 1 });
    expect(result.data.map(({ subscription }) => subscription.id)).toEqual([
      'sub_001',
      'sub_005',
      'sub_010',
    ]);
  });

  it('ignores an invalid subscription plan while retaining a valid status filter', async () => {
    const response = await fetch(
      `${apiOrigin}/api/subscriptions?status=active&plan=invalid&page=1&pageSize=10`,
    );
    const result = (await response.json()) as PaginatedResponse<SubscriptionRecord>;

    expect(response.status).toBe(200);
    expect(result.meta).toMatchObject({ page: 1, pageSize: 10, total: 8, totalPages: 1 });
    expect(result.data).toHaveLength(8);
    expect(result.data.every(({ subscription }) => subscription.status === 'active')).toBe(true);
  });

  it('returns a subscription joined with its customer', async () => {
    const response = await fetch(`${apiOrigin}/api/subscriptions/sub_001`);
    const result = (await response.json()) as SubscriptionRecord;

    expect(response.status).toBe(200);
    expect(result).toMatchObject({
      subscription: { id: 'sub_001', customerId: 'cus_001' },
      customer: { id: 'cus_001', name: 'Olivia Martin' },
    });
  });

  it('returns 404 for an unknown subscription', async () => {
    const response = await fetch(`${apiOrigin}/api/subscriptions/sub_missing`);
    const result = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(404);
    expect(result.code).toBe('SUBSCRIPTION_NOT_FOUND');
  });

  it('updates a subscription and synchronizes its customer plan', async () => {
    const response = await fetch(`${apiOrigin}/api/subscriptions/sub_001`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'growth', status: 'paused', seats: 25 }),
    });
    const updated = (await response.json()) as SubscriptionRecord;

    expect(response.status).toBe(200);
    expect(updated.subscription).toMatchObject({
      id: 'sub_001',
      plan: 'growth',
      status: 'paused',
      seats: 25,
    });

    const customerResponse = await fetch(`${apiOrigin}/api/customers/cus_001`);
    const customer = (await customerResponse.json()) as Customer;
    expect(customer.plan).toBe('growth');
  });

  it('returns 422 when a subscription update has zero seats', async () => {
    const response = await fetch(`${apiOrigin}/api/subscriptions/sub_001`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'enterprise', status: 'active', seats: 0 }),
    });
    const result = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(422);
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.details?.seats).toBeDefined();
  });

  it('returns the billing summary', async () => {
    const response = await fetch(`${apiOrigin}/api/billing/summary`);
    const summary = (await response.json()) as BillingSummary;

    expect(response.status).toBe(200);
    expect(summary).toEqual({
      collected: 8160,
      outstanding: 1570,
      overdue: 690,
      collectionRate: 83.86,
    });
  });

  it('filters, joins, and paginates invoices', async () => {
    const response = await fetch(
      `${apiOrigin}/api/invoices?search=olivia&status=paid&page=1&pageSize=5`,
    );
    const result = (await response.json()) as PaginatedResponse<InvoiceRecord>;

    expect(response.status).toBe(200);
    expect(result.meta).toMatchObject({ page: 1, pageSize: 5, total: 1, totalPages: 1 });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.invoice).toMatchObject({ id: 'inv_1048', status: 'paid' });
    expect(result.data[0]?.customer).toMatchObject({ id: 'cus_001', name: 'Olivia Martin' });
  });

  it('searches invoices by their full id', async () => {
    const response = await fetch(
      `${apiOrigin}/api/invoices?search=inv_1050&page=1&pageSize=10`,
    );
    const result = (await response.json()) as PaginatedResponse<InvoiceRecord>;

    expect(response.status).toBe(200);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.invoice.id).toBe('inv_1050');
  });

  it('ignores an invalid invoice status', async () => {
    const response = await fetch(
      `${apiOrigin}/api/invoices?status=invalid&page=1&pageSize=10`,
    );
    const result = (await response.json()) as PaginatedResponse<InvoiceRecord>;

    expect(response.status).toBe(200);
    expect(result.meta).toMatchObject({ page: 1, pageSize: 10, total: 7, totalPages: 1 });
    expect(result.data).toHaveLength(7);
  });

  it('returns an invoice joined with its customer', async () => {
    const response = await fetch(`${apiOrigin}/api/invoices/inv_1050`);
    const result = (await response.json()) as InvoiceRecord;

    expect(response.status).toBe(200);
    expect(result).toMatchObject({
      invoice: { id: 'inv_1050', customerId: 'cus_004', status: 'pending' },
      customer: { id: 'cus_004', name: 'Lucas Pereira' },
    });
  });

  it('returns 404 for an unknown invoice', async () => {
    const response = await fetch(`${apiOrigin}/api/invoices/inv_missing`);
    const result = (await response.json()) as ApiErrorPayload;

    expect(response.status).toBe(404);
    expect(result.code).toBe('INVOICE_NOT_FOUND');
  });

  it('marks a pending invoice as paid and rejects a repeated payment', async () => {
    const paymentResponse = await fetch(`${apiOrigin}/api/invoices/inv_1050/pay`, {
      method: 'POST',
    });
    const record = (await paymentResponse.json()) as InvoiceRecord;

    expect(paymentResponse.status).toBe(200);
    expect(record.invoice).toMatchObject({ id: 'inv_1050', status: 'paid' });
    expect(record.customer).toMatchObject({ id: 'cus_004', name: 'Lucas Pereira' });

    const repeatedPaymentResponse = await fetch(`${apiOrigin}/api/invoices/inv_1050/pay`, {
      method: 'POST',
    });
    const error = (await repeatedPaymentResponse.json()) as ApiErrorPayload;

    expect(repeatedPaymentResponse.status).toBe(409);
    expect(error.code).toBe('INVOICE_ALREADY_PAID');
  });
});
