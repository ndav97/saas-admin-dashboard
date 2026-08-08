import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { UserPreferences, UserProfile } from '@/entities/user/types';
import { ApiError } from '@/services/api/httpClient';

import { AppearanceSettings } from './AppearanceSettings';
import { PreferencesSettingsForm } from './PreferencesSettingsForm';
import { ProfileSettingsForm } from './ProfileSettingsForm';
import { SettingsError, SettingsSkeleton } from './SettingsStates';
import { ThemeProvider } from '../theme/ThemeProvider';

const profile: UserProfile = {
  id: 'usr_001',
  name: 'Natalia Silva',
  email: 'natalia@nimbus.app',
  jobTitle: 'Head of Operations',
  role: 'admin',
};

const preferences: UserPreferences = {
  timezone: 'America/Lima',
  dateFormat: 'dd/mm/yyyy',
  weekStart: 'monday',
  density: 'comfortable',
  emailDigest: true,
  billingAlerts: true,
  productUpdates: false,
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('ProfileSettingsForm', () => {
  it('resets drafts to the latest server snapshot', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ProfileSettingsForm onSubmit={vi.fn()} profile={profile} />,
    );

    const name = screen.getByRole('textbox', { name: 'Nombre' });
    await user.clear(name);
    await user.type(name, 'Natalia Vega');
    await user.click(screen.getByRole('button', { name: 'Restablecer' }));
    expect(name).toHaveValue('Natalia Silva');

    const updatedProfile = { ...profile, name: 'Natalia Rojas' };
    rerender(<ProfileSettingsForm onSubmit={vi.fn()} profile={updatedProfile} />);
    expect(name).toHaveValue('Natalia Rojas');

    await user.clear(name);
    await user.type(name, 'Borrador');
    await user.click(screen.getByRole('button', { name: 'Restablecer' }));
    expect(name).toHaveValue('Natalia Rojas');
  });

  it('validates fields before submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ProfileSettingsForm onSubmit={onSubmit} profile={profile} />);

    const name = screen.getByRole('textbox', { name: 'Nombre' });
    await user.clear(name);
    await user.type(name, 'N');
    await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));

    const error = await screen.findByText('Ingresa tu nombre.');
    expect(error).toHaveAttribute('id', `${name.id}-error`);
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(name).toHaveAttribute('aria-errormessage', error.id);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('maps API details without discarding the current draft', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { rerender } = render(
      <ProfileSettingsForm onSubmit={onSubmit} profile={profile} />,
    );

    const email = screen.getByRole('textbox', { name: 'Email' });
    await user.clear(email);
    await user.type(email, 'natalia@new.example');

    const apiError = new ApiError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa los datos del perfil.',
      details: { email: ['El email ya esta registrado.'] },
    });
    rerender(
      <ProfileSettingsForm apiError={apiError} onSubmit={onSubmit} profile={profile} />,
    );

    expect(email).toHaveValue('natalia@new.example');
    const fieldError = await screen.findByText('El email ya esta registrado.');
    expect(fieldError).toHaveAttribute('id', `${email.id}-error`);
    expect(fieldError).toHaveAttribute('aria-live', 'polite');
    expect(email).toHaveAttribute('aria-errormessage', fieldError.id);
    expect(screen.getByText('Revisa los datos del perfil.')).toHaveAttribute(
      'role',
      'alert',
    );
  });

  it('exposes the pending profile action label', () => {
    render(<ProfileSettingsForm isPending onSubmit={vi.fn()} profile={profile} />);

    expect(screen.getByRole('button', { name: 'Guardando perfil...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Restablecer' })).toBeDisabled();
  });
});

