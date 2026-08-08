import { http, HttpResponse } from 'msw';
import { z } from 'zod';

import type { Customer } from '@/entities/customer/types';
import type { BillingSummary, InvoiceRecord } from '@/entities/invoice/types';
import type { SubscriptionRecord, SubscriptionSummary } from '@/entities/subscription/types';
import type { UserSettings } from '@/entities/user/types';
import { readBillingParams } from '@/features/billing/lib/billingParams';
import { summarizeBilling } from '@/features/billing/lib/billingPresentation';
import { buildReportsSummary } from '@/features/reports/lib/reportAnalytics';
import { readReportParams } from '@/features/reports/lib/reportParams';
import {
  updateUserProfileSchema,
  userPreferencesSchema,
} from '@/features/settings/lib/settingsSchemas';
import { readSubscriptionParams } from '@/features/subscriptions/lib/subscriptionParams';
import { summarizeSubscriptions } from '@/features/subscriptions/lib/subscriptionPresentation';
import { apiEndpoints } from '@/services/api/endpoints';
import type { ApiErrorPayload, DashboardSummary, PaginatedResponse } from '@/services/api/types';
import { mockDatabase, reportHistoryFixtures } from '@/services/mocks/data';

const planPrice = { starter: 190, growth: 690, enterprise: 2490 } as const;

const createCustomerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.email(),
  company: z.string().trim().min(2),
  plan: z.enum(['starter', 'growth', 'enterprise']),
});

const updateCustomerSchema = createCustomerSchema
  .partial()
  .extend({ status: z.enum(['active', 'trial', 'canceled']).optional() });

const updateSubscriptionSchema = z.object({
  plan: z.enum(['starter', 'growth', 'enterprise']),
  status: z.enum(['active', 'trialing', 'paused', 'canceled']),
  seats: z.number().int().min(1).max(500),
});

function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: Record<string, string[]>,
) {
  return HttpResponse.json<ApiErrorPayload>(
    { code, message, ...(details ? { details } : {}) },
    { status },
  );
}

function settingsSnapshot(): UserSettings {
  return structuredClone(mockDatabase.settings);
}

