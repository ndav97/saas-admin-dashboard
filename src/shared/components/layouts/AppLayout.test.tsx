import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import type { UserSettings } from '@/entities/user/types';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { ThemeProvider } from '@/features/settings/theme/ThemeProvider';
import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { AppLayout } from './AppLayout';

const server = setupServer(...handlers);

const remoteSettings: UserSettings = {
  profile: {
    id: 'usr_002',
    name: 'Mariana Costa',
    email: 'mariana@nimbus.app',
    jobTitle: 'Operations Manager',
    role: 'manager',
  },
  preferences: {
    timezone: 'America/Bogota',
    dateFormat: 'dd/mm/yyyy',
    weekStart: 'monday',
    density: 'comfortable',
    emailDigest: true,
    billingAlerts: true,
    productUpdates: false,
  },
  updatedAt: '2026-08-08T13:00:00.000Z',
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockDatabase();
  localStorage.clear();
  document.documentElement.removeAttribute('data-density');
  vi.unstubAllGlobals();
});

afterAll(() => server.close());

function renderLayout(initialEntry = '/app/dashboard') {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  });

  const view = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route element={<AppLayout />} path="/app">
              <Route element={<p>Contenido principal</p>} path="dashboard" />
              <Route element={<SettingsPage />} path="settings" />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );

  return { ...view, queryClient };
}

function getAppHeader() {
  const appHeader = screen.getByRole('search').closest('header');
  expect(appHeader).not.toBeNull();

  return appHeader as HTMLElement;
}

describe('AppLayout', () => {
  it('opens and closes the mobile navigation', async () => {
    const user = userEvent.setup();
    renderLayout();

    await user.click(screen.getByRole('button', { name: 'Abrir navegacion' }));
    expect(screen.getByRole('dialog', { name: 'Navegacion movil' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('dialog', { name: 'Navegacion movil' }),
    ).not.toBeInTheDocument();
  });

  it('focuses global search with the slash shortcut', async () => {
    const user = userEvent.setup();
    renderLayout();

    await user.keyboard('/');
    expect(
      screen.getByRole('searchbox', { name: 'Buscar en el dashboard' }),
    ).toHaveFocus();
  });

  it('uses the Natalia fallback until the shared Settings query resolves', async () => {
    let releaseSettings: () => void = () => undefined;
    const settingsGate = new Promise<void>((resolve) => {
      releaseSettings = resolve;
    });
    server.use(
      http.get('*/api/settings', async () => {
        await settingsGate;
        return HttpResponse.json(remoteSettings);
      }),
    );
    renderLayout();
    const appHeader = getAppHeader();

    expect(within(appHeader).getAllByText('Natalia Silva')).toHaveLength(2);
    releaseSettings();

    expect(await within(appHeader).findAllByText('Mariana Costa')).toHaveLength(2);
    expect(within(appHeader).getAllByText('Manager')).toHaveLength(2);
  });

  it('keeps the fallback identity after the initial Settings query fails', async () => {
    server.use(
      http.get('*/api/settings', () =>
        HttpResponse.json(
          { code: 'SETTINGS_UNAVAILABLE', message: 'Settings unavailable.' },
          { status: 500 },
        ),
      ),
    );
    const { queryClient } = renderLayout();
    const appHeader = getAppHeader();

    await waitFor(() => {
      expect(queryClient.getQueryState(['settings'])?.status).toBe('error');
    });

    expect(within(appHeader).getAllByText('Natalia Silva')).toHaveLength(2);
    expect(within(appHeader).getAllByText('Administradora')).toHaveLength(2);
  });

  it('updates the Header from the profile mutation snapshot without another GET', async () => {
    let settingsRequests = 0;
    server.use(
      http.get('*/api/settings', () => {
        settingsRequests += 1;
        return HttpResponse.json({
          ...remoteSettings,
          profile: {
            ...remoteSettings.profile,
            id: 'usr_001',
            name: 'Natalia Silva',
            email: 'natalia@nimbus.app',
            jobTitle: 'Head of Operations',
            role: 'admin',
          },
        });
      }),
    );
    const user = userEvent.setup();
    renderLayout('/app/settings');
    const nameInput = await screen.findByRole('textbox', { name: 'Nombre' });
    const appHeader = getAppHeader();

    await user.clear(nameInput);
    await user.type(nameInput, 'Natalia Vega');
    await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Perfil actualizado');
    expect(within(appHeader).getAllByText('Natalia Vega')).toHaveLength(2);
    expect(settingsRequests).toBe(1);
  });
});
