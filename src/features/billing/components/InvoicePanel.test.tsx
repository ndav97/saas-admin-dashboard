import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { mockDatabase, resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { InvoicePanel } from './InvoicePanel';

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

function renderPanel(invoiceId = 'inv_1050') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <InvoicePanel invoiceId={invoiceId} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('InvoicePanel', () => {
  it('confirms and registers a pending invoice payment', async () => {
    const user = userEvent.setup();
    renderPanel();

    const dialog = await screen.findByRole('dialog', { name: 'Factura inv_1050' });
    expect(within(dialog).getByText('Lucas Pereira')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));
    expect(within(dialog).getByText(/Confirmar pago de la factura inv_1050/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pago' }));

    expect(await within(dialog).findByText('Pago registrado correctamente.')).toBeInTheDocument();
    expect(within(dialog).getByText('Pagada')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Registrar pago' })).not.toBeInTheDocument();
  });

  it('allows canceling the payment confirmation without mutating', async () => {
    const user = userEvent.setup();
    renderPanel();

    const dialog = await screen.findByRole('dialog', { name: 'Factura inv_1050' });
    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    expect(within(dialog).getByRole('button', { name: 'Registrar pago' })).toBeInTheDocument();
    expect(within(dialog).getByText('Pendiente')).toBeInTheDocument();
  });

  it('reconciles a payment conflict and presents the server message', async () => {
    server.use(
      http.post('*/api/invoices/inv_1050/pay', () => {
        const invoice = mockDatabase.invoices.find((item) => item.id === 'inv_1050');
        if (invoice) invoice.status = 'paid';
        return HttpResponse.json(
          { code: 'INVOICE_ALREADY_PAID', message: 'La factura ya fue pagada.' },
          { status: 409 },
        );
      }),
    );
    const user = userEvent.setup();
    renderPanel();

    const dialog = await screen.findByRole('dialog', { name: 'Factura inv_1050' });
    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar pago' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('La factura ya fue pagada.');
    expect(within(dialog).getByText('Pagada')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Confirmar pago' })).not.toBeInTheDocument();
  });

  it('hides payment actions for paid invoices and handles unknown ids', async () => {
    const { unmount } = renderPanel('inv_1048');
    const paidDialog = await screen.findByRole('dialog', { name: 'Factura inv_1048' });
    expect(within(paidDialog).getByText('Pagada')).toBeInTheDocument();
    expect(within(paidDialog).queryByRole('button', { name: 'Registrar pago' })).not.toBeInTheDocument();
    unmount();

    renderPanel('inv_missing');
    expect(await screen.findByText('Factura no encontrada')).toBeInTheDocument();
  });
});
