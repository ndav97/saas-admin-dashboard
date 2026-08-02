import { describe, expect, it, vi } from 'vitest';

import type { Customer } from '@/entities/customer/types';
import type { Subscription } from '@/entities/subscription/types';
import type { ReportHistoryPoint, ReportsSummary } from '@/entities/report/types';

import {
  buildReportsSummary,
  downloadReportCsv,
  reportCsvFilename,
  serializeReportCsv,
} from './reportAnalytics';

const history: ReportHistoryPoint[] = [
  {
    month: '2026-06',
    label: 'Jun, "Q2"',
    plans: {
      starter: {
        revenue: 100,
        target: 120,
        newCustomers: 2,
        churnedCustomers: 1,
        customerExposure: 20,
      },
      growth: {
        revenue: 160,
        target: 200,
        newCustomers: 3,
        churnedCustomers: 1,
        customerExposure: 10,
      },
      enterprise: {
        revenue: 500,
        target: 600,
        newCustomers: 1,
        churnedCustomers: 0,
        customerExposure: 4,
      },
    },
  },
  {
    month: '2026-07',
    label: 'Jul',
    plans: {
      starter: {
        revenue: 120,
        target: 130,
        newCustomers: 2,
        churnedCustomers: 0,
        customerExposure: 21,
      },
      growth: {
        revenue: 180,
        target: 225,
        newCustomers: 2,
        churnedCustomers: 2,
        customerExposure: 15,
      },
      enterprise: {
        revenue: 550,
        target: 650,
        newCustomers: 1,
        churnedCustomers: 1,
        customerExposure: 5,
      },
    },
  },
];

const customers: Customer[] = [
  {
    id: 'cus_starter',
    name: 'Starter Customer',
    email: 'starter@example.com',
    company: 'Starter Co',
    status: 'active',
    plan: 'starter',
    createdAt: '2026-06-01T00:00:00.000Z',
  },
  {
    id: 'cus_growth_active',
    name: 'Growth Customer',
    email: 'growth@example.com',
    company: 'Growth Co',
    status: 'active',
    plan: 'growth',
    createdAt: '2026-06-02T00:00:00.000Z',
  },
  {
    id: 'cus_growth_canceled',
    name: 'Canceled Customer',
    email: 'canceled@example.com',
    company: 'Canceled Co',
    status: 'canceled',
    plan: 'growth',
    createdAt: '2026-06-03T00:00:00.000Z',
  },
  {
    id: 'cus_enterprise',
    name: 'Enterprise Customer',
    email: 'enterprise@example.com',
    company: 'Enterprise Co',
    status: 'active',
    plan: 'enterprise',
    createdAt: '2026-06-04T00:00:00.000Z',
  },
];

const subscriptions: Subscription[] = [
  {
    id: 'sub_starter',
    customerId: 'cus_starter',
    plan: 'starter',
    status: 'active',
    seats: 5,
    renewsAt: '2026-08-01T00:00:00.000Z',
  },
  {
    id: 'sub_growth_active',
    customerId: 'cus_growth_active',
    plan: 'growth',
    status: 'active',
    seats: 10,
    renewsAt: '2026-08-01T00:00:00.000Z',
  },
  {
    id: 'sub_growth_paused',
    customerId: 'cus_growth_canceled',
    plan: 'growth',
    status: 'paused',
    seats: 10,
    renewsAt: '2026-08-01T00:00:00.000Z',
  },
  {
    id: 'sub_enterprise',
    customerId: 'cus_enterprise',
    plan: 'enterprise',
    status: 'active',
    seats: 50,
    renewsAt: '2026-08-01T00:00:00.000Z',
  },
];

const generatedAt = '2026-08-01T12:00:00.000Z';

describe('report analytics', () => {
  it('aggregates selected plans and calculates filtered metrics', () => {
    const summary = buildReportsSummary(
      history,
      customers,
      subscriptions,
      { period: '3m', plan: 'growth' },
      generatedAt,
    );

    expect(summary.filters).toEqual({ period: '3m', plan: 'growth' });
    expect(summary.trend.map((point) => point.revenue)).toEqual([160, 180]);
    expect(summary.metrics).toEqual({
      revenue: 340,
      targetAchievement: 80,
      newCustomers: 5,
      churnRate: 12,
    });
    expect(summary.planPerformance).toEqual([
      {
        plan: 'growth',
        customers: 2,
        activeSubscriptions: 1,
        mrr: 690,
        revenueShare: 20.47,
      },
    ]);
    expect(summary.generatedAt).toBe(generatedAt);
  });

  it('slices the trailing period and guards zero target and exposure percentages', () => {
    const points = [...history, ...history].map((point, index) => ({
      ...point,
      month: `2026-0${index + 1}`,
    }));
    const summary = buildReportsSummary(points, [], [], { period: '3m' }, generatedAt);

    expect(summary.trend).toHaveLength(3);

    const emptySummary = buildReportsSummary(
      [
        {
          month: '2026-07',
          label: 'Jul',
          plans: {
            starter: {
              revenue: 0,
              target: 0,
              newCustomers: 0,
              churnedCustomers: 0,
              customerExposure: 0,
            },
            growth: {
              revenue: 0,
              target: 0,
              newCustomers: 0,
              churnedCustomers: 0,
              customerExposure: 0,
            },
            enterprise: {
              revenue: 0,
              target: 0,
              newCustomers: 0,
              churnedCustomers: 0,
              customerExposure: 0,
            },
          },
        },
      ],
      [],
      [],
      { period: '6m' },
      generatedAt,
    );

    expect(emptySummary.metrics.targetAchievement).toBe(0);
    expect(emptySummary.metrics.churnRate).toBe(0);
  });

  it('serializes the visible trend with escaped cells and localized headers', () => {
    const summary = buildReportsSummary(
      history,
      customers,
      subscriptions,
      { period: '6m' },
      generatedAt,
    );

    expect(serializeReportCsv(summary)).toBe(
      'Periodo,Ingresos,Objetivo,Cumplimiento,Nuevos clientes,Cancelaciones\n' +
        '"Jun, ""Q2""",760,920,82.61,6,2\n' +
        'Jul,850,1005,84.58,5,3',
    );
  });

  it('creates the prescribed filename for all-plan and plan-filtered reports', () => {
    expect(reportCsvFilename({ period: '6m' })).toBe('reporte-saas-6m-todos.csv');
    expect(reportCsvFilename({ period: '12m', plan: 'enterprise' })).toBe(
      'reporte-saas-12m-enterprise.csv',
    );
  });

  it('downloads a report blob and revokes its object URL', () => {
    const summary: ReportsSummary = {
      filters: { period: '6m' },
      metrics: { revenue: 0, targetAchievement: 0, newCustomers: 0, churnRate: 0 },
      trend: [],
      planPerformance: [],
      generatedAt,
    };
    const objectUrlDescriptor = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revokeUrlDescriptor = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    const createObjectURL = vi.fn(() => 'blob:report');
    const revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    try {
      downloadReportCsv(summary);

      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(click).toHaveBeenCalledOnce();
      expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe(
        'reporte-saas-6m-todos.csv',
      );
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:report');
    } finally {
      click.mockRestore();
      if (objectUrlDescriptor)
        Object.defineProperty(URL, 'createObjectURL', objectUrlDescriptor);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revokeUrlDescriptor)
        Object.defineProperty(URL, 'revokeObjectURL', revokeUrlDescriptor);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });
});
