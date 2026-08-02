import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { ReportFilters } from '@/entities/report/types';
import { getReports } from '@/features/reports/api/reportsApi';

export const reportsKeys = {
  all: ['reports'] as const,
  summary: (filters: ReportFilters) => ['reports', 'summary', filters] as const,
};

export function useReports(filters: ReportFilters) {
  return useQuery({
    queryKey: reportsKeys.summary(filters),
    queryFn: () => getReports(filters),
    placeholderData: keepPreviousData,
  });
}
