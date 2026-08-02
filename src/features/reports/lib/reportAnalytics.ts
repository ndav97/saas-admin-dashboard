import type { Customer, CustomerPlan } from '@/entities/customer/types';
import type { Subscription } from '@/entities/subscription/types';
import type {
  PlanPerformance,
  ReportFilters,
  ReportHistoryValue,
  ReportsSummary,
  ReportTrendPoint,
} from '@/entities/report/types';

const plans: CustomerPlan[] = ['starter', 'growth', 'enterprise'];
const periodMonths = { '3m': 3, '6m': 6, '12m': 12 } as const;
const planPrice: Record<CustomerPlan, number> = {
  starter: 190,
  growth: 690,
  enterprise: 2490,
};

function percentage(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : Number(((numerator / denominator) * 100).toFixed(2));
}

type ReadonlyReportHistoryPoint = Readonly<{
  month: string;
  label: string;
  plans: Readonly<Record<CustomerPlan, Readonly<ReportHistoryValue>>>;
}>;

function addHistoryValues(values: readonly Readonly<ReportHistoryValue>[]): ReportHistoryValue {
  return values.reduce(
    (total, value) => ({
      revenue: total.revenue + value.revenue,
      target: total.target + value.target,
      newCustomers: total.newCustomers + value.newCustomers,
      churnedCustomers: total.churnedCustomers + value.churnedCustomers,
      customerExposure: total.customerExposure + value.customerExposure,
    }),
    { revenue: 0, target: 0, newCustomers: 0, churnedCustomers: 0, customerExposure: 0 },
  );
}

function getVisiblePlans(filters: ReportFilters): CustomerPlan[] {
  return filters.plan ? [filters.plan] : plans;
}

function buildPlanPerformance(
  customers: Customer[],
  subscriptions: Subscription[],
  filters: ReportFilters,
): PlanPerformance[] {
  const activeMrr = subscriptions
    .filter((subscription) => subscription.status === 'active')
    .reduce((total, subscription) => total + planPrice[subscription.plan], 0);

  return getVisiblePlans(filters).map((plan) => {
    const mrr = subscriptions
      .filter(
        (subscription) => subscription.status === 'active' && subscription.plan === plan,
      )
      .reduce((total, subscription) => total + planPrice[subscription.plan], 0);

    return {
      plan,
      customers: customers.filter((customer) => customer.plan === plan).length,
      activeSubscriptions: subscriptions.filter(
        (subscription) => subscription.status === 'active' && subscription.plan === plan,
      ).length,
      mrr,
      revenueShare: percentage(mrr, activeMrr),
    };
  });
}

export function buildReportsSummary(
  history: readonly ReadonlyReportHistoryPoint[],
  customers: Customer[],
  subscriptions: Subscription[],
  filters: ReportFilters,
  generatedAt: string,
): ReportsSummary {
  const visiblePlans = getVisiblePlans(filters);
  const trend: ReportTrendPoint[] = history
    .slice(-periodMonths[filters.period])
    .map((point) => ({
      month: point.month,
      label: point.label,
      ...addHistoryValues(visiblePlans.map((plan) => point.plans[plan])),
    }));
  const totals = addHistoryValues(trend);

  return {
    filters,
    metrics: {
      revenue: totals.revenue,
      targetAchievement: percentage(totals.revenue, totals.target),
      newCustomers: totals.newCustomers,
      churnRate: percentage(totals.churnedCustomers, totals.customerExposure),
    },
    trend,
    planPerformance: buildPlanPerformance(customers, subscriptions, filters),
    generatedAt,
  };
}

function escapeCsvCell(value: string | number): string {
  const cell = String(value);
  return /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
}

export function serializeReportCsv(summary: ReportsSummary): string {
  const header = 'Periodo,Ingresos,Objetivo,Cumplimiento,Nuevos clientes,Cancelaciones';
  const rows = summary.trend.map((point) => {
    const achievement = point.target ? (point.revenue / point.target) * 100 : 0;

    return [
      point.label,
      point.revenue,
      point.target,
      achievement.toFixed(2),
      point.newCustomers,
      point.churnedCustomers,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header, ...rows].join('\n');
}

export function reportCsvFilename(filters: ReportFilters): string {
  return `reporte-saas-${filters.period}-${filters.plan ?? 'todos'}.csv`;
}

export function downloadReportCsv(summary: ReportsSummary): void {
  const blob = new Blob([serializeReportCsv(summary)], {
    type: 'text/csv;charset=utf-8',
  });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = objectUrl;
  link.download = reportCsvFilename(summary.filters);
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
