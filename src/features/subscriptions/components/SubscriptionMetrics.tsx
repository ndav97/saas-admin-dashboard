import type { SubscriptionSummary } from '@/entities/subscription/types';
import { Card, CardContent } from '@/shared/ui';

const metrics = [
  { key: 'active', label: 'Activas', accent: 'text-success' },
  { key: 'trialing', label: 'En prueba', accent: 'text-info' },
  { key: 'paused', label: 'Pausadas', accent: 'text-muted-foreground' },
  { key: 'canceled', label: 'Canceladas', accent: 'text-destructive' },
] as const;

export function SubscriptionMetrics({ summary }: { summary: SubscriptionSummary }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.key}>
          <CardContent className="pt-5">
            <p className="text-sm text-muted-foreground">{metric.label}</p>
            <p className={`mt-2 text-2xl font-semibold ${metric.accent}`}>{summary[metric.key]}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
