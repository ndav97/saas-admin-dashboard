import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { SubscriptionPanel } from './SubscriptionPanel';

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

function renderPanel(subscriptionId = 'sub_001') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <SubscriptionPanel onClose={vi.fn()} subscriptionId={subscriptionId} />
    </QueryClientProvider>,
  );
}

describe('SubscriptionPanel', () => {
  it('loads detail, edits the subscription, and confirms the update', async () => {
    const user = userEvent.setup();
    renderPanel();

    const dialog = await screen.findByRole('dialog', { name: 'Olivia Martin' });
    expect(within(dialog).getByText('Northstar')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Editar suscripcion' }));
    await user.selectOptions(within(dialog).getByLabelText('Estado'), 'paused');
    await user.clear(within(dialog).getByLabelText('Asientos'));
    await user.type(within(dialog).getByLabelText('Asientos'), '25');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    expect(await within(dialog).findByText('Suscripcion actualizada correctamente.')).toBeInTheDocument();
    expect(within(dialog).getByText('Pausada')).toBeInTheDocument();
    expect(within(dialog).getByText('25')).toBeInTheDocument();
  });

  it('shows a not-found state for an unknown subscription', async () => {
    renderPanel('sub_missing');

    expect(await screen.findByText('Suscripcion no encontrada')).toBeInTheDocument();
  });

  it('maps API field errors without clearing entered values', async () => {
    server.use(
      http.patch('*/api/subscriptions/sub_001', () =>
        HttpResponse.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Revisa los datos ingresados.',
            details: { seats: ['La capacidad ya no esta disponible.'] },
          },
          { status: 422 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderPanel();

    const dialog = await screen.findByRole('dialog', { name: 'Olivia Martin' });
    await user.click(within(dialog).getByRole('button', { name: 'Editar suscripcion' }));
    const seats = within(dialog).getByLabelText('Asientos');
    await user.clear(seats);
    await user.type(seats, '25');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Revisa los datos ingresados.');
    expect(within(dialog).getByText('La capacidad ya no esta disponible.')).toBeInTheDocument();
    expect(seats).toHaveValue(25);
  });
});
