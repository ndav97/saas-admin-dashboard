import type { CustomerPlan } from '@/entities/customer/types';

export type ReportPeriod = '3m' | '6m' | '12m';

export type ReportFilters = {
  period: ReportPeriod;
  plan?: CustomerPlan;
};

export type ReportHistoryValue = {
  revenue: number;
  target: number;
  newCustomers: number;
  churnedCustomers: number;
  customerExposure: number;
};

export type ReportHistoryPoint = {
  month: string;
  label: string;
  plans: Record<CustomerPlan, ReportHistoryValue>;
};

export type ReportTrendPoint = ReportHistoryValue & {
  month: string;
  label: string;
};

export type PlanPerformance = {
  plan: CustomerPlan;
  customers: number;
  activeSubscriptions: number;
  mrr: number;
  revenueShare: number;
};

export type ReportsSummary = {
  filters: ReportFilters;
  metrics: {
    revenue: number;
    targetAchievement: number;
    newCustomers: number;
    churnRate: number;
  };
  trend: ReportTrendPoint[];
  planPerformance: PlanPerformance[];
  generatedAt: string;
};
