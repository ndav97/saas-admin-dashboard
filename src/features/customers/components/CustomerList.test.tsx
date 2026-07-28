import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Customer } from '@/entities/customer/types';

import { CustomerList } from './CustomerList';
import { CustomerPagination } from './CustomerPagination';
import { CustomerToolbar } from './CustomerToolbar';

const customers: Customer[] = [
  {
    id: 'customer-1',
    name: 'Ana Torres',
    email: 'ana@acme.test',
    company: 'Acme Studio',
    status: 'active',
    plan: 'growth',
    createdAt: '2026-07-01T00:00:00.000Z',
  },
];

describe('CustomerList', () => {
  it('renders the customer name and plan in desktop and mobile representations', () => {
    render(<CustomerList customers={customers} onSelect={vi.fn()} />);

    expect(screen.getAllByText('Ana Torres')).toHaveLength(2);
    expect(screen.getAllByText('Growth')).toHaveLength(2);
    expect(screen.getAllByText('AT')).toHaveLength(2);
    expect(screen.getAllByText(/01.*jul.*2026/i)).toHaveLength(2);
  });

  it('emits the customer id when a detail button is clicked', () => {
    const onSelect = vi.fn();

    render(<CustomerList customers={customers} onSelect={onSelect} />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Ver detalle de Ana Torres' })[0]);

    expect(onSelect).toHaveBeenCalledWith('customer-1');
  });

  it('opens the customer detail when the desktop row is clicked', () => {
    const onSelect = vi.fn();

    render(<CustomerList customers={customers} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('row', { name: /Ana Torres/ }));

    expect(onSelect).toHaveBeenCalledWith('customer-1');
  });
});

describe('CustomerPagination', () => {
  it('renders the current range and emits the next page', () => {
    const onPageChange = vi.fn();

    render(
      <CustomerPagination
        meta={{ page: 1, pageSize: 5, total: 12, totalPages: 3 }}
        onPageChange={onPageChange}
        onPageSizeChange={vi.fn()}
      />,
    );

    expect(screen.getByText('1-5 de 12 clientes')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pagina siguiente' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('disables pagination boundaries and emits numeric page sizes', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const { rerender } = render(
      <CustomerPagination
        meta={{ page: 1, pageSize: 5, total: 12, totalPages: 3 }}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    expect(screen.getByRole('button', { name: 'Pagina anterior' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Clientes por pagina'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Clientes por pagina'), { target: { value: '20' } });
    expect(onPageSizeChange).toHaveBeenNthCalledWith(1, 10);
    expect(onPageSizeChange).toHaveBeenNthCalledWith(2, 20);

    rerender(
      <CustomerPagination
        meta={{ page: 3, pageSize: 5, total: 12, totalPages: 3 }}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    expect(screen.getByRole('button', { name: 'Pagina siguiente' })).toBeDisabled();
  });

  it('does not announce an invalid page count for an empty result', () => {
    render(
      <CustomerPagination
        meta={{ page: 1, pageSize: 10, total: 0, totalPages: 0 }}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />,
    );

    expect(screen.getByText('0-0 de 0 clientes')).toBeInTheDocument();
    expect(screen.queryByText('1 de 0')).not.toBeInTheDocument();
  });
});

describe('CustomerToolbar', () => {
  it('only shows the clear action while a filter is active', () => {
    const params = { search: '', page: 1, pageSize: 10 as const };
    const { rerender } = render(
      <CustomerToolbar params={params} onClear={vi.fn()} onParamsChange={vi.fn()} />,
    );

    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();

    rerender(
      <CustomerToolbar
        params={{ ...params, status: 'active' }}
        onClear={vi.fn()}
        onParamsChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).toBeInTheDocument();
  });

  it('cancels a pending search when URL params replace the search value', () => {
    vi.useFakeTimers();
    const onParamsChange = vi.fn();
    const params = { search: '', page: 1, pageSize: 10 as const };
    const { rerender } = render(
      <CustomerToolbar params={params} onClear={vi.fn()} onParamsChange={onParamsChange} />,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Buscar clientes' }), {
      target: { value: 'anterior' },
    });
    rerender(
      <CustomerToolbar
        params={{ ...params, search: 'actual' }}
        onClear={vi.fn()}
        onParamsChange={onParamsChange}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.getByRole('textbox', { name: 'Buscar clientes' })).toHaveValue('actual');
    expect(onParamsChange).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
