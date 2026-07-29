import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { CustomersPage } from './CustomersPage';

const server = setupServer(...handlers);

let showModalDescriptor: PropertyDescriptor | undefined;
let closeDescriptor: PropertyDescriptor | undefined;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

beforeEach(() => {
  showModalDescriptor = Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    'showModal',
  );
  closeDescriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: vi.fn(function showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      }),
    },
    close: {
      configurable: true,
      value: vi.fn(function close(this: HTMLDialogElement) {
        this.removeAttribute('open');
      }),
    },
  });
});

afterEach(() => {
  server.resetHandlers();
  resetMockDatabase();
  vi.restoreAllMocks();

  if (showModalDescriptor) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModalDescriptor);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }

  if (closeDescriptor) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', closeDescriptor);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  }
});

afterAll(() => server.close());

function renderCustomers(initialEntry = '/app/customers') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<CustomersPage />} path="/app/customers" />
          <Route element={<CustomersPage />} path="/app/customers/:customerId" />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div>
      <output data-testid="location">{`${location.pathname}${location.search}`}</output>
      <button onClick={() => void navigate(-1)} type="button">
        Historial anterior
      </button>
      <button onClick={() => void navigate(1)} type="button">
        Historial siguiente
      </button>
    </div>
  );
}

describe('CustomersPage', () => {
  it('reflects a debounced search in the URL and updates the displayed customers', async () => {
    const user = userEvent.setup();
    renderCustomers('/app/customers?pageSize=5');

    expect((await screen.findAllByText('Olivia Martin')).length).toBeGreaterThan(0);
    expect(screen.getByText('12 clientes registrados')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Buscar clientes' }), 'lumina');

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/app/customers?search=lumina&pageSize=5',
      );
    });

    expect((await screen.findAllByText('Mateo Ramirez')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Olivia Martin')).not.toBeInTheDocument();
  });

  it('shows a stable loading state before rendering an empty list', async () => {
    server.use(
      http.get('/api/customers', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json({
          data: [],
          meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
        });
      }),
    );
    renderCustomers();

    expect(screen.getByLabelText('Cargando clientes')).toBeInTheDocument();
    expect(await screen.findByText('Aun no hay clientes')).toBeInTheDocument();
  });

  it('retries a failed list request', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/customers', () =>
        HttpResponse.json({ code: 'MOCK_FAILURE', message: 'Request failed' }, { status: 500 }),
      ),
    );
    renderCustomers();

    expect(await screen.findByText('No se pudieron cargar los clientes')).toBeInTheDocument();
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect((await screen.findAllByText('Olivia Martin')).length).toBeGreaterThan(0);
  });

  it('clears active filters from the no-results state', async () => {
    const user = userEvent.setup();
    renderCustomers('/app/customers?search=missing');

    expect(await screen.findByText('No encontramos clientes')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[1]);

    expect(screen.getByTestId('location')).toHaveTextContent('/app/customers');
    expect((await screen.findAllByText('Olivia Martin')).length).toBeGreaterThan(0);
  });

  it('normalizes an out-of-range page to the last available page', async () => {
    renderCustomers('/app/customers?page=99&pageSize=5');

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/app/customers?page=3&pageSize=5',
      );
    });
    expect((await screen.findAllByText('Camila Vargas')).length).toBeGreaterThan(0);
  });

  it('opens a route-backed customer detail and preserves query params when it closes', async () => {
    const user = userEvent.setup();
    renderCustomers('/app/customers?status=active&pageSize=5');

    await screen.findAllByText('Olivia Martin');
    await user.click(screen.getAllByRole('button', { name: 'Ver detalle de Olivia Martin' })[0]);

    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/customers/cus_001?status=active&pageSize=5',
    );
    expect(await screen.findByRole('dialog', { name: 'Olivia Martin' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Historial anterior' }));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/customers?status=active&pageSize=5',
    );
    await user.click(screen.getByRole('button', { name: 'Historial siguiente' }));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/customers/cus_001?status=active&pageSize=5',
    );

    await user.click(screen.getByRole('button', { name: 'Cerrar panel' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/app/customers?status=active&pageSize=5');
  });

  it('creates a customer, navigates to its detail, and keeps the confirmation visible', async () => {
    const user = userEvent.setup();
    renderCustomers('/app/customers?pageSize=20');

    await screen.findAllByText('Olivia Martin');
    await user.click(screen.getByRole('button', { name: 'Nuevo cliente' }));
    const createDialog = await screen.findByRole('dialog', { name: 'Nuevo cliente' });
    const createForm = within(createDialog);
    await user.type(createForm.getByLabelText('Nombre'), 'Alex Morgan');
    await user.type(createForm.getByLabelText('Email'), 'alex@example.com');
    await user.type(createForm.getByLabelText('Empresa'), 'Example Co');
    await user.selectOptions(createForm.getByLabelText('Plan'), 'growth');
    await user.click(createForm.getByRole('button', { name: 'Crear cliente' }));

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        /^\/app\/customers\/cus_.*\?pageSize=20$/,
      );
    });

    const dialog = await screen.findByRole('dialog', { name: 'Alex Morgan' });
    expect(within(dialog).getByText('Cliente creado correctamente.')).toBeInTheDocument();
    expect((await screen.findAllByText('Alex Morgan')).length).toBeGreaterThan(0);
  });

  it('shows a plan changed through the related subscription', async () => {
    await fetch('/api/subscriptions/sub_001', {
      body: JSON.stringify({ plan: 'starter', status: 'active', seats: 5 }),
      headers: { 'Content-Type': 'application/json' },
      method: 'PATCH',
    });

    renderCustomers('/app/customers?search=northstar');

    await screen.findAllByText('Olivia Martin');
    expect(screen.getAllByText('Starter').length).toBeGreaterThan(0);
  });
});
