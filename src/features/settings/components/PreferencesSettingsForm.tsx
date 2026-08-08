import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { FieldPath } from 'react-hook-form';

import type { UserPreferences } from '@/entities/user/types';
import { userPreferencesSchema } from '@/features/settings/lib/settingsSchemas';
import type { ApiError } from '@/services/api/httpClient';
import {
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  SegmentedControl,
  Select,
  Switch,
} from '@/shared/ui';

type PreferencesSettingsFormProps = {
  preferences: UserPreferences;
  onSubmit: (values: UserPreferences) => void | Promise<void>;
  isPending?: boolean;
  apiError?: ApiError;
};

const preferenceFieldNames: FieldPath<UserPreferences>[] = [
  'timezone',
  'dateFormat',
  'weekStart',
  'density',
  'emailDigest',
  'billingAlerts',
  'productUpdates',
];

export function PreferencesSettingsForm({
  apiError,
  isPending = false,
  onSubmit,
  preferences,
}: PreferencesSettingsFormProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const densityId = `${id}-density`;
  const {
    billingAlerts,
    dateFormat,
    density,
    emailDigest,
    productUpdates,
    timezone,
    weekStart,
  } = preferences;
  const preferenceSnapshot = useMemo<UserPreferences>(
    () => ({
      billingAlerts,
      dateFormat,
      density,
      emailDigest,
      productUpdates,
      timezone,
      weekStart,
    }),
    [
      billingAlerts,
      dateFormat,
      density,
      emailDigest,
      productUpdates,
      timezone,
      weekStart,
    ],
  );
  const form = useForm<UserPreferences>({
    defaultValues: preferenceSnapshot,
    resolver: zodResolver(userPreferencesSchema),
  });
  const { clearErrors, getFieldState, reset, setError } = form;

  useEffect(() => {
    reset(preferenceSnapshot);
  }, [preferenceSnapshot, reset]);

  useEffect(() => {
    for (const field of preferenceFieldNames) {
      if (getFieldState(field).error?.type === 'server') {
        clearErrors(field);
      }
    }

    if (!apiError) return;

    for (const [field, messages] of Object.entries(apiError.details ?? {})) {
      if (
        preferenceFieldNames.includes(field as FieldPath<UserPreferences>) &&
        messages[0]
      ) {
        setError(field as FieldPath<UserPreferences>, {
          message: messages[0],
          type: 'server',
        });
      }
    }
  }, [apiError, clearErrors, getFieldState, setError]);

  const errors = form.formState.errors;

  return (
    <Card aria-labelledby={titleId}>
      <form
        onSubmit={(event) => {
          void form.handleSubmit(onSubmit)(event);
        }}
      >
        <CardHeader>
          <CardTitle id={titleId}>Preferencias</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {apiError ? (
            <p className="text-sm text-destructive" role="alert">
              {apiError.message}
            </p>
          ) : null}

          <div className="grid gap-5 md:grid-cols-3">
            <Field
              error={errors.timezone?.message}
              htmlFor={`${id}-timezone`}
              label="Zona horaria"
            >
              <Select
                disabled={isPending}
                id={`${id}-timezone`}
                invalid={Boolean(errors.timezone)}
                {...form.register('timezone')}
              >
                <option value="America/Lima">America/Lima</option>
                <option value="America/Bogota">America/Bogota</option>
                <option value="America/Mexico_City">America/Mexico City</option>
                <option value="America/New_York">America/New York</option>
              </Select>
            </Field>
            <Field
              error={errors.dateFormat?.message}
              htmlFor={`${id}-date-format`}
              label="Formato de fecha"
            >
              <Select
                disabled={isPending}
                id={`${id}-date-format`}
                invalid={Boolean(errors.dateFormat)}
                {...form.register('dateFormat')}
              >
                <option value="dd/mm/yyyy">DD/MM/YYYY</option>
                <option value="mm/dd/yyyy">MM/DD/YYYY</option>
              </Select>
            </Field>
            <Field
              error={errors.weekStart?.message}
              htmlFor={`${id}-week-start`}
              label="Inicio de semana"
            >
              <Select
                disabled={isPending}
                id={`${id}-week-start`}
                invalid={Boolean(errors.weekStart)}
                {...form.register('weekStart')}
              >
                <option value="monday">Lunes</option>
                <option value="sunday">Domingo</option>
              </Select>
            </Field>
          </div>

          <div className="border-t border-border pt-5">
            <p className="text-sm font-medium text-foreground">Densidad de interfaz</p>
            <Controller
              control={form.control}
              name="density"
              render={({ field }) => (
                <SegmentedControl
                  aria-errormessage={
                    errors.density?.message ? `${densityId}-error` : undefined
                  }
                  aria-invalid={Boolean(errors.density) || undefined}
                  ariaLabel="Densidad de interfaz"
                  className="mt-3"
                  disabled={isPending}
                  id={densityId}
                  onChange={field.onChange}
                  options={[
                    { label: 'Comoda', value: 'comfortable' },
                    { label: 'Compacta', value: 'compact' },
                  ]}
                  value={field.value}
                />
              )}
            />
            {errors.density?.message ? (
              <p
                aria-atomic="true"
                aria-live="polite"
                className="mt-1.5 text-xs text-destructive"
                id={`${densityId}-error`}
              >
                {errors.density.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-5 border-t border-border pt-5">
            <PreferenceSwitch
              control={form.control}
              description="Recibe un resumen periodico de actividad."
              disabled={isPending}
              error={errors.emailDigest?.message}
              id={`${id}-email-digest`}
              label="Resumen por email"
              name="emailDigest"
            />
            <PreferenceSwitch
              control={form.control}
              description="Recibe avisos antes del vencimiento."
              disabled={isPending}
              error={errors.billingAlerts?.message}
              id={`${id}-billing-alerts`}
              label="Alertas de facturacion"
              name="billingAlerts"
            />
            <PreferenceSwitch
              control={form.control}
              description="Recibe novedades sobre cambios del producto."
              disabled={isPending}
              error={errors.productUpdates?.message}
              id={`${id}-product-updates`}
              label="Novedades del producto"
              name="productUpdates"
            />
          </div>
        </CardContent>
        <CardFooter className="flex-col items-stretch sm:flex-row sm:items-center sm:justify-end">
          <Button
            disabled={isPending}
            onClick={() => reset(preferenceSnapshot)}
            type="button"
            variant="outline"
          >
            Restablecer
          </Button>
          <Button disabled={isPending} type="submit">
            {isPending ? 'Guardando preferencias...' : 'Guardar preferencias'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

type PreferenceSwitchProps = {
  control: ReturnType<typeof useForm<UserPreferences>>['control'];
  description: string;
  disabled: boolean;
  error?: string;
  id: string;
  label: string;
  name: 'emailDigest' | 'billingAlerts' | 'productUpdates';
};

function PreferenceSwitch({
  control,
  description,
  disabled,
  error,
  id,
  label,
  name,
}: PreferenceSwitchProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Switch
          checked={field.value}
          description={description}
          disabled={disabled}
          error={error}
          id={id}
          label={label}
          onCheckedChange={field.onChange}
        />
      )}
    />
  );
}
