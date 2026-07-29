import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { handlers } from '@/services/mocks/handlers';
import { resetMockDatabase } from '@/services/mocks/data';

import { DashboardPage } from './DashboardPage';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetMockDatabase();
});
afterAll(() => server.close());

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <DashboardPage />
    </QueryClientProvider>,
  );
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('El CSV no se pudo leer como texto.'));
    });
    reader.addEventListener('error', () => {
      reject(reader.error ?? new Error('No se pudo leer el CSV.'));
    });
    reader.readAsText(blob);
  });
}

describe('DashboardPage', () => {
  it('renders the summary returned by the dashboard API', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Resumen del negocio' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Actualizado:/)).toBeInTheDocument();
    expect(screen.getByText(/9[.,]920/)).toBeInTheDocument();
    expect(screen.getByText('Clientes activos')).toBeInTheDocument();
    expect(screen.getByText('Churn')).toBeInTheDocument();
    expect(screen.getByText('Ingresos pendientes')).toBeInTheDocument();
    expect(await screen.findByText('Ingresos vs. objetivo')).toBeInTheDocument();
    const planDistribution = screen.getByText('Distribucion por plan').closest('section');
    expect(planDistribution).not.toBeNull();
    expect(within(planDistribution as HTMLElement).getByText('Enterprise')).toBeInTheDocument();
    expect(screen.getByText('Olivia Martin')).toBeInTheDocument();
    expect(screen.getByText('Northstar')).toBeInTheDocument();
  });

  it('shows a stable loading state while the request is pending', () => {
    renderDashboard();

    expect(screen.getByLabelText('Cargando dashboard')).toBeInTheDocument();
  });

  it('lets the user retry after the dashboard request fails', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/dashboard', () =>
        HttpResponse.json({ code: 'MOCK_FAILURE', message: 'Request failed' }, { status: 500 }),
      ),
    );

    renderDashboard();

    expect(await screen.findByText(/No se pudo cargar el dashboard/)).toBeInTheDocument();
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText(/9[.,]920/)).toBeInTheDocument();
  });

  it('filters the revenue period and exposes CSV export', async () => {
    const user = userEvent.setup();
    const objectUrlDescriptor = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revokeUrlDescriptor = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    let downloadedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      if (blob instanceof Blob) downloadedBlob = blob;
      return 'blob:dashboard';
    });
    const revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    renderDashboard();

    expect(
      await screen.findByRole('img', {
        name: /Feb: ingresos.*24[.,]600.*objetivo.*25[.,]000/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '3 meses' }));
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }));

    expect(
      screen.getByRole('img', { name: /May: ingresos.*31[.,]800.*objetivo.*31[.,]000/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 meses' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(downloadedBlob).toBeInstanceOf(Blob);
    expect(await readBlob(downloadedBlob as Blob)).toBe(
      'Mes,Ingresos,Objetivo\nMay,31800,31000\nJun,34600,34000\nJul,38200,37000',
    );

    click.mockRestore();
    if (objectUrlDescriptor) Object.defineProperty(URL, 'createObjectURL', objectUrlDescriptor);
    else Reflect.deleteProperty(URL, 'createObjectURL');
    if (revokeUrlDescriptor) Object.defineProperty(URL, 'revokeObjectURL', revokeUrlDescriptor);
    else Reflect.deleteProperty(URL, 'revokeObjectURL');
  });

  it('reflects paused subscriptions and paid invoices in business metrics', async () => {
    await fetch('/api/subscriptions/sub_001', {
      body: JSON.stringify({ plan: 'enterprise', status: 'paused', seats: 50 }),
      headers: { 'Content-Type': 'application/json' },
      method: 'PATCH',
    });
    await fetch('/api/invoices/inv_1052/pay', { method: 'POST' });

    renderDashboard();

    expect(await screen.findByText(/7[.,]430/)).toBeInTheDocument();
    expect(screen.getByText(/880/)).toBeInTheDocument();
  });
});
