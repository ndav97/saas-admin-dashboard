import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { UserSettings } from '@/entities/user/types';

import { getSettings, updatePreferences, updateProfile } from './settingsApi';

const settings: UserSettings = {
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

const server = setupServer(
  http.get('/api/settings', () => HttpResponse.json(settings)),
  http.patch('/api/settings/profile', async ({ request }) => {
    expect(await request.json()).toEqual({
      name: 'Nati Silva',
      email: 'nati@nimbus.app',
      jobTitle: 'COO',
    });

    return HttpResponse.json({
      ...settings,
      profile: {
        ...settings.profile,
        name: 'Nati Silva',
        email: 'nati@nimbus.app',
        jobTitle: 'COO',
      },
    });
  }),
  http.patch('/api/settings/preferences', async ({ request }) => {
    expect(await request.json()).toEqual({
      timezone: 'America/Bogota',
      dateFormat: 'mm/dd/yyyy',
      weekStart: 'sunday',
      density: 'compact',
      emailDigest: false,
      billingAlerts: false,
      productUpdates: true,
    });

    return HttpResponse.json({
      ...settings,
      preferences: {
        timezone: 'America/Bogota',
        dateFormat: 'mm/dd/yyyy',
        weekStart: 'sunday',
        density: 'compact',
        emailDigest: false,
        billingAlerts: false,
        productUpdates: true,
      },
    });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('settingsApi', () => {
  it('gets the current settings snapshot', async () => {
    await expect(getSettings()).resolves.toEqual(settings);
  });

  it('updates the profile with the supplied input', async () => {
    await expect(
      updateProfile({ name: 'Nati Silva', email: 'nati@nimbus.app', jobTitle: 'COO' }),
    ).resolves.toMatchObject({
      profile: { id: 'usr_001', name: 'Nati Silva', email: 'nati@nimbus.app', jobTitle: 'COO' },
    });
  });

  it('replaces preferences with the supplied input', async () => {
    await expect(
      updatePreferences({
        timezone: 'America/Bogota',
        dateFormat: 'mm/dd/yyyy',
        weekStart: 'sunday',
        density: 'compact',
        emailDigest: false,
        billingAlerts: false,
        productUpdates: true,
      }),
    ).resolves.toMatchObject({
      preferences: { timezone: 'America/Bogota', density: 'compact', productUpdates: true },
    });
  });
});
