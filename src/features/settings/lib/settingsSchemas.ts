import { z } from 'zod';

import type {
  DateFormat,
  InterfaceDensity,
  Timezone,
  UpdateUserProfileInput,
  UserPreferences,
  WeekStart,
} from '@/entities/user/types';

export const timezoneValues = [
  'America/Lima',
  'America/Bogota',
  'America/Mexico_City',
  'America/New_York',
] as const satisfies readonly Timezone[];

export const dateFormatValues = [
  'dd/mm/yyyy',
  'mm/dd/yyyy',
] as const satisfies readonly DateFormat[];
export const weekStartValues = [
  'monday',
  'sunday',
] as const satisfies readonly WeekStart[];
export const interfaceDensityValues = [
  'comfortable',
  'compact',
] as const satisfies readonly InterfaceDensity[];

export const updateUserProfileSchema = z.object({
  name: z.string().trim().min(2, 'Ingresa tu nombre.'),
  email: z.email('Ingresa un email valido.'),
  jobTitle: z.string().trim().min(2, 'Ingresa tu cargo.'),
}) satisfies z.ZodType<UpdateUserProfileInput>;

export const userPreferencesSchema = z.object({
  timezone: z.enum(timezoneValues, 'Selecciona una zona horaria.'),
  dateFormat: z.enum(dateFormatValues, 'Selecciona un formato de fecha.'),
  weekStart: z.enum(weekStartValues, 'Selecciona el inicio de semana.'),
  density: z.enum(interfaceDensityValues, 'Selecciona una densidad.'),
  emailDigest: z.boolean(),
  billingAlerts: z.boolean(),
  productUpdates: z.boolean(),
}) satisfies z.ZodType<UserPreferences>;
