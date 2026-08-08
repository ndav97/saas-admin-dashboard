import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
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

import type {
  UpdateUserProfileInput,
  UserPreferences,
  UserSettings,
} from '@/entities/user/types';
import { router } from '@/app/router/router';
import { ThemeProvider } from '@/features/settings/theme/ThemeProvider';
import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

import { SettingsPage } from './SettingsPage';

const settingsFixture: UserSettings = {
  profile: {
    id: 'usr_001',
    name: 'Natalia Silva',
    email: 'natalia@nimbus.app',
    jobTitle: 'Head of Operations',
    role: 'admin',
  },
  preferences: {
    timezone: 'America/Lima',
    dateFormat: 'dd/mm/yyyy',
    weekStart: 'monday',
    density: 'comfortable',
    emailDigest: true,
    billingAlerts: true,
    productUpdates: false,
  },
  updatedAt: '2026-08-08T12:00:00.000Z',
};

const server = setupServer(...handlers);

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SettingsPage />
      </ThemeProvider>
    </QueryClientProvider>,
  );

  return { ...view, queryClient };
}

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

describe('SettingsPage', () => {
  it('keeps Appearance interactive while Profile and Preferences are loading', async () => {
    let releaseSettings: () => void = () => undefined;
    const settingsGate = new Promise<void>((resolve) => {
      releaseSettings = resolve;
    });
    server.use(
      http.get('*/api/settings', async () => {
        await settingsGate;
        return HttpResponse.json(settingsFixture);
      }),
    );

    renderPage();

    try {
      expect(screen.getByRole('heading', { name: 'Apariencia' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Oscuro' })).toBeEnabled();
      expect(
        screen.getByRole('status', { name: 'Cargando configuracion' }),
      ).toBeInTheDocument();
      expect(screen.getAllByTestId('settings-skeleton-section')).toHaveLength(2);
      expect(screen.queryByRole('textbox', { name: 'Nombre' })).not.toBeInTheDocument();
    } finally {
      releaseSettings();
    }

    expect(await screen.findByRole('textbox', { name: 'Nombre' })).toHaveValue(
      'Natalia Silva',
    );
  });

  it('renders loaded profile and preference snapshots and applies their density', async () => {
    renderPage();

    expect(await screen.findByRole('textbox', { name: 'Nombre' })).toHaveValue(
      'Natalia Silva',
    );
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue(
      'natalia@nimbus.app',
    );
    expect(screen.getByRole('combobox', { name: 'Zona horaria' })).toHaveValue(
      'America/Lima',
    );
    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute('data-density', 'comfortable');
    });
  });

  it('retries an initial Settings failure without blocking Appearance', async () => {
    let settingsRequests = 0;
    server.use(
      http.get('*/api/settings', () => {
        settingsRequests += 1;
        return settingsRequests === 1
          ? HttpResponse.json(
              { code: 'SETTINGS_UNAVAILABLE', message: 'Settings unavailable.' },
              { status: 500 },
            )
          : HttpResponse.json(settingsFixture);
      }),
    );
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar la configuracion',
    );
    expect(screen.getByRole('button', { name: 'Oscuro' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('textbox', { name: 'Nombre' })).toHaveValue(
      'Natalia Silva',
    );
    expect(settingsRequests).toBe(2);
  });

  it('changes and persists Theme when the Settings API is unavailable', async () => {
    server.use(
      http.get('*/api/settings', () =>
        HttpResponse.json(
          { code: 'SETTINGS_UNAVAILABLE', message: 'Settings unavailable.' },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Oscuro' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('nimbus-theme')).toBe('dark');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('stops invalid profile values before they reach the API', async () => {
    let profileRequests = 0;
    server.use(
      http.patch('*/api/settings/profile', () => {
        profileRequests += 1;
        return HttpResponse.json(settingsFixture);
      }),
    );
    const user = userEvent.setup();
    renderPage();
    const nameInput = await screen.findByRole('textbox', { name: 'Nombre' });

    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));

    expect(await screen.findByText('Ingresa tu nombre.')).toBeInTheDocument();
    expect(profileRequests).toBe(0);
  });

  it('preserves the profile draft when the server rejects it', async () => {
    server.use(
      http.patch('*/api/settings/profile', () =>
        HttpResponse.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Revisa los datos del perfil.',
            details: { name: ['Ese nombre no esta disponible.'] },
          },
          { status: 422 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderPage();
    const nameInput = await screen.findByRole('textbox', { name: 'Nombre' });

    await user.clear(nameInput);
    await user.type(nameInput, 'Natalia Draft');
    await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));

    expect(await screen.findByText('Ese nombre no esta disponible.')).toBeInTheDocument();
    expect(screen.getByText('Revisa los datos del perfil.')).toHaveAttribute(
      'role',
      'alert',
    );
    expect(nameInput).toHaveValue('Natalia Draft');
  });

  it('saves Preferences, applies the returned density, and leaves it active after unmount', async () => {
    const user = userEvent.setup();
    const { unmount } = renderPage();
    await screen.findByRole('textbox', { name: 'Nombre' });

    await user.click(screen.getByRole('button', { name: 'Compacta' }));
    expect(document.documentElement).toHaveAttribute('data-density', 'comfortable');
    await user.click(screen.getByRole('button', { name: 'Guardar preferencias' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preferencias actualizadas',
    );
    expect(document.documentElement).toHaveAttribute('data-density', 'compact');

    unmount();
    expect(document.documentElement).toHaveAttribute('data-density', 'compact');
  });

  it('locks controls during a rejected Preferences save and preserves its draft', async () => {
    let markRequestStarted: () => void = () => undefined;
    let releaseRequest: () => void = () => undefined;
    const requestStarted = new Promise<void>((resolve) => {
      markRequestStarted = resolve;
    });
    const requestGate = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    let submittedPreferences: UserPreferences | undefined;

    server.use(
      http.patch('*/api/settings/preferences', async ({ request }) => {
        submittedPreferences = (await request.json()) as UserPreferences;
        markRequestStarted();
        await requestGate;

        return HttpResponse.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Revisa tus preferencias.',
            details: { timezone: ['La zona horaria no esta disponible.'] },
          },
          { status: 422 },
        );
      }),
    );
    const user = userEvent.setup();
    const { queryClient } = renderPage();
    await screen.findByRole('textbox', { name: 'Nombre' });

    const preferencesSection = screen
      .getByRole('heading', { name: 'Preferencias' })
      .closest('section');
    expect(preferencesSection).not.toBeNull();
    const preferencesUi = within(preferencesSection as HTMLElement);
    const timezone = preferencesUi.getByRole('combobox', { name: 'Zona horaria' });
    const digest = preferencesUi.getByRole('switch', { name: 'Resumen por email' });
    await user.selectOptions(timezone, 'America/Bogota');
    await user.click(digest);
    await user.click(preferencesUi.getByRole('button', { name: 'Compacta' }));
    await user.click(
      preferencesUi.getByRole('button', { name: 'Guardar preferencias' }),
    );

    try {
      await requestStarted;
      expect(submittedPreferences).toMatchObject({
        timezone: 'America/Bogota',
        density: 'compact',
        emailDigest: false,
      });
      expect(timezone).toBeDisabled();
      expect(digest).toBeDisabled();
      expect(preferencesUi.getByRole('button', { name: 'Compacta' })).toBeDisabled();
      expect(
        preferencesUi.getByRole('button', { name: 'Restablecer' }),
      ).toBeDisabled();
      expect(
        preferencesUi.getByRole('button', { name: 'Guardando preferencias...' }),
      ).toBeDisabled();
    } finally {
      releaseRequest();
    }

    const summaryError = await preferencesUi.findByText('Revisa tus preferencias.');
    const fieldError = await preferencesUi.findByText(
      'La zona horaria no esta disponible.',
    );
    expect(summaryError).toHaveAttribute('role', 'alert');
    expect(fieldError).toHaveAttribute('aria-live', 'polite');
    expect(timezone).toHaveAttribute('aria-errormessage', fieldError.id);
    expect(timezone).toHaveValue('America/Bogota');
    expect(digest).toHaveAttribute('aria-checked', 'false');
    expect(preferencesUi.getByRole('button', { name: 'Compacta' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(queryClient.getQueryData<UserSettings>(['settings'])).toEqual(
      settingsFixture,
    );
    expect(document.documentElement).toHaveAttribute('data-density', 'comfortable');
    expect(
      screen.queryByText('Preferencias actualizadas'),
    ).not.toBeInTheDocument();
  });

  it('serializes profile and preference mutations before replacing shared snapshots', async () => {
    let releaseProfile: () => void = () => undefined;
    const profileGate = new Promise<void>((resolve) => {
      releaseProfile = resolve;
    });
    const requestOrder: string[] = [];
    let serverSettings = structuredClone(settingsFixture);

    server.use(
      http.patch('*/api/settings/profile', async ({ request }) => {
        const input = (await request.json()) as UpdateUserProfileInput;
        requestOrder.push('profile:start');
        serverSettings = {
          ...serverSettings,
          profile: { ...serverSettings.profile, ...input },
          updatedAt: '2026-08-08T12:01:00.000Z',
        };
        const responseSnapshot = structuredClone(serverSettings);

        await profileGate;
        requestOrder.push('profile:resolve');
        return HttpResponse.json(responseSnapshot);
      }),
      http.patch('*/api/settings/preferences', async ({ request }) => {
        const input = (await request.json()) as UserPreferences;
        requestOrder.push('preferences:start');
        serverSettings = {
          ...serverSettings,
          preferences: input,
          updatedAt: '2026-08-08T12:02:00.000Z',
        };
        requestOrder.push('preferences:resolve');
        return HttpResponse.json(structuredClone(serverSettings));
      }),
    );
    const user = userEvent.setup();
    const { queryClient } = renderPage();
    const nameInput = await screen.findByRole('textbox', { name: 'Nombre' });

    await user.clear(nameInput);
    await user.type(nameInput, 'Natalia Serial');
    await user.click(screen.getByRole('button', { name: 'Compacta' }));
    await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));
    await user.click(screen.getByRole('button', { name: 'Guardar preferencias' }));

    try {
      await waitFor(() => expect(requestOrder).toContain('profile:start'));
      expect(requestOrder).toEqual(['profile:start']);
    } finally {
      releaseProfile();
    }

    expect(await screen.findByText('Perfil actualizado')).toHaveAttribute(
      'role',
      'status',
    );
    expect(await screen.findByText('Preferencias actualizadas')).toHaveAttribute(
      'role',
      'status',
    );
    expect(requestOrder).toEqual([
      'profile:start',
      'profile:resolve',
      'preferences:start',
      'preferences:resolve',
    ]);
    expect(queryClient.getQueryData<UserSettings>(['settings'])).toMatchObject({
      profile: { name: 'Natalia Serial' },
      preferences: { density: 'compact' },
    });
    expect(nameInput).toHaveValue('Natalia Serial');
    expect(screen.getByRole('button', { name: 'Compacta' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.documentElement).toHaveAttribute('data-density', 'compact');
  });

  it('does not let an older Settings refetch replace a newer preference snapshot', async () => {
    let settingsRequests = 0;
    let releaseStaleSettings: () => void = () => undefined;
    let markStaleRequestStarted: () => void = () => undefined;
    const staleSettingsGate = new Promise<void>((resolve) => {
      releaseStaleSettings = resolve;
    });
    const staleRequestStarted = new Promise<void>((resolve) => {
      markStaleRequestStarted = resolve;
    });
    server.use(
      http.get('*/api/settings', async () => {
        settingsRequests += 1;
        const responseSnapshot = structuredClone(settingsFixture);
        if (settingsRequests > 1) {
          markStaleRequestStarted();
          await staleSettingsGate;
        }
        return HttpResponse.json(responseSnapshot);
      }),
    );
    const user = userEvent.setup();
    const { queryClient } = renderPage();
    await screen.findByRole('textbox', { name: 'Nombre' });

    const staleRefetch = queryClient.refetchQueries({ queryKey: ['settings'] });
    await staleRequestStarted;
    await user.click(screen.getByRole('button', { name: 'Compacta' }));
    await user.click(screen.getByRole('button', { name: 'Guardar preferencias' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preferencias actualizadas',
    );

    releaseStaleSettings();
    await staleRefetch;

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute('data-density', 'compact');
      expect(screen.getByRole('button', { name: 'Compacta' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  it('registers Settings as a lazy application route', () => {
    const appRoute = router.routes.find((route) => route.path === '/app');
    const settingsRoute = appRoute?.children?.find((route) => route.path === 'settings');

    expect(settingsRoute?.lazy).toEqual(expect.any(Function));
    expect(settingsRoute?.element).toBeUndefined();
  });
});
