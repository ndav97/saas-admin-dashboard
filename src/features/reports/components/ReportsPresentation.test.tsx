import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { PlanPerformance, ReportTrendPoint } from '@/entities/report/types';

import { CustomerMovementChart } from './CustomerMovementChart';
import { PlanPerformance as PlanPerformanceTable } from './PlanPerformance';
import { ReportFilters } from './ReportFilters';
import { RevenuePerformanceChart } from './RevenuePerformanceChart';

const trend: ReportTrendPoint[] = [
  {
    month: '2026-06',
    label: 'Jun',
    revenue: 12000,
    target: 15000,
    newCustomers: 14,
    churnedCustomers: 3,
    customerExposure: 96,
  },
  {
    month: '2026-07',
    label: 'Jul',
    revenue: 18000,
    target: 17000,
    newCustomers: 18,
    churnedCustomers: 4,
    customerExposure: 107,
  },
];

const planPerformance: PlanPerformance[] = [
  {
    plan: 'starter',
    customers: 24,
    activeSubscriptions: 20,
    mrr: 3800,
    revenueShare: 18.5,
  },
  {
    plan: 'growth',
    customers: 17,
    activeSubscriptions: 15,
    mrr: 10350,
    revenueShare: 50.4,
  },
];

describe('report presentation components', () => {
  it('summarizes every revenue and target point for assistive technology', () => {
    render(<RevenuePerformanceChart data={trend} />);

    expect(
      screen.getByText(
        /Ultimo periodo: Jul, ingresos.*18[.,]000.*objetivo.*17[.,]000/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: /Jun: ingresos.*12[.,]000.*objetivo.*15[.,]000.*Jul: ingresos.*18[.,]000.*objetivo.*17[.,]000/i,
      }),
    ).toBeInTheDocument();
  });

  it('summarizes every customer movement point for assistive technology', () => {
    render(<CustomerMovementChart data={trend} />);

    expect(
      screen.getByRole('img', {
        name: /Jun: nuevos clientes 14; cancelaciones 3.*Jul: nuevos clientes 18; cancelaciones 4/i,
      }),
    ).toBeInTheDocument();
  });

  it('renders desktop table headings and labeled mobile plan rows', () => {
    render(<PlanPerformanceTable data={planPerformance} />);

    expect(screen.getByRole('columnheader', { name: 'Plan' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Clientes' })).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Suscripciones activas' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'MRR' })).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Participacion' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('listitem', {
        name: /Plan Starter: 24 clientes, 20 suscripciones activas, MRR.*3[.,]800, participacion 18[.,]5%/i,
      }),
    ).toBeInTheDocument();
  });

  it('normalizes period and plan filter callback values', async () => {
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    const onPlanChange = vi.fn();

    render(
      <ReportFilters
        filters={{ period: '6m', plan: 'growth' }}
        onPeriodChange={onPeriodChange}
        onPlanChange={onPlanChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: '3 meses' }));
    await user.selectOptions(screen.getByLabelText('Plan del reporte'), '');

    expect(onPeriodChange).toHaveBeenCalledWith('3m');
    expect(onPlanChange).toHaveBeenCalledWith(undefined);
  });
});
