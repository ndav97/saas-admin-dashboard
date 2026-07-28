import { apiEndpoints } from '@/services/api/endpoints';
import { apiRequest } from '@/services/api/httpClient';
import type { DashboardSummary } from '@/services/api/types';

export function getDashboardSummary(): Promise<DashboardSummary> {
  return apiRequest<DashboardSummary>(apiEndpoints.dashboard);
}