describe('PreferencesSettingsForm', () => {
  it('renders three semantic notification switches and resets every draft value', async () => {
    const user = userEvent.setup();
    render(<PreferencesSettingsForm onSubmit={vi.fn()} preferences={preferences} />);

    const digest = screen.getByRole('switch', { name: 'Resumen por email' });
    const billing = screen.getByRole('switch', { name: 'Alertas de facturacion' });
    const updates = screen.getByRole('switch', { name: 'Novedades del producto' });
    expect(digest).toHaveAttribute('aria-checked', 'true');
    expect(billing).toHaveAttribute('aria-checked', 'true');
    expect(updates).toHaveAttribute('aria-checked', 'false');

    await user.selectOptions(screen.getByLabelText('Zona horaria'), 'America/Bogota');
    await user.click(digest);
    await user.click(screen.getByRole('button', { name: 'Compacta' }));
    await user.click(screen.getByRole('button', { name: 'Restablecer' }));

    expect(screen.getByLabelText('Zona horaria')).toHaveValue('America/Lima');
    expect(digest).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: 'Comoda' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('maps API details while preserving preference drafts', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <PreferencesSettingsForm onSubmit={vi.fn()} preferences={preferences} />,
    );

    await user.selectOptions(screen.getByLabelText('Zona horaria'), 'America/Bogota');
    const apiError = new ApiError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa tus preferencias.',
      details: { timezone: ['La zona horaria no esta disponible.'] },
    });
    rerender(
      <PreferencesSettingsForm
        apiError={apiError}
        onSubmit={vi.fn()}
        preferences={preferences}
      />,
    );

    expect(screen.getByLabelText('Zona horaria')).toHaveValue('America/Bogota');
    const timezone = screen.getByLabelText('Zona horaria');
    const fieldError = await screen.findByText('La zona horaria no esta disponible.');
    expect(fieldError).toHaveAttribute('id', `${timezone.id}-error`);
    expect(fieldError).toHaveAttribute('aria-live', 'polite');
    expect(timezone).toHaveAttribute('aria-errormessage', fieldError.id);
    expect(screen.getByText('Revisa tus preferencias.')).toHaveAttribute(
      'role',
      'alert',
    );
  });

  it('associates and announces non-native preference control errors', async () => {
    const apiError = new ApiError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Revisa tus preferencias.',
      details: {
        density: ['La densidad no esta disponible.'],
        billingAlerts: ['Las alertas de facturacion no estan disponibles.'],
      },
    });

    render(
      <PreferencesSettingsForm
        apiError={apiError}
        onSubmit={vi.fn()}
        preferences={preferences}
      />,
    );

    const density = screen.getByRole('group', { name: 'Densidad de interfaz' });
    const densityError = await screen.findByText('La densidad no esta disponible.');
    expect(densityError).toHaveAttribute('id', `${density.id}-error`);
    expect(densityError).toHaveAttribute('aria-live', 'polite');
    expect(density).toHaveAttribute('aria-invalid', 'true');
    expect(density).toHaveAttribute('aria-errormessage', densityError.id);

    const billingAlerts = screen.getByRole('switch', {
      name: 'Alertas de facturacion',
    });
    const billingDescription = screen.getByText(
      'Recibe avisos antes del vencimiento.',
    );
    const billingError = await screen.findByText(
      'Las alertas de facturacion no estan disponibles.',
    );
    expect(billingDescription).toHaveAttribute(
      'id',
      `${billingAlerts.id}-description`,
    );
    expect(billingError).toHaveAttribute('id', `${billingAlerts.id}-error`);
    expect(billingError).toHaveAttribute('aria-live', 'polite');
    expect(billingAlerts).toHaveAttribute('aria-describedby', billingDescription.id);
    expect(billingAlerts).toHaveAttribute('aria-invalid', 'true');
    expect(billingAlerts).toHaveAttribute('aria-errormessage', billingError.id);
  });

  it('disables every preferences action while pending', async () => {
    const user = userEvent.setup();
    render(
      <PreferencesSettingsForm isPending onSubmit={vi.fn()} preferences={preferences} />,
    );

    const comfortableDensity = screen.getByRole('button', { name: 'Comoda' });
    const compactDensity = screen.getByRole('button', { name: 'Compacta' });

    expect.soft(comfortableDensity).toBeDisabled();
    expect.soft(compactDensity).toBeDisabled();
    await user.click(compactDensity);
    expect.soft(comfortableDensity).toHaveAttribute('aria-pressed', 'true');
    expect.soft(compactDensity).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByRole('button', { name: 'Guardando preferencias...' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Restablecer' })).toBeDisabled();
  });
});

describe('Settings form action layout', () => {
  it.each([
    [
      'Profile',
      () => <ProfileSettingsForm onSubmit={vi.fn()} profile={profile} />,
      'Guardar perfil',
    ],
    [
      'Preferences',
      () => (
        <PreferencesSettingsForm onSubmit={vi.fn()} preferences={preferences} />
      ),
      'Guardar preferencias',
    ],
  ])('stacks %s actions on narrow screens', (_section, createForm, submitLabel) => {
    render(createForm());

    const footer = screen.getByRole('button', { name: submitLabel }).parentElement;

    expect(footer).toHaveClass(
      'flex-col',
      'items-stretch',
      'sm:flex-row',
      'sm:items-center',
      'sm:justify-end',
    );
  });
});

describe('AppearanceSettings', () => {
  it('uses the segmented theme control and reports the resolved theme', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'matchMedia',
      vi.fn(
        () =>
          ({
            matches: true,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList,
      ),
    );

    render(
      <ThemeProvider>
        <AppearanceSettings />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button', { name: 'Sistema' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Tema aplicado: Oscuro')).toHaveAttribute(
      'aria-live',
      'polite',
    );

    await user.click(screen.getByRole('button', { name: 'Claro' }));
    expect(screen.getByRole('button', { name: 'Claro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Tema aplicado: Claro')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });
});

describe('Settings states', () => {
  it('keeps stable dimensions for the server-backed settings skeleton sections', () => {
    render(<SettingsSkeleton />);

    const loadingState = screen.getByRole('status', { name: 'Cargando configuracion' });
    const sections = within(loadingState).getAllByTestId('settings-skeleton-section');
    expect(sections).toHaveLength(2);
    expect(sections.every((section) => /(?:^|\s)h-/.test(section.className))).toBe(true);
  });

  it('exposes the retry action from the settings error state', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<SettingsError onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cargar la configuracion',
    );
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
