import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';

import type { SubscriptionRecord, UpdateSubscriptionInput } from '@/entities/subscription/types';
import { subscriptionSchema } from '@/features/subscriptions/lib/subscriptionSchemas';
import type { ApiError } from '@/services/api/httpClient';
import { Button, Field, Input, Select } from '@/shared/ui';

export function SubscriptionForm({
  apiError,
  isSubmitting,
  onCancel,
  onSubmit,
  record,
}: {
  apiError?: ApiError;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (values: UpdateSubscriptionInput) => Promise<void> | void;
  record: SubscriptionRecord;
}) {
  const form = useForm<UpdateSubscriptionInput>({
    defaultValues: {
      plan: record.subscription.plan,
      status: record.subscription.status,
      seats: record.subscription.seats,
    },
    resolver: zodResolver(subscriptionSchema),
  });
  const id = useId();

  useEffect(() => {
    form.clearErrors();
    if (!apiError) return;
    for (const [field, messages] of Object.entries(apiError.details ?? {})) {
      if (['plan', 'status', 'seats'].includes(field) && messages[0]) {
        form.setError(field as keyof UpdateSubscriptionInput, { type: 'server', message: messages[0] });
      }
    }
  }, [apiError, form]);

  return (
    <form className="space-y-5" onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
      {apiError ? <p className="text-sm text-destructive" role="alert">{apiError.message}</p> : null}
      <Field error={form.formState.errors.plan?.message} htmlFor={`${id}-plan`} label="Plan">
        <Select id={`${id}-plan`} invalid={Boolean(form.formState.errors.plan)} {...form.register('plan')}>
          <option value="starter">Starter</option><option value="growth">Growth</option><option value="enterprise">Enterprise</option>
        </Select>
      </Field>
      <Field error={form.formState.errors.status?.message} htmlFor={`${id}-status`} label="Estado">
        <Select id={`${id}-status`} invalid={Boolean(form.formState.errors.status)} {...form.register('status')}>
          <option value="active">Activa</option><option value="trialing">En prueba</option><option value="paused">Pausada</option><option value="canceled">Cancelada</option>
        </Select>
      </Field>
      <Field error={form.formState.errors.seats?.message} htmlFor={`${id}-seats`} label="Asientos">
        <Input id={`${id}-seats`} invalid={Boolean(form.formState.errors.seats)} min={1} max={500} type="number" {...form.register('seats', { valueAsNumber: true })} />
      </Field>
      <div className="flex justify-end gap-3">
        <Button disabled={isSubmitting} onClick={onCancel} type="button" variant="outline">Cancelar</Button>
        <Button disabled={isSubmitting} type="submit">{isSubmitting ? 'Guardando cambios...' : 'Guardar cambios'}</Button>
      </div>
    </form>
  );
}
