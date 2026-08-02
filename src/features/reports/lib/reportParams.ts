import type { CustomerPlan } from '@/entities/customer/types';
import type { ReportFilters, ReportPeriod } from '@/entities/report/types';

const periods: ReportPeriod[] = ['3m', '6m', '12m'];
const plans: CustomerPlan[] = ['starter', 'growth', 'enterprise'];

export function readReportParams(searchParams: URLSearchParams): ReportFilters {
  const requestedPeriod = searchParams.get('period');
  const period = periods.includes(requestedPeriod as ReportPeriod)
    ? (requestedPeriod as ReportPeriod)
    : '6m';
  const requestedPlan = searchParams.get('plan');
  const plan = plans.includes(requestedPlan as CustomerPlan)
    ? (requestedPlan as CustomerPlan)
    : undefined;

  return plan ? { period, plan } : { period };
}

export function toReportSearchParams(filters: ReportFilters): URLSearchParams {
  const searchParams = new URLSearchParams();

  if (filters.period !== '6m') searchParams.set('period', filters.period);
  if (filters.plan) searchParams.set('plan', filters.plan);

  return searchParams;
}
