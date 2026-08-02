import type { CustomerPlan } from '@/entities/customer/types';
import type { PlanPerformance as PlanPerformanceRow } from '@/entities/report/types';
import { formatCurrency, formatPercent } from '@/features/dashboard/lib/dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

type PlanPerformanceProps = {
  data: PlanPerformanceRow[];
};

const planLabels: Record<CustomerPlan, string> = {
  starter: 'Starter',
  growth: 'Growth',
  enterprise: 'Enterprise',
};

function accessiblePlanSummary(row: PlanPerformanceRow): string {
  return `Plan ${planLabels[row.plan]}: ${row.customers} clientes, ${row.activeSubscriptions} suscripciones activas, MRR ${formatCurrency(row.mrr)}, participacion ${formatPercent(row.revenueShare)}`;
}

export function PlanPerformance({ data }: PlanPerformanceProps) {
  return (
    <Card className="min-w-0">
      <CardHeader className="pb-3">
        <CardTitle>Rendimiento por plan</CardTitle>
        <CardDescription>
          Clientes actuales, suscripciones activas y MRR por plan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.length ? (
          <>
            <div className="hidden min-w-0 md:block">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="w-[22%] px-2 py-3 first:pl-0" scope="col">
                      Plan
                    </th>
                    <th className="w-[16%] px-2 py-3" scope="col">
                      Clientes
                    </th>
                    <th className="w-[24%] px-2 py-3" scope="col">
                      Suscripciones activas
                    </th>
                    <th className="w-[20%] px-2 py-3" scope="col">
                      MRR
                    </th>
                    <th className="w-[18%] px-2 py-3 text-right last:pr-0" scope="col">
                      Participacion
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((row) => (
                    <tr className="border-b border-border last:border-0" key={row.plan}>
                      <th
                        className="px-2 py-4 font-medium text-foreground first:pl-0"
                        scope="row"
                      >
                        {planLabels[row.plan]}
                      </th>
                      <td className="px-2 py-4 text-muted-foreground">{row.customers}</td>
                      <td className="px-2 py-4 text-muted-foreground">
                        {row.activeSubscriptions}
                      </td>
                      <td className="px-2 py-4 text-muted-foreground">
                        {formatCurrency(row.mrr)}
                      </td>
                      <td className="px-2 py-4 text-right text-muted-foreground last:pr-0">
                        {formatPercent(row.revenueShare)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 md:hidden" role="list">
              {data.map((row) => (
                <div
                  aria-label={accessiblePlanSummary(row)}
                  className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 border-b border-border pb-4 text-sm last:border-0 last:pb-0"
                  key={row.plan}
                  role="listitem"
                >
                  <p className="col-span-2 font-medium text-foreground">
                    {planLabels[row.plan]}
                  </p>
                  <p className="min-w-0 text-muted-foreground">
                    <span className="block text-xs">Clientes</span>
                    {row.customers}
                  </p>
                  <p className="min-w-0 text-muted-foreground">
                    <span className="block text-xs">Suscripciones activas</span>
                    {row.activeSubscriptions}
                  </p>
                  <p className="min-w-0 text-muted-foreground">
                    <span className="block text-xs">MRR</span>
                    {formatCurrency(row.mrr)}
                  </p>
                  <p className="min-w-0 text-muted-foreground">
                    <span className="block text-xs">Participacion</span>
                    {formatPercent(row.revenueShare)}
                  </p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No hay planes para mostrar.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
