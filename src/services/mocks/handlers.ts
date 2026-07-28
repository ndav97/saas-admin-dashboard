import { http, HttpResponse } from 'msw';
import { z } from 'zod';

import type { Customer } from '@/entities/customer/types';
import { apiEndpoints } from '@/services/api/endpoints';
import type { ApiErrorPayload, DashboardSummary, PaginatedResponse } from '@/services/api/types';
import { mockDatabase } from '@/services/mocks/data';

const createCustomerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.email(),
  company: z.string().trim().min(2),
  plan: z.enum(['starter', 'growth', 'enterprise']),
});

const updateCustomerSchema = createCustomerSchema
  .partial()
  .extend({ status: z.enum(['active', 'trial', 'canceled']).optional() });

function errorResponse(status: number, code: string, message: string) {
  return HttpResponse.json<ApiErrorPayload>({ code, message }, { status });
}

function dashboardSummary(): DashboardSummary {
  const planPrice = { starter: 190, growth: 690, enterprise: 2490 } as const;
  const activeCustomers = mockDatabase.customers.filter((customer) => customer.status === 'active');
  const canceledCustomers = mockDatabase.customers.filter(
    (customer) => customer.status === 'canceled',
  );

  return {
    metrics: {
      mrr: activeCustomers.reduce((total, customer) => total + planPrice[customer.plan], 0),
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

export const handlers = [
  http.get(apiEndpoints.health, () => HttpResponse.json({ status: 'ok' })),

  http.get(apiEndpoints.dashboard, () => HttpResponse.json(dashboardSummary())),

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

  http.get(apiEndpoints.subscriptions, () => HttpResponse.json(mockDatabase.subscriptions)),

  http.get(apiEndpoints.invoices, () => HttpResponse.json(mockDatabase.invoices)),

  http.post(`${apiEndpoints.invoices}/:invoiceId/pay`, ({ params }) => {
    const invoice = mockDatabase.invoices.find((item) => item.id === params.invoiceId);
    if (!invoice) {
      return errorResponse(404, 'INVOICE_NOT_FOUND', 'La factura solicitada no existe.');
    }

    invoice.status = 'paid';
    return HttpResponse.json(invoice);
  }),
];
