export type SubscriptionStatus = 'active' | 'trialing' | 'paused' | 'canceled';

export type Subscription = {
  id: string;
  customerId: string;
  plan: 'starter' | 'growth' | 'enterprise';
  status: SubscriptionStatus;
  seats: number;
  renewsAt: string;
};
