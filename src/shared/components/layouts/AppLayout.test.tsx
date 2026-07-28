import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AppLayout } from './AppLayout';

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/app/dashboard']}>
      <Routes>
        <Route element={<AppLayout />} path="/app">
          <Route element={<p>Contenido principal</p>} path="dashboard" />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  it('opens and closes the mobile navigation', async () => {
    const user = userEvent.setup();
    renderLayout();

    await user.click(screen.getByRole('button', { name: 'Abrir navegacion' }));
    expect(screen.getByRole('dialog', { name: 'Navegacion movil' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Navegacion movil' })).not.toBeInTheDocument();
  });

  it('focuses global search with the slash shortcut', async () => {
    const user = userEvent.setup();
    renderLayout();

    await user.keyboard('/');
    expect(screen.getByRole('searchbox', { name: 'Buscar en el dashboard' })).toHaveFocus();
  });
});
