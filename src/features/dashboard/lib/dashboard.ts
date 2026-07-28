import type { RevenuePoint } from '@/services/api/types';

export type DashboardPeriod = '3m' | '6m' | 'all';

export function filterRevenueByPeriod(
  points: RevenuePoint[],
  period: DashboardPeriod,
): RevenuePoint[] {
  if (period === 'all') return points;
  return points.slice(period === '3m' ? -3 : -6);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(value / 100);
}

export function formatUpdatedAt(timestamp: number): string {
  const value = new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(timestamp);

  return `Actualizado: ${value}`;
}

export function buildDashboardCsv(points: RevenuePoint[]): string {
  return [
    'Mes,Ingresos,Objetivo',
    ...points.map((point) => `${point.month},${point.revenue},${point.target}`),
  ].join('\n');
}

export function downloadDashboardCsv(points: RevenuePoint[], date = new Date()): void {
  const blob = new Blob([buildDashboardCsv(points)], { type: 'text/csv;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = objectUrl;
  link.download = `nimbus-dashboard-${date.toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
