import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api/httpClient';
import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { CustomerForm } from './CustomerForm';
import { CustomerPanel } from './CustomerPanel';

const server = setupServer(...handlers);

let showModalDescriptor: PropertyDescriptor | undefined;
let closeDescriptor: PropertyDescriptor | undefined;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

beforeEach(() => {
  showModalDescriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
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

function renderPanel(panel: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(<QueryClientProvider client={queryClient}>{panel}</QueryClientProvider>);
}

describe('CustomerForm', () => {
  it('shows localized validation errors and prevents an empty create submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<CustomerForm mode="create" onCancel={vi.fn()} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Crear cliente' }));

    expect(await screen.findAllByText('Ingresa al menos 2 caracteres.')).toHaveLength(2);
    expect(screen.getByText('Ingresa un email valido.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('maps API validation details to the matching field and displays the general error', async () => {
    const apiError = new ApiError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos del cliente.',
      details: { email: ['El email ya esta registrado.'] },
    });

    render(
      <CustomerForm mode="create" apiError={apiError} onCancel={vi.fn()} onSubmit={vi.fn()} />,
    );

    expect(await screen.findByText('El email ya esta registrado.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa los datos del cliente.');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('clears server field errors when the API error is removed', async () => {
    const apiError = new ApiError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos del cliente.',
      details: { email: ['El email ya esta registrado.'] },
    });
    const { rerender } = render(
      <CustomerForm mode="create" apiError={apiError} onCancel={vi.fn()} onSubmit={vi.fn()} />,
    );

    expect(await screen.findByText('El email ya esta registrado.')).toBeInTheDocument();
    rerender(<CustomerForm mode="create" onCancel={vi.fn()} onSubmit={vi.fn()} />);

    expect(screen.queryByText('El email ya esta registrado.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
  });

  it('submits create values without an internal status field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CustomerForm mode="create" onCancel={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Nombre'), 'Alex Morgan');
    await user.type(screen.getByLabelText('Email'), 'alex@example.com');
    await user.type(screen.getByLabelText('Empresa'), 'Example Co');
    await user.selectOptions(screen.getByLabelText('Plan'), 'growth');
    await user.click(screen.getByRole('button', { name: 'Crear cliente' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      company: 'Example Co',
      plan: 'growth',
    });
  });
});

describe('CustomerPanel', () => {
  it('updates a loaded customer and returns to its detail with a success message', async () => {
    const user = userEvent.setup();

    renderPanel(<CustomerPanel customerId="cus_001" mode="detail" onClose={vi.fn()} onCreated={vi.fn()} />);

    expect(await screen.findByRole('heading', { name: 'Olivia Martin' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    await user.clear(screen.getByLabelText('Empresa'));
    await user.type(screen.getByLabelText('Empresa'), 'Northstar Labs');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Cliente actualizado correctamente.')).toBeInTheDocument();
    expect(screen.getByText('Northstar Labs')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
  });

  it('reports the created customer id after a successful creation', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();

    renderPanel(<CustomerPanel mode="create" onClose={vi.fn()} onCreated={onCreated} />);

    await user.type(screen.getByLabelText('Nombre'), 'Alex Morgan');
    await user.type(screen.getByLabelText('Email'), 'alex@example.com');
    await user.type(screen.getByLabelText('Empresa'), 'Example Co');
    await user.selectOptions(screen.getByLabelText('Plan'), 'growth');
    await user.click(screen.getByRole('button', { name: 'Crear cliente' }));

    expect(await screen.findByRole('dialog', { name: 'Nuevo cliente' })).toBeInTheDocument();
    expect(onCreated).toHaveBeenCalledWith(expect.stringMatching(/^cus_/));
  });

  it('shows an invalid selection state instead of loading forever without a detail id', () => {
    renderPanel(
      // @ts-expect-error Detail mode requires a customer ID.
      <CustomerPanel mode="detail" onClose={vi.fn()} onCreated={vi.fn()} />,
    );

    expect(screen.getByText('No se pudo cargar el cliente')).toBeInTheDocument();
    expect(screen.queryByLabelText('Cargando cliente')).not.toBeInTheDocument();
  });

  it('does not restore a failed edit error after canceling and reopening the form', async () => {
    const user = userEvent.setup();
    server.use(
      http.patch('/api/customers/:customerId', () =>
        HttpResponse.json(
          { code: 'UPDATE_FAILED', message: 'No se pudieron guardar los cambios.' },
          { status: 500 },
        ),
      ),
    );
    renderPanel(
      <CustomerPanel customerId="cus_001" mode="detail" onClose={vi.fn()} onCreated={vi.fn()} />,
    );

    await screen.findByRole('heading', { name: 'Olivia Martin' });
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron guardar los cambios.',
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
