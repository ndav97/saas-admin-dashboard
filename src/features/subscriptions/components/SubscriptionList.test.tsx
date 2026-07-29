import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { SubscriptionRecord, SubscriptionSummary } from '@/entities/subscription/types';

import { SubscriptionList } from './SubscriptionList';
import { SubscriptionMetrics } from './SubscriptionMetrics';
import { SubscriptionPagination } from './SubscriptionPagination';
import { SubscriptionToolbar } from './SubscriptionToolbar';

const record: SubscriptionRecord = {
  subscription: {
    id: 'sub_001',
    customerId: 'cus_001',
    plan: 'enterprise',
    status: 'active',
    seats: 50,
    renewsAt: '2026-08-28T00:00:00.000Z',
  },
  customer: {
    id: 'cus_001',
    name: 'Olivia Martin',
    email: 'olivia@northstar.io',
    company: 'Northstar',
    status: 'active',
    plan: 'enterprise',
    createdAt: '2026-07-18T14:22:00.000Z',
  },
};

describe('SubscriptionMetrics', () => {
  it('renders every subscription state count', () => {
    const summary: SubscriptionSummary = { active: 8, trialing: 2, paused: 1, canceled: 2 };

    render(<SubscriptionMetrics summary={summary} />);

    expect(screen.getByText('Activas')).toBeInTheDocument();
    expect(screen.getByText('En prueba')).toBeInTheDocument();
    expect(screen.getByText('Pausadas')).toBeInTheDocument();
    expect(screen.getByText('Canceladas')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
  });
});

describe('SubscriptionList', () => {
  it('renders desktop and mobile records and selects from row or action', () => {
    const onSelect = vi.fn();
    render(<SubscriptionList records={[record]} onSelect={onSelect} />);

    expect(screen.getAllByText('Olivia Martin')).toHaveLength(2);
    expect(screen.getAllByText('Enterprise')).toHaveLength(2);
    expect(screen.getAllByText('Activa')).toHaveLength(2);
    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('50 asientos')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('row', { name: /Olivia Martin/ }));
    expect(onSelect).toHaveBeenLastCalledWith('sub_001');

    fireEvent.click(screen.getAllByRole('button', { name: 'Ver suscripcion de Olivia Martin' })[0]);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('opens records from mobile rows and keyboard-operable desktop rows', () => {
    const onSelect = vi.fn();
    render(<SubscriptionList records={[record]} onSelect={onSelect} />);

    fireEvent.keyDown(screen.getByRole('row', { name: /Olivia Martin/ }), { key: 'Enter' });
    expect(onSelect).toHaveBeenLastCalledWith('sub_001');
    const mobileRow = screen.getByText('50 asientos').closest('li');
    expect(mobileRow).not.toHaveAttribute('role');
    fireEvent.click(mobileRow as HTMLElement);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });
});

describe('SubscriptionToolbar', () => {
  it('debounces search and only exposes clear while filters are active', () => {
    vi.useFakeTimers();
    const onParamsChange = vi.fn();
    const params = { search: '', page: 1, pageSize: 10 as const };
    const { rerender } = render(
      <SubscriptionToolbar params={params} onClear={vi.fn()} onParamsChange={onParamsChange} />,
    );

    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Buscar suscripciones' }), {
      target: { value: 'northstar' },
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onParamsChange).toHaveBeenCalledWith({ search: 'northstar', page: 1 });

    rerender(
      <SubscriptionToolbar
        params={{ ...params, status: 'paused' }}
        onClear={vi.fn()}
        onParamsChange={onParamsChange}
      />,
    );
    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('uses the latest change handler and cancels pending search when clearing', () => {
    vi.useFakeTimers();
    const firstHandler = vi.fn();
    const latestHandler = vi.fn();
    const onClear = vi.fn();
    const params = { search: '', page: 1, pageSize: 10 as const };
    const { rerender } = render(
      <SubscriptionToolbar params={params} onClear={onClear} onParamsChange={firstHandler} />,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Buscar suscripciones' }), {
      target: { value: 'northstar' },
    });
    rerender(
      <SubscriptionToolbar
        params={{ ...params, status: 'active' }}
        onClear={onClear}
        onParamsChange={latestHandler}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(firstHandler).not.toHaveBeenCalled();
    expect(latestHandler).toHaveBeenCalledWith({ search: 'northstar', page: 1 });

    fireEvent.change(screen.getByRole('textbox', { name: 'Buscar suscripciones' }), {
      target: { value: 'lumina' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(latestHandler).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox', { name: 'Buscar suscripciones' })).toHaveValue('');
    expect(onClear).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

describe('SubscriptionPagination', () => {
  it('enforces boundaries and emits page size changes', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(
      <SubscriptionPagination
        meta={{ page: 1, pageSize: 5, total: 12, totalPages: 3 }}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    expect(screen.getByText('1-5 de 12 suscripciones')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pagina anterior' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Pagina siguiente' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    fireEvent.change(screen.getByLabelText('Suscripciones por pagina'), { target: { value: '20' } });
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });
});
