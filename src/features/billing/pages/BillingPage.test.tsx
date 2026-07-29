import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { mockDatabase, resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { BillingPage } from './BillingPage';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
});
afterEach(() => {
  server.resetHandlers();
  resetMockDatabase();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return <div><output data-testid="location">{`${location.pathname}${location.search}`}</output><button onClick={() => void navigate(-1)} type="button">Historial anterior</button><button onClick={() => void navigate(1)} type="button">Historial siguiente</button></div>;
}

function renderPage(initialEntry = '/app/billing') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<BillingPage />} path="/app/billing" />
          <Route element={<BillingPage />} path="/app/billing/:invoiceId" />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('BillingPage', () => {
  it('loads metrics and reflects debounced search and filters in the URL', async () => {
    const user = userEvent.setup();
    renderPage('/app/billing?pageSize=5');

    expect((await screen.findAllByText('inv_1048')).length).toBeGreaterThan(0);
    expect(screen.getByText('7 facturas registradas')).toBeInTheDocument();
    expect(screen.getByText('Tasa de cobro')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Buscar facturas' }), 'inv_1050');
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/app/billing?search=inv_1050&pageSize=5',
      );
    });
    expect((await screen.findAllByText('Lucas Pereira')).length).toBeGreaterThan(0);
    await user.selectOptions(screen.getByLabelText('Estado de factura'), 'pending');
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/billing?search=inv_1050&status=pending&pageSize=5',
    );
  });

  it('opens route-backed detail while preserving filters', async () => {
    const user = userEvent.setup();
    renderPage('/app/billing?status=pending&pageSize=5');

    await screen.findAllByText('inv_1050');
    await user.click(screen.getAllByRole('button', { name: 'Ver factura inv_1050' })[0]);
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/billing/inv_1050?status=pending&pageSize=5',
    );
    expect(await screen.findByRole('dialog', { name: 'Factura inv_1050' })).toBeInTheDocument();
  });

  it('updates invoice detail and financial metrics after payment', async () => {
    const user = userEvent.setup();
    renderPage('/app/billing/inv_1052');

    const dialog = await screen.findByRole('dialog', { name: 'Factura inv_1052' });
    const overdueBefore = (await screen.findByText('Vencido')).parentElement;
    expect(overdueBefore).not.toBeNull();
    const previousValue = overdueBefore?.textContent;
    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pago' }));

    expect(await within(dialog).findByText('Pago registrado correctamente.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Vencido').parentElement?.textContent).not.toBe(previousValue));
  });

  it('normalizes an out-of-range page and clears a no-results search', async () => {
    const user = userEvent.setup();
    renderPage('/app/billing?search=missing&page=99');

    expect(await screen.findByText('No encontramos facturas')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/app\/billing\?search=missing$/));
    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[1]);
    expect((await screen.findAllByText('inv_1048')).length).toBeGreaterThan(0);
  });

  it('keeps detail navigation in history when the panel closes', async () => {
    const user = userEvent.setup();
    renderPage('/app/billing?status=pending&pageSize=5');
    await screen.findAllByText('inv_1050');
    await user.click(screen.getAllByRole('button', { name: 'Ver factura inv_1050' })[0]);
    await screen.findByRole('dialog', { name: 'Factura inv_1050' });

    await user.click(screen.getByRole('button', { name: 'Cerrar panel' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/app/billing?status=pending&pageSize=5');
    await user.click(screen.getByRole('button', { name: 'Historial siguiente' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/app/billing/inv_1050?status=pending&pageSize=5');
  });

  it('renders invoices while the financial summary is still loading', async () => {
    let releaseSummary: () => void = () => undefined;
    const summaryGate = new Promise<void>((resolve) => { releaseSummary = resolve; });
    server.use(http.get('*/api/billing/summary', async () => {
      await summaryGate;
      return HttpResponse.json({ collected: 8160, outstanding: 1570, overdue: 690, collectionRate: 83.86 });
    }));
    renderPage();

    try {
      expect((await screen.findAllByText('inv_1048')).length).toBeGreaterThan(0);
      expect(screen.getByLabelText('Cargando resumen de facturacion')).toBeInTheDocument();
    } finally {
      releaseSummary();
    }
  });

  it('reconciles billing metrics when payment returns a conflict', async () => {
    server.use(http.post('*/api/invoices/inv_1052/pay', () => {
      const invoice = mockDatabase.invoices.find((item) => item.id === 'inv_1052');
      if (invoice) invoice.status = 'paid';
      return HttpResponse.json(
        { code: 'INVOICE_ALREADY_PAID', message: 'La factura ya fue pagada.' },
        { status: 409 },
      );
    }));
    const user = userEvent.setup();
    renderPage('/app/billing/inv_1052');

    const dialog = await screen.findByRole('dialog', { name: 'Factura inv_1052' });
    const overdueMetric = (await screen.findByText('Vencido')).parentElement;
    const previousValue = overdueMetric?.textContent;
    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pago' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('La factura ya fue pagada.');
    expect(within(dialog).getByText('Pagada')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Vencido').parentElement?.textContent).not.toBe(previousValue));
  });
});
