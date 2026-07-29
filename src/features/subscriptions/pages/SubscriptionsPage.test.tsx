import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { SubscriptionsPage } from './SubscriptionsPage';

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

function renderPage(initialEntry = '/app/subscriptions') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<SubscriptionsPage />} path="/app/subscriptions" />
          <Route element={<SubscriptionsPage />} path="/app/subscriptions/:subscriptionId" />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('SubscriptionsPage', () => {
  it('loads totals and reflects a debounced search in the URL', async () => {
    const user = userEvent.setup();
    renderPage('/app/subscriptions?pageSize=5');

    expect((await screen.findAllByText('Olivia Martin')).length).toBeGreaterThan(0);
    expect(screen.getByText('12 suscripciones registradas')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Buscar suscripciones' }), 'lumina');
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/app/subscriptions?search=lumina&pageSize=5',
      );
    });
    expect((await screen.findAllByText('Mateo Ramirez')).length).toBeGreaterThan(0);
  });

  it('opens a route-backed detail while preserving filters', async () => {
    const user = userEvent.setup();
    renderPage('/app/subscriptions?status=active&pageSize=5');

    await screen.findAllByText('Olivia Martin');
    await user.click(screen.getAllByRole('button', { name: 'Ver suscripcion de Olivia Martin' })[0]);
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/subscriptions/sub_001?status=active&pageSize=5',
    );
    expect(await screen.findByRole('dialog', { name: 'Olivia Martin' })).toBeInTheDocument();
  });

  it('normalizes an out-of-range empty result page back to page one', async () => {
    renderPage('/app/subscriptions?search=missing&page=99');

    expect(await screen.findByText('No encontramos suscripciones')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        /^\/app\/subscriptions\?search=missing$/,
      );
    });
  });

  it('shows a retry when a filtered request fails after previous rows were loaded', async () => {
    const user = userEvent.setup();
    renderPage('/app/subscriptions?pageSize=5');
    await screen.findAllByText('Olivia Martin');
    server.use(
      http.get('*/api/subscriptions', () =>
        HttpResponse.json(
          { code: 'SUBSCRIPTIONS_UNAVAILABLE', message: 'No disponible.' },
          { status: 503 },
        ),
      ),
    );

    await user.type(screen.getByRole('textbox', { name: 'Buscar suscripciones' }), 'lumina');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar las suscripciones',
    );
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('keeps detail navigation in history when the panel closes', async () => {
    const user = userEvent.setup();
    renderPage('/app/subscriptions?status=active&pageSize=5');
    await screen.findAllByText('Olivia Martin');
    await user.click(screen.getAllByRole('button', { name: 'Ver suscripcion de Olivia Martin' })[0]);
    await screen.findByRole('dialog', { name: 'Olivia Martin' });

    await user.click(screen.getByRole('button', { name: 'Cerrar panel' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/app/subscriptions?status=active&pageSize=5');
    await user.click(screen.getByRole('button', { name: 'Historial siguiente' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/app/subscriptions/sub_001?status=active&pageSize=5');
  });

  it('renders the list while its summary is still loading', async () => {
    let releaseSummary: () => void = () => undefined;
    const summaryGate = new Promise<void>((resolve) => { releaseSummary = resolve; });
    server.use(http.get('*/api/subscriptions/summary', async () => {
      await summaryGate;
      return HttpResponse.json({ active: 8, trialing: 2, paused: 0, canceled: 2 });
    }));
    renderPage();

    try {
      expect((await screen.findAllByText('Olivia Martin')).length).toBeGreaterThan(0);
      expect(screen.getByLabelText('Cargando resumen de suscripciones')).toBeInTheDocument();
    } finally {
      releaseSummary();
    }
  });
});
