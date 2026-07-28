import { describe, expect, it, vi } from 'vitest';

import type { RevenuePoint } from '@/services/api/types';

import {
  buildDashboardCsv,
  downloadDashboardCsv,
  filterRevenueByPeriod,
  formatCurrency,
  formatPercent,
  formatUpdatedAt,
} from './dashboard';

const revenue: RevenuePoint[] = [
  { month: 'Feb', revenue: 24600, target: 25000 },
  { month: 'Mar', revenue: 27100, target: 27000 },
  { month: 'Abr', revenue: 29400, target: 29000 },
  { month: 'May', revenue: 31800, target: 31000 },
  { month: 'Jun', revenue: 34600, target: 34000 },
  { month: 'Jul', revenue: 38200, target: 37000 },
];

describe('dashboard utilities', () => {
  it('returns the requested trailing revenue period', () => {
    expect(filterRevenueByPeriod(revenue, '3m')).toEqual(revenue.slice(-3));
    expect(filterRevenueByPeriod(revenue, '6m')).toEqual(revenue);
    expect(filterRevenueByPeriod(revenue, 'all')).toEqual(revenue);
  });

  it('formats dashboard values for the configured locale', () => {
    expect(formatCurrency(9920)).toMatch(/9[.,]920/);
    expect(formatPercent(16.7)).toMatch(/16[.,]7/);
    expect(formatUpdatedAt(new Date('2026-07-28T13:30:00Z').getTime())).toMatch(
      /Actualizado:.*28.*jul.*2026/i,
    );
  });

  it('serializes the visible revenue points as CSV', () => {
    expect(buildDashboardCsv(revenue.slice(-3))).toBe(
      'Mes,Ingresos,Objetivo\nMay,31800,31000\nJun,34600,34000\nJul,38200,37000',
    );
  });

  it('downloads the visible revenue points with a dated filename', () => {
    const objectUrlDescriptor = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revokeUrlDescriptor = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    const createObjectURL = vi.fn(() => 'blob:dashboard');
    const revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    try {
      downloadDashboardCsv(revenue.slice(-3), new Date('2026-07-28T12:00:00Z'));

      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(click).toHaveBeenCalledOnce();
      expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe(
        'nimbus-dashboard-2026-07-28.csv',
      );
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:dashboard');
    } finally {
      click.mockRestore();
      if (objectUrlDescriptor) Object.defineProperty(URL, 'createObjectURL', objectUrlDescriptor);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revokeUrlDescriptor) Object.defineProperty(URL, 'revokeObjectURL', revokeUrlDescriptor);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });
});
