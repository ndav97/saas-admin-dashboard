import { Download } from 'lucide-react';
import { useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import type { CustomerPlan } from '@/entities/customer/types';
import type {
  ReportFilters as ReportFiltersValue,
  ReportPeriod,
} from '@/entities/report/types';
import { formatUpdatedAt } from '@/features/dashboard/lib/dashboard';
import { CustomerMovementChart } from '@/features/reports/components/CustomerMovementChart';
import { PlanPerformance } from '@/features/reports/components/PlanPerformance';
import { ReportFilters } from '@/features/reports/components/ReportFilters';
import { ReportMetrics } from '@/features/reports/components/ReportMetrics';
import {
  ReportsEmpty,
  ReportsError,
  ReportsSkeleton,
} from '@/features/reports/components/ReportStates';
import { RevenuePerformanceChart } from '@/features/reports/components/RevenuePerformanceChart';
import { useReports } from '@/features/reports/hooks/useReports';
import { downloadReportCsv } from '@/features/reports/lib/reportAnalytics';
import {
  readReportParams,
  toReportSearchParams,
} from '@/features/reports/lib/reportParams';
import { Button, Card, CardContent, PageHeader } from '@/shared/ui';

function reportSearch(filters: ReportFiltersValue): string {
  const query = toReportSearchParams(filters).toString();

  return query ? `?${query}` : '';
}

function matchesActiveFilters(
  responseFilters: ReportFiltersValue,
  activeFilters: ReportFiltersValue,
): boolean {
  return (
    responseFilters.period === activeFilters.period &&
    responseFilters.plan === activeFilters.plan
  );
}

export function ReportsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filters = readReportParams(searchParams);
  const canonicalSearch = reportSearch(filters);
  const reportsQuery = useReports(filters);
  const reports = reportsQuery.data;
  const isInitialLoading = reportsQuery.isPending && !reportsQuery.isPlaceholderData;
  const description =
    reports && !reportsQuery.isError
      ? `${formatUpdatedAt(Date.parse(reports.generatedAt))} | Analiza el rendimiento por periodo y segmento de clientes.`
      : 'Analiza el rendimiento por periodo y segmento de clientes.';
  const canExport = Boolean(
    reports &&
    !reportsQuery.isError &&
    !reportsQuery.isFetching &&
    !reportsQuery.isPlaceholderData &&
    matchesActiveFilters(reports.filters, filters),
  );

  useEffect(() => {
    const currentSearch = searchParams.toString();
    const normalizedSearch = canonicalSearch.slice(1);

    if (currentSearch === normalizedSearch) return;

    void navigate(
      { pathname: location.pathname, search: canonicalSearch },
      { replace: true },
    );
  }, [canonicalSearch, location.pathname, navigate, searchParams]);

  function updateFilters(nextFilters: Partial<ReportFiltersValue>) {
    void navigate({
      pathname: location.pathname,
      search: reportSearch({ ...filters, ...nextFilters }),
    });
  }

  function resetFilters() {
    updateFilters({ period: '6m', plan: undefined });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reportes"
        description={description}
        actions={
          <Button
            disabled={!canExport}
            onClick={() => {
              if (reports && canExport) downloadReportCsv(reports);
            }}
            variant="outline"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Exportar CSV
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <ReportFilters
            filters={filters}
            onPeriodChange={(period: ReportPeriod) => updateFilters({ period })}
            onPlanChange={(plan: CustomerPlan | undefined) => updateFilters({ plan })}
          />
        </CardContent>
      </Card>

      {isInitialLoading ? <ReportsSkeleton /> : null}
      {reportsQuery.isError ? (
        <ReportsError onRetry={() => void reportsQuery.refetch()} />
      ) : null}
      {reports && !reportsQuery.isError ? (
        <section
          aria-busy={reportsQuery.isPlaceholderData}
          aria-label="Resultados del reporte"
          className="space-y-6"
        >
          {reports.trend.length === 0 ? (
            <ReportsEmpty onResetFilters={resetFilters} />
          ) : (
            <>
              <ReportMetrics metrics={reports.metrics} />
              <div className="grid gap-4 xl:grid-cols-2">
                <RevenuePerformanceChart data={reports.trend} />
                <CustomerMovementChart data={reports.trend} />
              </div>
              <PlanPerformance data={reports.planPerformance} />
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