async function requestJsonOrUndefined(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

function dashboardSummary(): DashboardSummary {
  const activeCustomers = mockDatabase.customers.filter((customer) => customer.status === 'active');
  const canceledCustomers = mockDatabase.customers.filter(
    (customer) => customer.status === 'canceled',
  );

  return {
    metrics: {
      mrr: mockDatabase.subscriptions
        .filter((subscription) => subscription.status === 'active')
        .reduce((total, subscription) => total + planPrice[subscription.plan], 0),
      activeCustomers: activeCustomers.length,
      churnRate: Number(
        ((canceledCustomers.length / mockDatabase.customers.length) * 100).toFixed(1),
      ),
      pendingRevenue: mockDatabase.invoices
        .filter((invoice) => invoice.status !== 'paid')
        .reduce((total, invoice) => total + invoice.amount, 0),
    },
    revenue: [
      { month: 'Ago', revenue: 16800, target: 18000 },
      { month: 'Sep', revenue: 18200, target: 19000 },
      { month: 'Oct', revenue: 19600, target: 20500 },
      { month: 'Nov', revenue: 21100, target: 22000 },
      { month: 'Dic', revenue: 22900, target: 23500 },
      { month: 'Ene', revenue: 23800, target: 24000 },
      { month: 'Feb', revenue: 24600, target: 25000 },
      { month: 'Mar', revenue: 27100, target: 27000 },
      { month: 'Abr', revenue: 29400, target: 29000 },
      { month: 'May', revenue: 31800, target: 31000 },
      { month: 'Jun', revenue: 34600, target: 34000 },
      { month: 'Jul', revenue: 38200, target: 37000 },
    ],
    recentCustomers: mockDatabase.customers.slice(0, 5),
    planDistribution: (['starter', 'growth', 'enterprise'] as const).map((plan) => ({
      plan,
      customers: mockDatabase.customers.filter((customer) => customer.plan === plan).length,
    })),
  };
}

function subscriptionRecord(subscriptionId: string): SubscriptionRecord | undefined {
  const subscription = mockDatabase.subscriptions.find((item) => item.id === subscriptionId);
  const customer = subscription
    ? mockDatabase.customers.find((item) => item.id === subscription.customerId)
    : undefined;

  return subscription && customer ? { subscription, customer } : undefined;
}

function invoiceRecord(invoiceId: string): InvoiceRecord | undefined {
  const invoice = mockDatabase.invoices.find((item) => item.id === invoiceId);
  const customer = invoice
    ? mockDatabase.customers.find((item) => item.id === invoice.customerId)
    : undefined;

  return invoice && customer ? { invoice, customer } : undefined;
}

export const handlers = [
  http.get(apiEndpoints.health, () => HttpResponse.json({ status: 'ok' })),

  http.get(apiEndpoints.dashboard, () => HttpResponse.json(dashboardSummary())),

  http.get(apiEndpoints.settings, () => HttpResponse.json(settingsSnapshot())),

  http.patch(apiEndpoints.settingsProfile, async ({ request }) => {
    const result = updateUserProfileSchema.safeParse(await requestJsonOrUndefined(request));
    if (!result.success) {
      return errorResponse(
        422,
        'VALIDATION_ERROR',
        'Revisa los datos del perfil.',
        z.flattenError(result.error).fieldErrors,
      );
    }

    mockDatabase.settings = {
      ...mockDatabase.settings,
      profile: { ...mockDatabase.settings.profile, ...result.data },
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(settingsSnapshot());
  }),

  http.patch(apiEndpoints.settingsPreferences, async ({ request }) => {
    const result = userPreferencesSchema.safeParse(await requestJsonOrUndefined(request));
    if (!result.success) {
      return errorResponse(
        422,
        'VALIDATION_ERROR',
        'Revisa las preferencias.',
        z.flattenError(result.error).fieldErrors,
      );
    }

    mockDatabase.settings = {
      ...mockDatabase.settings,
      preferences: result.data,
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(settingsSnapshot());
  }),

  http.get(apiEndpoints.reports, ({ request }) => {
    const filters = readReportParams(new URL(request.url).searchParams);

    return HttpResponse.json(
      buildReportsSummary(
        reportHistoryFixtures,
        mockDatabase.customers,
        mockDatabase.subscriptions,
        filters,
        '2026-08-01T12:00:00.000Z',
      ),
    );
  }),

  http.get(apiEndpoints.customers, ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
    const status = url.searchParams.get('status');
    const plan = url.searchParams.get('plan');
    const page = Math.max(Number(url.searchParams.get('page')) || 1, 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize')) || 10, 1), 50);

    const filteredCustomers = mockDatabase.customers.filter((customer) => {
      const matchesSearch =
        !search ||
        [customer.name, customer.email, customer.company].some((value) =>
          value.toLowerCase().includes(search),
        );
      const matchesStatus = !status || customer.status === status;
      const matchesPlan = !plan || customer.plan === plan;
      return matchesSearch && matchesStatus && matchesPlan;
    });
    const start = (page - 1) * pageSize;

    return HttpResponse.json<PaginatedResponse<Customer>>({
      data: filteredCustomers.slice(start, start + pageSize),
      meta: {
        page,
        pageSize,
        total: filteredCustomers.length,
        totalPages: Math.ceil(filteredCustomers.length / pageSize),
      },
    });
  }),

  http.get(`${apiEndpoints.customers}/:customerId`, ({ params }) => {
    const customer = mockDatabase.customers.find((item) => item.id === params.customerId);
    return customer
      ? HttpResponse.json(customer)
      : errorResponse(404, 'CUSTOMER_NOT_FOUND', 'El cliente solicitado no existe.');
  }),

  http.post(apiEndpoints.customers, async ({ request }) => {
    const result = createCustomerSchema.safeParse(await request.json());
    if (!result.success) {
      return HttpResponse.json<ApiErrorPayload>(
        {
          code: 'VALIDATION_ERROR',
          message: 'Revisa los datos del cliente.',
          details: z.flattenError(result.error).fieldErrors,
        },
        { status: 422 },
      );
    }

    const customer: Customer = {
      id: `cus_${crypto.randomUUID().slice(0, 8)}`,
      ...result.data,
      status: 'trial',
      createdAt: new Date().toISOString(),
    };
    mockDatabase.customers.unshift(customer);
    return HttpResponse.json(customer, { status: 201 });
  }),

  http.patch(`${apiEndpoints.customers}/:customerId`, async ({ params, request }) => {
    const customerIndex = mockDatabase.customers.findIndex(
      (customer) => customer.id === params.customerId,
    );
    if (customerIndex === -1) {
      return errorResponse(404, 'CUSTOMER_NOT_FOUND', 'El cliente solicitado no existe.');
    }

    const result = updateCustomerSchema.safeParse(await request.json());
    if (!result.success) {
      return HttpResponse.json<ApiErrorPayload>(
        {
          code: 'VALIDATION_ERROR',
          message: 'Revisa los datos del cliente.',
          details: z.flattenError(result.error).fieldErrors,
        },
        { status: 422 },
      );
    }

    const updatedCustomer = { ...mockDatabase.customers[customerIndex], ...result.data };
    mockDatabase.customers[customerIndex] = updatedCustomer;
    return HttpResponse.json(updatedCustomer);
  }),

  http.get(apiEndpoints.subscriptionSummary, () => {
    const summary: SubscriptionSummary = summarizeSubscriptions(
      mockDatabase.subscriptions.map((subscription) => subscription.status),
    );
    return HttpResponse.json(summary);
  }),

  http.get(apiEndpoints.subscriptions, ({ request }) => {
    const { search: rawSearch, status, plan, page, pageSize } = readSubscriptionParams(
      new URL(request.url).searchParams,
    );
    const search = rawSearch.trim().toLowerCase();
    const records = mockDatabase.subscriptions.flatMap((subscription) => {
      const customer = mockDatabase.customers.find((item) => item.id === subscription.customerId);
      if (!customer) return [];

      const matchesSearch =
        !search ||
        [customer.name, customer.email, customer.company].some((value) =>
          value.toLowerCase().includes(search),
        );
      const matchesStatus = !status || subscription.status === status;
      const matchesPlan = !plan || subscription.plan === plan;

      return matchesSearch && matchesStatus && matchesPlan ? [{ subscription, customer }] : [];
    });
    const start = (page - 1) * pageSize;

    return HttpResponse.json<PaginatedResponse<SubscriptionRecord>>({
      data: records.slice(start, start + pageSize),
      meta: {
        page,
        pageSize,
        total: records.length,
        totalPages: Math.ceil(records.length / pageSize),
      },
    });
  }),

  http.get(`${apiEndpoints.subscriptions}/:subscriptionId`, ({ params }) => {
    const record = subscriptionRecord(String(params.subscriptionId));
    return record
      ? HttpResponse.json(record)
      : errorResponse(404, 'SUBSCRIPTION_NOT_FOUND', 'La suscripcion solicitada no existe.');
  }),

  http.patch(`${apiEndpoints.subscriptions}/:subscriptionId`, async ({ params, request }) => {
    const record = subscriptionRecord(String(params.subscriptionId));
    if (!record) {
      return errorResponse(404, 'SUBSCRIPTION_NOT_FOUND', 'La suscripcion solicitada no existe.');
    }

    const result = updateSubscriptionSchema.safeParse(await request.json());
    if (!result.success) {
      return HttpResponse.json<ApiErrorPayload>(
        {
          code: 'VALIDATION_ERROR',
          message: 'Revisa los datos de la suscripcion.',
          details: z.flattenError(result.error).fieldErrors,
        },
        { status: 422 },
      );
    }

    Object.assign(record.subscription, result.data);
    record.customer.plan = result.data.plan;
    return HttpResponse.json(record);
  }),

  http.get(apiEndpoints.billingSummary, () => {
    const summary: BillingSummary = summarizeBilling(mockDatabase.invoices);
    return HttpResponse.json(summary);
  }),

  http.get(apiEndpoints.invoices, ({ request }) => {
    const { search: rawSearch, status, page, pageSize } = readBillingParams(
      new URL(request.url).searchParams,
    );
    const search = rawSearch.trim().toLowerCase();
    const records = mockDatabase.invoices.flatMap((invoice) => {
      const customer = mockDatabase.customers.find((item) => item.id === invoice.customerId);
      if (!customer) return [];

      const matchesSearch =
        !search ||
        [invoice.id, customer.name, customer.email, customer.company].some((value) =>
          value.toLowerCase().includes(search),
        );
      const matchesStatus = !status || invoice.status === status;

      return matchesSearch && matchesStatus ? [{ invoice, customer }] : [];
    });
    const start = (page - 1) * pageSize;

    return HttpResponse.json<PaginatedResponse<InvoiceRecord>>({
      data: records.slice(start, start + pageSize),
      meta: {
        page,
        pageSize,
        total: records.length,
        totalPages: Math.ceil(records.length / pageSize),
      },
    });
  }),

  http.get(`${apiEndpoints.invoices}/:invoiceId`, ({ params }) => {
    const record = invoiceRecord(String(params.invoiceId));
    return record
      ? HttpResponse.json(record)
      : errorResponse(404, 'INVOICE_NOT_FOUND', 'La factura solicitada no existe.');
  }),

  http.post(`${apiEndpoints.invoices}/:invoiceId/pay`, ({ params }) => {
    const record = invoiceRecord(String(params.invoiceId));
    if (!record) {
      return errorResponse(404, 'INVOICE_NOT_FOUND', 'La factura solicitada no existe.');
    }
    if (record.invoice.status === 'paid') {
      return errorResponse(409, 'INVOICE_ALREADY_PAID', 'La factura ya fue pagada.');
    }

    record.invoice.status = 'paid';
    return HttpResponse.json(record);
  }),
];
