import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { ReportsSummary } from '@/entities/report/types';

import { getReports } from './reportsApi';

const report: ReportsSummary = {
  filters: { period: '12m', plan: 'enterprise' },
  metrics: { revenue: 2490, targetAchievement: 100, newCustomers: 1, churnRate: 0 },
  trend: [
    {
      month: '2026-07',
      label: 'Jul',
      revenue: 2490,
      target: 2490,
      newCustomers: 1,
      churnedCustomers: 0,
      customerExposure: 1,
    },
  ],
  planPerformance: [
    {
      plan: 'enterprise',
      customers: 1,
      activeSubscriptions: 1,
      mrr: 2490,
      revenueShare: 100,
    },
  ],
  generatedAt: '2026-08-01T12:00:00.000Z',
};

const server = setupServer(
  http.get('/api/reports', ({ request }) => {
    expect(new URL(request.url).search).toBe('?period=12m&plan=enterprise');
    return HttpResponse.json<ReportsSummary>(report);
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('reportsApi', () => {
  it('serializes report filters and returns the typed summary', async () => {
    await expect(getReports({ period: '12m', plan: 'enterprise' })).resolves.toEqual(
      report,
    );
  });
});
