import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { BillingSummary, InvoiceRecord } from '@/entities/invoice/types';

import { BillingMetrics } from './BillingMetrics';
import { BillingToolbar } from './BillingToolbar';
import { InvoiceList } from './InvoiceList';
import { InvoicePagination } from './InvoicePagination';

const record: InvoiceRecord = {
  invoice: {
    id: 'inv_1050',
    customerId: 'cus_004',
    amount: 690,
    currency: 'USD',
    status: 'pending',
    issuedAt: '2026-07-08T00:00:00.000Z',
    dueAt: '2026-07-29T00:00:00.000Z',
  },
  customer: {
    id: 'cus_004',
    name: 'Lucas Pereira',
    email: 'lucas@altitude.dev',
    company: 'Altitude',
    status: 'active',
    plan: 'growth',
    createdAt: '2026-07-03T11:08:00.000Z',
  },
};

describe('BillingMetrics', () => {
  it('renders the four financial metrics with localized amounts', () => {
    const summary: BillingSummary = {
      collected: 8160,
      outstanding: 1570,
      overdue: 690,
      collectionRate: 83.86,
    };

    render(<BillingMetrics summary={summary} />);

    expect(screen.getByText('Cobrado')).toBeInTheDocument();
    expect(screen.getByText('Por cobrar')).toBeInTheDocument();
    expect(screen.getByText('Vencido')).toBeInTheDocument();
    expect(screen.getByText('Tasa de cobro')).toBeInTheDocument();
    expect(screen.getByText(/8[.,]160/)).toBeInTheDocument();
    expect(screen.getByText('83.86%')).toBeInTheDocument();
  });
});

describe('InvoiceList', () => {
  it('renders desktop and mobile invoice data and exposes detail actions', () => {
    const onSelect = vi.fn();
    render(<InvoiceList onSelect={onSelect} records={[record]} />);

    expect(screen.getAllByText('inv_1050')).toHaveLength(2);
    expect(screen.getAllByText('Lucas Pereira')).toHaveLength(2);
    expect(screen.getAllByText('Altitude')).toHaveLength(2);
    expect(screen.getAllByText(/690/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Pendiente')).toHaveLength(2);

    fireEvent.click(screen.getByRole('row', { name: /inv_1050/ }));
    expect(onSelect).toHaveBeenLastCalledWith('inv_1050');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver factura inv_1050' })[0]);
    expect(onSelect).toHaveBeenCalledTimes(2);

    const mobileRow = screen.getAllByText('inv_1050')[1]?.closest('li');
    expect(mobileRow).not.toHaveAttribute('role');
    fireEvent.click(mobileRow as HTMLElement);
    expect(onSelect).toHaveBeenCalledTimes(3);
  });
});

describe('BillingToolbar', () => {
  it('debounces search, emits status changes, and clears active filters', () => {
    vi.useFakeTimers();
    const onClear = vi.fn();
    const onParamsChange = vi.fn();
    const params = { search: '', page: 1, pageSize: 10 as const };
    const { rerender } = render(
      <BillingToolbar onClear={onClear} onParamsChange={onParamsChange} params={params} />,
    );

    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Buscar facturas' }), {
      target: { value: 'inv_1050' },
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onParamsChange).toHaveBeenCalledWith({ search: 'inv_1050', page: 1 });

    fireEvent.change(screen.getByLabelText('Estado de factura'), { target: { value: 'overdue' } });
    expect(onParamsChange).toHaveBeenCalledWith({ status: 'overdue', page: 1 });

    rerender(
      <BillingToolbar
        onClear={onClear}
        onParamsChange={onParamsChange}
        params={{ ...params, status: 'overdue' }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(onClear).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

describe('InvoicePagination', () => {
  it('enforces boundaries and emits page and size changes', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(
      <InvoicePagination
        meta={{ page: 1, pageSize: 5, total: 7, totalPages: 2 }}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    expect(screen.getByText('1-5 de 7 facturas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pagina anterior' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Pagina siguiente' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    fireEvent.change(screen.getByLabelText('Facturas por pagina'), { target: { value: '20' } });
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });
});
