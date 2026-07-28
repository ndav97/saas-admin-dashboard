import type { DashboardSummary } from '@/services/api/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

type PlanDistributionProps = {
  data: DashboardSummary['planDistribution'];
};

const planPresentation = {
  starter: { label: 'Starter', color: 'bg-info' },
  growth: { label: 'Growth', color: 'bg-primary' },
  enterprise: { label: 'Enterprise', color: 'bg-warning' },
} as const;

export function PlanDistribution({ data }: PlanDistributionProps) {
  const total = data.reduce((sum, item) => sum + item.customers, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Distribucion por plan</CardTitle>
        <CardDescription>{total} clientes en todos los planes</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {!data.length ? (
          <p className="text-sm text-muted-foreground">No hay datos de planes para mostrar.</p>
        ) : null}
        {data.map((item) => {
          const presentation = planPresentation[item.plan];
          const percentage = total ? Math.round((item.customers / total) * 100) : 0;

          return (
            <div key={item.plan}>
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-sm ${presentation.color}`} />
                  <span className="font-medium">{presentation.label}</span>
                </div>
                <span className="text-muted-foreground">
                  {item.customers} / {percentage}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${presentation.color}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
