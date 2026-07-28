import type { Customer } from '@/entities/customer/types';

export type ApiErrorPayload = {
  code: string;
  message: string;
  details?: Record<string, string[]>;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  meta: PaginationMeta;
};

export type RevenuePoint = {
  month: string;
  revenue: number;
  target: number;
};

export type DashboardSummary = {
  metrics: {
    mrr: number;
    activeCustomers: number;
    churnRate: number;
    pendingRevenue: number;
  };
  revenue: RevenuePoint[];
  recentCustomers: Customer[];
  planDistribution: Array<{
    plan: Customer['plan'];
    customers: number;
  }>;
};
