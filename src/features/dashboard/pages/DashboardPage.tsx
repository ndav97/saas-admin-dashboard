import { lazy, Suspense, useMemo, useState } from 'react';
import { DollarSign, Download, ReceiptText, UserMinus, Users } from 'lucide-react';

import {
  DashboardError,
  DashboardSkeleton,
  RevenueChartSkeleton,
} from '@/features/dashboard/components/DashboardStates';
import { MetricCard } from '@/features/dashboard/components/MetricCard';
import { PlanDistribution } from '@/features/dashboard/components/PlanDistribution';
import { RecentCustomers } from '@/features/dashboard/components/RecentCustomers';
import { useDashboardSummary } from '@/features/dashboard/hooks/useDashboardSummary';
import {
  downloadDashboardCsv,
  filterRevenueByPeriod,
  formatCurrency,
  formatPercent,
  formatUpdatedAt,
  type DashboardPeriod,
} from '@/features/dashboard/lib/dashboard';
import { Button, PageHeader, SegmentedControl } from '@/shared/ui';

const periodOptions: Array<{ label: string; value: DashboardPeriod }> = [
  { label: '3 meses', value: '3m' },
  { label: '6 meses', value: '6m' },
  { label: 'Todo', value: 'all' },
];

const RevenueChart = lazy(() =>
  import('@/features/dashboard/components/RevenueChart').then((module) => ({
    default: module.RevenueChart,
  })),
);

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>('6m');
  const dashboardQuery = useDashboardSummary();
  const visibleRevenue = useMemo(
    () => filterRevenueByPeriod(dashboardQuery.data?.revenue ?? [], period),
    [dashboardQuery.data?.revenue, period],
  );

  if (dashboardQuery.isPending) return <DashboardSkeleton />;
  if (dashboardQuery.isError) {
    return <DashboardError onRetry={() => void dashboardQuery.refetch()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <>
            <SegmentedControl
              ariaLabel="Periodo de ingresos"
              onChange={setPeriod}
              options={periodOptions}
              value={period}
            />
            <Button
              disabled={!visibleRevenue.length}
              onClick={() => downloadDashboardCsv(visibleRevenue)}
              variant="outline"
            >
              <Download aria-hidden="true" className="h-4 w-4" />
              Exportar CSV
            </Button>
          </>
        }
        description={`${formatUpdatedAt(dashboardQuery.dataUpdatedAt)} | Indicadores clave y actividad reciente de Acme Studio.`}
        title="Resumen del negocio"
      />
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        <MetricCard
          context="Ingresos recurrentes mensuales"
          icon={DollarSign}
          label="MRR"
          value={formatCurrency(dashboardQuery.data.metrics.mrr)}
        />
        <MetricCard
          context="Cuentas con servicio activo"
          icon={Users}
          label="Clientes activos"
          tone="success"
          value={String(dashboardQuery.data.metrics.activeCustomers)}
        />
        <MetricCard
          context="Cancelaciones sobre el total"
          icon={UserMinus}
          label="Churn"
          tone="warning"
          value={formatPercent(dashboardQuery.data.metrics.churnRate)}
        />
        <MetricCard
          context="Facturas por cobrar"
          icon={ReceiptText}
          label="Ingresos pendientes"
          tone="info"
          value={formatCurrency(dashboardQuery.data.metrics.pendingRevenue)}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Suspense fallback={<RevenueChartSkeleton />}>
            <RevenueChart data={visibleRevenue} />
          </Suspense>
        </div>
        <PlanDistribution data={dashboardQuery.data.planDistribution} />
      </div>
      <RecentCustomers customers={dashboardQuery.data.recentCustomers} />
    </div>
  );
}
