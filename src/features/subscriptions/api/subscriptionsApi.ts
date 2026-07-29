import type {
  SubscriptionListParams,
  SubscriptionRecord,
  SubscriptionSummary,
  UpdateSubscriptionInput,
} from '@/entities/subscription/types';
import { toSubscriptionSearchParams } from '@/features/subscriptions/lib/subscriptionParams';
import { apiEndpoints } from '@/services/api/endpoints';
import { apiRequest } from '@/services/api/httpClient';
import type { PaginatedResponse } from '@/services/api/types';

export function getSubscriptionSummary(): Promise<SubscriptionSummary> {
  return apiRequest<SubscriptionSummary>(apiEndpoints.subscriptionSummary);
}

export function getSubscriptions(
  params: SubscriptionListParams,
): Promise<PaginatedResponse<SubscriptionRecord>> {
  const query = toSubscriptionSearchParams(params).toString();
  const path = query ? `${apiEndpoints.subscriptions}?${query}` : apiEndpoints.subscriptions;

  return apiRequest<PaginatedResponse<SubscriptionRecord>>(path);
}

export function getSubscription(subscriptionId: string): Promise<SubscriptionRecord> {
  return apiRequest<SubscriptionRecord>(apiEndpoints.subscription(subscriptionId));
}

export function updateSubscription(
  subscriptionId: string,
  input: UpdateSubscriptionInput,
): Promise<SubscriptionRecord> {
  return apiRequest<SubscriptionRecord>(apiEndpoints.subscription(subscriptionId), {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
