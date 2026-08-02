import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type {
  SubscriptionListParams,
  SubscriptionRecord,
  UpdateSubscriptionInput,
} from '@/entities/subscription/types';
import {
  getSubscription,
  getSubscriptionSummary,
  getSubscriptions,
  updateSubscription,
} from '@/features/subscriptions/api/subscriptionsApi';

export const subscriptionKeys = {
  all: ['subscriptions'] as const,
  summary: () => ['subscriptions', 'summary'] as const,
  lists: () => ['subscriptions', 'list'] as const,
  list: (params: SubscriptionListParams) => ['subscriptions', 'list', params] as const,
  details: () => ['subscriptions', 'detail'] as const,
  detail: (subscriptionId: string) => ['subscriptions', 'detail', subscriptionId] as const,
};

export function useSubscriptionSummary() {
  return useQuery({
    queryKey: subscriptionKeys.summary(),
    queryFn: getSubscriptionSummary,
  });
}

export function useSubscriptions(params: SubscriptionListParams) {
  return useQuery({
    queryKey: subscriptionKeys.list(params),
    queryFn: () => getSubscriptions(params),
    placeholderData: keepPreviousData,
  });
}

export function useSubscription(subscriptionId?: string) {
  return useQuery({
    queryKey: subscriptionKeys.detail(subscriptionId ?? ''),
    queryFn: () => getSubscription(subscriptionId as string),
    enabled: Boolean(subscriptionId),
  });
}

function useSubscriptionMutationInvalidation() {
  const queryClient = useQueryClient();

  return (subscriptionId: string, subscription: SubscriptionRecord) => {
    queryClient.setQueryData(subscriptionKeys.detail(subscriptionId), subscription);
    void queryClient.invalidateQueries({ queryKey: subscriptionKeys.summary() });
    void queryClient.invalidateQueries({ queryKey: subscriptionKeys.lists() });
    void queryClient.invalidateQueries({ queryKey: ['customers', 'list'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  };
}

export function useUpdateSubscription() {
  const updateSubscriptionCache = useSubscriptionMutationInvalidation();

  return useMutation({
    mutationFn: ({ subscriptionId, input }: { subscriptionId: string; input: UpdateSubscriptionInput }) =>
      updateSubscription(subscriptionId, input),
    onSuccess: (subscription, { subscriptionId }) =>
      updateSubscriptionCache(subscriptionId, subscription),
  });
}
