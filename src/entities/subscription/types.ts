import type { Customer, CustomerPlan } from '@/entities/customer/types';

export type SubscriptionStatus = 'active' | 'trialing' | 'paused' | 'canceled';
export type SubscriptionPageSize = 5 | 10 | 20;

export type Subscription = {
  id: string;
  customerId: string;
  plan: CustomerPlan;
  status: SubscriptionStatus;
  seats: number;
  renewsAt: string;
};

export type SubscriptionListParams = {
  search: string;
  status?: SubscriptionStatus;
  plan?: CustomerPlan;
  page: number;
  pageSize: SubscriptionPageSize;
};

export type SubscriptionRecord = { subscription: Subscription; customer: Customer };
export type SubscriptionSummary = Record<SubscriptionStatus, number>;
export type UpdateSubscriptionInput = Pick<Subscription, 'plan' | 'status' | 'seats'>;
