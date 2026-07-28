import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Button } from './Button';
import { Input } from './Input';
import { SegmentedControl } from './SegmentedControl';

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
});
