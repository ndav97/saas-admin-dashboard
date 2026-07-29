import type { CustomerPlan } from '@/entities/customer/types';
import type {
  SubscriptionListParams,
  SubscriptionPageSize,
  SubscriptionStatus,
} from '@/entities/subscription/types';

const statuses: SubscriptionStatus[] = ['active', 'trialing', 'paused', 'canceled'];
const plans: CustomerPlan[] = ['starter', 'growth', 'enterprise'];
const pageSizes: SubscriptionPageSize[] = [5, 10, 20];

function parseEnum<T extends string>(value: string | null, values: T[]): T | undefined {
  return values.includes(value as T) ? (value as T) : undefined;
}

export function readSubscriptionParams(searchParams: URLSearchParams): SubscriptionListParams {
  const page = Number(searchParams.get('page'));
  const pageSize = Number(searchParams.get('pageSize'));

  return {
    search: searchParams.get('search') ?? '',
    status: parseEnum(searchParams.get('status'), statuses),
    plan: parseEnum(searchParams.get('plan'), plans),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: pageSizes.includes(pageSize as SubscriptionPageSize)
      ? (pageSize as SubscriptionPageSize)
      : 10,
  };
}

export function toSubscriptionSearchParams(params: SubscriptionListParams): URLSearchParams {
  const searchParams = new URLSearchParams();

  if (params.search) searchParams.set('search', params.search);
  if (params.status) searchParams.set('status', params.status);
  if (params.plan) searchParams.set('plan', params.plan);
  if (params.page !== 1) searchParams.set('page', String(params.page));
  if (params.pageSize !== 10) searchParams.set('pageSize', String(params.pageSize));

  return searchParams;
}

export function hasActiveSubscriptionFilters(params: SubscriptionListParams): boolean {
  return Boolean(params.search || params.status || params.plan);
}
