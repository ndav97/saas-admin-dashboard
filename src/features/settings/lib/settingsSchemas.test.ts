import { describe, expect, it } from 'vitest';

import {
  dateFormatValues,
  interfaceDensityValues,
  timezoneValues,
  updateUserProfileSchema,
  userPreferencesSchema,
  weekStartValues,
} from './settingsSchemas';

describe('settings schemas', () => {
  it('trims profile values before returning them', () => {
    expect(
      updateUserProfileSchema.parse({
        name: '  Natalia Silva  ',
        email: 'natalia@nimbus.app',
        jobTitle: '  Head of Operations ',
      }),
    ).toEqual({
      name: 'Natalia Silva',
      email: 'natalia@nimbus.app',
      jobTitle: 'Head of Operations',
    });
  });

  it('rejects an invalid profile email', () => {
    expect(() =>
      updateUserProfileSchema.parse({
        name: 'Natalia Silva',
        email: 'invalid',
        jobTitle: 'Head of Operations',
      }),
    ).toThrow('Ingresa un email valido.');
  });

  it('requires a job title in the profile', () => {
    expect(() =>
      updateUserProfileSchema.parse({
        name: 'Natalia Silva',
        email: 'natalia@nimbus.app',
        jobTitle: '',
      }),
    ).toThrow('Ingresa tu cargo.');
  });

  it('accepts every preference enum value', () => {
    const basePreferences = {
      timezone: timezoneValues[0],
      dateFormat: dateFormatValues[0],
      weekStart: weekStartValues[0],
      density: interfaceDensityValues[0],
      emailDigest: true,
      billingAlerts: true,
      productUpdates: false,
    };

    for (const timezone of timezoneValues) {
      expect(userPreferencesSchema.parse({ ...basePreferences, timezone }).timezone).toBe(
        timezone,
      );
    }

    for (const dateFormat of dateFormatValues) {
      expect(
        userPreferencesSchema.parse({ ...basePreferences, dateFormat }).dateFormat,
      ).toBe(dateFormat);
    }

    for (const weekStart of weekStartValues) {
      expect(
        userPreferencesSchema.parse({ ...basePreferences, weekStart }).weekStart,
      ).toBe(weekStart);
    }

    for (const density of interfaceDensityValues) {
      expect(userPreferencesSchema.parse({ ...basePreferences, density }).density).toBe(
        density,
      );
    }
  });

  it('rejects partial preference payloads', () => {
    expect(() => userPreferencesSchema.parse({ timezone: 'UTC' })).toThrow();
  });
});
