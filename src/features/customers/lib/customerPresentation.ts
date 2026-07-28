import type { CustomerPlan, CustomerStatus } from '@/entities/customer/types';

export const customerPlanLabel: Record<CustomerPlan, string> = {
  starter: 'Starter',
  growth: 'Growth',
  enterprise: 'Enterprise',
};

export const customerStatusPresentation: Record<
  CustomerStatus,
  { label: string; tone: 'success' | 'info' | 'neutral' }
> = {
  active: { label: 'Activo', tone: 'success' },
  trial: { label: 'Prueba', tone: 'info' },
  canceled: { label: 'Cancelado', tone: 'neutral' },
};

export function formatCustomerDate(value: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(new Date(value));
}
