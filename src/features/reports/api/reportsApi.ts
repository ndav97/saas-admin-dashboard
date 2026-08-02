import type { ReportFilters, ReportsSummary } from '@/entities/report/types';
import { toReportSearchParams } from '@/features/reports/lib/reportParams';
import { apiEndpoints } from '@/services/api/endpoints';
import { apiRequest } from '@/services/api/httpClient';

export function getReports(filters: ReportFilters): Promise<ReportsSummary> {
  const query = toReportSearchParams(filters).toString();

  return apiRequest<ReportsSummary>(
    query ? `${apiEndpoints.reports}?${query}` : apiEndpoints.reports,
  );
}
