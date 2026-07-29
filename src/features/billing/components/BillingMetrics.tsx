import type { BillingSummary } from '@/entities/invoice/types';
import { formatInvoiceAmount } from '@/features/billing/lib/billingPresentation';
import { Card, CardContent } from '@/shared/ui';

export function BillingMetrics({ summary }: { summary: BillingSummary }) {
  const metrics = [
    { label: 'Cobrado', value: formatInvoiceAmount(summary.collected, 'USD'), accent: 'text-success' },
    { label: 'Por cobrar', value: formatInvoiceAmount(summary.outstanding, 'USD'), accent: 'text-info' },
    { label: 'Vencido', value: formatInvoiceAmount(summary.overdue, 'USD'), accent: 'text-destructive' },
    { label: 'Tasa de cobro', value: `${summary.collectionRate}%`, accent: 'text-foreground' },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.label}>
          <CardContent className="pt-5">
            <p className="text-sm text-muted-foreground">{metric.label}</p>
            <p className={`mt-2 text-2xl font-semibold ${metric.accent}`}>{metric.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
