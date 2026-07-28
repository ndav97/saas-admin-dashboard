import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import type { BaseSyntheticEvent } from 'react';
import type { FieldPath, FieldValues, UseFormRegisterReturn, UseFormReturn } from 'react-hook-form';

import type { CreateCustomerInput, Customer } from '@/entities/customer/types';
import {
  createCustomerSchema,
  type CustomerFormValues,
  updateCustomerSchema,
} from '@/features/customers/lib/customerSchemas';
import type { ApiError } from '@/services/api/httpClient';
import { Button, Field, Input, Select } from '@/shared/ui';

type SharedCustomerFormProps = {
  isSubmitting?: boolean;
  apiError?: ApiError;
  onCancel: () => void;
};

type CreateCustomerFormProps = SharedCustomerFormProps & {
  mode: 'create';
  customer?: never;
  onSubmit: (values: CreateCustomerInput) => void | Promise<void>;
};

type EditCustomerFormProps = SharedCustomerFormProps & {
  mode: 'edit';
  customer: Customer;
  onSubmit: (values: CustomerFormValues) => void | Promise<void>;
};

type CustomerFormProps = CreateCustomerFormProps | EditCustomerFormProps;

const createFieldNames: FieldPath<CreateCustomerInput>[] = [
  'name',
  'email',
  'company',
  'plan',
];
const editFieldNames: FieldPath<CustomerFormValues>[] = [...createFieldNames, 'status'];

export function CustomerForm(props: CustomerFormProps) {
  return props.mode === 'create' ? (
    <CreateCustomerForm {...props} />
  ) : (
    <EditCustomerForm {...props} />
  );
}

function CreateCustomerForm({
  apiError,
  isSubmitting = false,
  onCancel,
  onSubmit,
}: CreateCustomerFormProps) {
  const form = useForm<CreateCustomerInput>({
    defaultValues: { name: '', email: '', company: '', plan: 'starter' },
    resolver: zodResolver(createCustomerSchema),
  });
  useApiErrors(form, apiError, createFieldNames);

  return (
    <CustomerFormLayout
      apiError={apiError}
      company={form.register('company')}
      companyError={form.formState.errors.company?.message}
      email={form.register('email')}
      emailError={form.formState.errors.email?.message}
      isSubmitting={isSubmitting}
      mode="create"
      name={form.register('name')}
      nameError={form.formState.errors.name?.message}
      onCancel={onCancel}
      onSubmit={form.handleSubmit(async (values) => onSubmit(values))}
      plan={form.register('plan')}
      planError={form.formState.errors.plan?.message}
    />
  );
}

function EditCustomerForm({
  apiError,
  customer,
  isSubmitting = false,
  onCancel,
  onSubmit,
}: EditCustomerFormProps) {
  const form = useForm<CustomerFormValues>({
    defaultValues: {
      name: customer.name,
      email: customer.email,
      company: customer.company,
      plan: customer.plan,
      status: customer.status,
    },
    resolver: zodResolver(updateCustomerSchema),
  });
  useApiErrors(form, apiError, editFieldNames);

  return (
    <CustomerFormLayout
      apiError={apiError}
      company={form.register('company')}
      companyError={form.formState.errors.company?.message}
      email={form.register('email')}
      emailError={form.formState.errors.email?.message}
      isSubmitting={isSubmitting}
      mode="edit"
      name={form.register('name')}
      nameError={form.formState.errors.name?.message}
      onCancel={onCancel}
      onSubmit={form.handleSubmit(async (values) => onSubmit(values))}
      plan={form.register('plan')}
      planError={form.formState.errors.plan?.message}
      status={form.register('status')}
      statusError={form.formState.errors.status?.message}
    />
  );
}

type CustomerFormLayoutProps = SharedCustomerFormProps & {
  mode: 'create' | 'edit';
  onSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  name: UseFormRegisterReturn<'name'>;
  nameError?: string;
  email: UseFormRegisterReturn<'email'>;
  emailError?: string;
  company: UseFormRegisterReturn<'company'>;
  companyError?: string;
  plan: UseFormRegisterReturn<'plan'>;
  planError?: string;
  status?: UseFormRegisterReturn<'status'>;
  statusError?: string;
};

function CustomerFormLayout({
  apiError,
  company,
  companyError,
  email,
  emailError,
  isSubmitting = false,
  mode,
  name,
  nameError,
  onCancel,
  onSubmit,
  plan,
  planError,
  status,
  statusError,
}: CustomerFormLayoutProps) {
  const formId = useId();
  const nameId = `${formId}-name`;
  const emailId = `${formId}-email`;
  const companyId = `${formId}-company`;
  const planId = `${formId}-plan`;
  const statusId = `${formId}-status`;
  const submitLabel = isSubmitting
    ? mode === 'create'
      ? 'Creando cliente...'
      : 'Guardando cambios...'
    : mode === 'create'
      ? 'Crear cliente'
      : 'Guardar cambios';

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      {apiError ? (
        <p className="text-sm text-destructive" role="alert">
          {apiError.message}
        </p>
      ) : null}

      <Field error={nameError} htmlFor={nameId} label="Nombre">
        <Input autoComplete="name" id={nameId} invalid={Boolean(nameError)} {...name} />
      </Field>
      <Field error={emailError} htmlFor={emailId} label="Email">
        <Input
          autoComplete="email"
          id={emailId}
          invalid={Boolean(emailError)}
          type="email"
          {...email}
        />
      </Field>
      <Field error={companyError} htmlFor={companyId} label="Empresa">
        <Input
          autoComplete="organization"
          id={companyId}
          invalid={Boolean(companyError)}
          {...company}
        />
      </Field>
      <Field error={planError} htmlFor={planId} label="Plan">
        <Select id={planId} invalid={Boolean(planError)} {...plan}>
          <option value="starter">Starter</option>
          <option value="growth">Growth</option>
          <option value="enterprise">Enterprise</option>
        </Select>
      </Field>

      {mode === 'edit' && status ? (
        <Field error={statusError} htmlFor={statusId} label="Estado">
          <Select id={statusId} invalid={Boolean(statusError)} {...status}>
            <option value="active">Activo</option>
            <option value="trial">Prueba</option>
            <option value="canceled">Cancelado</option>
          </Select>
        </Field>
      ) : null}

      <div className="flex justify-end gap-3 pt-1">
        <Button disabled={isSubmitting} onClick={onCancel} type="button" variant="outline">
          Cancelar
        </Button>
        <Button disabled={isSubmitting} type="submit">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function useApiErrors<TValues extends FieldValues>(
  form: UseFormReturn<TValues>,
  apiError: ApiError | undefined,
  fieldNames: FieldPath<TValues>[],
) {
  useEffect(() => {
    form.clearErrors(fieldNames);
    if (!apiError) return;

    for (const [field, messages] of Object.entries(apiError.details ?? {})) {
      if (fieldNames.includes(field as FieldPath<TValues>) && messages[0]) {
        form.setError(field as FieldPath<TValues>, {
          type: 'server',
          message: messages[0],
        });
      }
    }
  }, [apiError, fieldNames, form]);
}
