import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Drawer } from './Drawer';

describe('Drawer', () => {
  let showModalDescriptor: PropertyDescriptor | undefined;
  let closeDescriptor: PropertyDescriptor | undefined;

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

  it('exposes an open dialog with its accessible name', () => {
    render(
      <Drawer open onOpenChange={vi.fn()} title="Detalle del cliente">
        Contenido
      </Drawer>,
    );

    expect(screen.getByRole('dialog', { name: 'Detalle del cliente' })).toBeInTheDocument();
  });

  it('notifies the parent when its close button is pressed', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    render(
      <Drawer open onOpenChange={onOpenChange} title="Detalle del cliente">
        Contenido
      </Drawer>,
    );
    await user.click(screen.getByRole('button', { name: 'Cerrar panel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('notifies the parent when the dialog is cancelled', () => {
    const onOpenChange = vi.fn();

    render(
      <Drawer open onOpenChange={onOpenChange} title="Detalle del cliente">
        Contenido
      </Drawer>,
    );
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes from a backdrop click but not from content clicks', () => {
    const onOpenChange = vi.fn();

    render(
      <Drawer open onOpenChange={onOpenChange} title="Detalle del cliente">
        <button type="button">Contenido</button>
      </Drawer>,
    );
    const dialog = screen.getByRole('dialog');

    fireEvent.click(screen.getByRole('button', { name: 'Contenido' }));
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.click(dialog);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
