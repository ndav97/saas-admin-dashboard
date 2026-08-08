import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Button } from './Button';
import { Field } from './Field';
import { Input } from './Input';
import { SegmentedControl } from './SegmentedControl';
import { Switch } from './Switch';

describe('design system primitives', () => {
  it('preserves native button behavior', async () => {
    const user = userEvent.setup();
    let clickCount = 0;

    render(<Button onClick={() => clickCount++}>Guardar</Button>);
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(clickCount).toBe(1);
  });

  it('exposes an invalid input to assistive technology', () => {
    render(<Input aria-label="Correo" invalid />);

    expect(screen.getByRole('textbox', { name: 'Correo' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('keeps field descriptions and associates announced errors', () => {
    render(
      <Field
        description="Usaremos este correo para notificaciones."
        error="El correo ya esta registrado."
        htmlFor="account-email"
        label="Correo"
      >
        <Input id="account-email" invalid />
      </Field>,
    );

    const control = screen.getByRole('textbox', { name: 'Correo' });
    const description = screen.getByText('Usaremos este correo para notificaciones.');
    const error = screen.getByText('El correo ya esta registrado.');

    expect(description).toHaveAttribute('id', 'account-email-description');
    expect(error).toHaveAttribute('id', 'account-email-error');
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(control).toHaveAttribute('aria-describedby', description.id);
    expect(control).toHaveAttribute('aria-errormessage', error.id);
  });

  it('updates the selected segment', async () => {
    const user = userEvent.setup();

    function Example() {
      const [value, setValue] = useState<'week' | 'month'>('week');

      return (
        <SegmentedControl
          ariaLabel="Periodo"
          onChange={setValue}
          options={[
            { label: 'Semana', value: 'week' },
            { label: 'Mes', value: 'month' },
          ]}
          value={value}
        />
      );
    }

    render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Mes' }));

    expect(screen.getByRole('button', { name: 'Mes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('exposes switch state and toggles through native button activation', async () => {
    const user = userEvent.setup();

    function Example() {
      const [checked, setChecked] = useState(true);

      return (
        <Switch
          checked={checked}
          description="Recibe avisos antes del vencimiento."
          label="Alertas de facturacion"
          onCheckedChange={setChecked}
        />
      );
    }

    render(<Example />);

    const control = screen.getByRole('switch', { name: 'Alertas de facturacion' });
    expect(control).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Recibe avisos antes del vencimiento.')).toBeVisible();

    await user.click(control);
    expect(control).toHaveAttribute('aria-checked', 'false');

    control.focus();
    await user.keyboard('[Space]');
    expect(control).toHaveAttribute('aria-checked', 'true');
  });
});
