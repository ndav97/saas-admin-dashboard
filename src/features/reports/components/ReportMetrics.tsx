import { CircleDollarSign, Target, TrendingDown, UserPlus } from 'lucide-react';

import type { ReportsSummary } from '@/entities/report/types';
import { MetricCard } from '@/features/dashboard/components/MetricCard';
import { formatCurrency, formatPercent } from '@/features/dashboard/lib/dashboard';

type ReportMetricsProps = {
  metrics: ReportsSummary['metrics'];
};

export function ReportMetrics({ metrics }: ReportMetricsProps) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
      <MetricCard
        context="Ingresos acumulados en el periodo"
        icon={CircleDollarSign}
        label="Ingresos"
        value={formatCurrency(metrics.revenue)}
      />
      <MetricCard
        context="Ingresos frente al objetivo acumulado"
        icon={Target}
        label="Cumplimiento"
        tone="success"
        value={formatPercent(metrics.targetAchievement)}
      />
      <MetricCard
        context="Altas registradas en el periodo"
        icon={UserPlus}
        label="Nuevos clientes"
        tone="info"
        value={new Intl.NumberFormat('es-PE').format(metrics.newCustomers)}
      />
      <MetricCard
        context="Cancelaciones sobre clientes expuestos"
        icon={TrendingDown}
        label="Churn"
        tone="warning"
        value={formatPercent(metrics.churnRate)}
      />
    </div>
  );
}
