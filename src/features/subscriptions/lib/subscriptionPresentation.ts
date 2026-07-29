import type { CustomerPlan } from '@/entities/customer/types';
import type { SubscriptionStatus, SubscriptionSummary } from '@/entities/subscription/types';

type PresentationTone = 'success' | 'info' | 'neutral';

export const subscriptionPlanLabel: Record<CustomerPlan, string> = {
  starter: 'Starter',
  growth: 'Growth',
  enterprise: 'Enterprise',
};

export const subscriptionStatusPresentation: Record<
  SubscriptionStatus,
  { label: string; tone: PresentationTone }
> = {
  active: { label: 'Activa', tone: 'success' },
  trialing: { label: 'En prueba', tone: 'info' },
  paused: { label: 'Pausada', tone: 'neutral' },
  canceled: { label: 'Cancelada', tone: 'neutral' },
};

export function formatSubscriptionDate(value: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(new Date(value));
}

export function summarizeSubscriptions(
  statuses: readonly SubscriptionStatus[],
): SubscriptionSummary {
  return statuses.reduce<SubscriptionSummary>(
    (summary, status) => ({ ...summary, [status]: summary[status] + 1 }),
    { active: 0, trialing: 0, paused: 0, canceled: 0 },
  );
}
