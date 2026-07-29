import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { Customer } from '@/entities/customer/types';
import type { SubscriptionRecord, SubscriptionSummary } from '@/entities/subscription/types';
import type { PaginatedResponse } from '@/services/api/types';

import {
  getSubscription,
  getSubscriptionSummary,
  getSubscriptions,
  updateSubscription,
} from './subscriptionsApi';

const customer: Customer = {
  id: 'cus_001',
  name: 'Olivia Martin',
  email: 'olivia@northstar.test',
  company: 'Northstar',
  plan: 'enterprise',
  status: 'active',
  createdAt: '2026-01-15T00:00:00.000Z',
};

const subscriptionRecord: SubscriptionRecord = {
  subscription: {
    id: 'sub_001',
    customerId: 'cus_001',
    plan: 'enterprise',
    status: 'active',
    seats: 18,
    renewsAt: '2026-08-01T00:00:00.000Z',
  },
  customer,
};

const handlers = [
  http.get('/api/subscriptions/summary', () =>
    HttpResponse.json<SubscriptionSummary>({ active: 8, trialing: 2, paused: 1, canceled: 3 }),
  ),
  http.get('/api/subscriptions', ({ request }) => {
    const url = new URL(request.url);

    expect(url.search).toBe('?search=Northstar&status=active&plan=enterprise&page=2&pageSize=20');

    return HttpResponse.json<PaginatedResponse<SubscriptionRecord>>({
      data: [subscriptionRecord],
      meta: { page: 2, pageSize: 20, total: 21, totalPages: 2 },
    });
  }),
  http.get('/api/subscriptions/:subscriptionId', ({ params }) => {
    expect(params.subscriptionId).toBe('sub_001');
    return HttpResponse.json(subscriptionRecord);
  }),
  http.patch('/api/subscriptions/:subscriptionId', async ({ params, request }) => {
    expect(params.subscriptionId).toBe('sub_001');
    expect(await request.json()).toEqual({ plan: 'growth', status: 'paused', seats: 25 });

    return HttpResponse.json<SubscriptionRecord>({
      ...subscriptionRecord,
      subscription: { ...subscriptionRecord.subscription, plan: 'growth', status: 'paused', seats: 25 },
    });
  }),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('subscriptionsApi', () => {
  it('gets the subscription status summary', async () => {
    await expect(getSubscriptionSummary()).resolves.toEqual({
      active: 8,
      trialing: 2,
      paused: 1,
      canceled: 3,
    });
  });

  it('serializes subscription list filters and pagination', async () => {
    await expect(
      getSubscriptions({
        search: 'Northstar',
        status: 'active',
        plan: 'enterprise',
        page: 2,
        pageSize: 20,
      }),
    ).resolves.toEqual({
      data: [subscriptionRecord],
      meta: { page: 2, pageSize: 20, total: 21, totalPages: 2 },
    });
  });

  it('gets one subscription by id', async () => {
    await expect(getSubscription('sub_001')).resolves.toEqual(subscriptionRecord);
  });

  it('updates a subscription with the supplied input', async () => {
    await expect(
      updateSubscription('sub_001', { plan: 'growth', status: 'paused', seats: 25 }),
    ).resolves.toMatchObject({
      subscription: { id: 'sub_001', plan: 'growth', status: 'paused', seats: 25 },
      customer: { id: 'cus_001' },
    });
  });
});
