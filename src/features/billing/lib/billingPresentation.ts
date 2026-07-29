import type { BillingSummary, Invoice, InvoiceStatus } from '@/entities/invoice/types';

type PresentationTone = 'success' | 'info' | 'danger';
type InvoiceSummaryItem = Pick<Invoice, 'amount' | 'status'>;

export const billingStatusPresentation: Record<
  InvoiceStatus,
  { label: string; tone: PresentationTone }
> = {
  paid: { label: 'Pagada', tone: 'success' },
  pending: { label: 'Pendiente', tone: 'info' },
  overdue: { label: 'Vencida', tone: 'danger' },
};

export function formatInvoiceAmount(amount: number, currency: Invoice['currency']): string {
  return new Intl.NumberFormat('es-PE', {
    currency,
    style: 'currency',
  }).format(amount);
}

export function formatBillingDate(value: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(new Date(value));
}

export function summarizeBilling(invoices: readonly InvoiceSummaryItem[]): BillingSummary {
  const summary = invoices.reduce<Omit<BillingSummary, 'collectionRate'>>(
    (totals, invoice) => {
      if (invoice.status === 'paid') totals.collected += invoice.amount;
      if (invoice.status !== 'paid') totals.outstanding += invoice.amount;
      if (invoice.status === 'overdue') totals.overdue += invoice.amount;

      return totals;
    },
    { collected: 0, outstanding: 0, overdue: 0 },
  );
  const total = summary.collected + summary.outstanding;

  return {
    ...summary,
    collectionRate: total === 0 ? 0 : Math.round((summary.collected / total) * 10_000) / 100,
  };
}
