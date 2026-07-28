import { useEffect, useState } from 'react';

import type { CreateCustomerInput, Customer } from '@/entities/customer/types';
import { useCreateCustomer, useCustomer, useUpdateCustomer } from '@/features/customers/hooks/useCustomers';
import {
  customerPlanLabel,
  customerStatusPresentation,
  formatCustomerDate,
} from '@/features/customers/lib/customerPresentation';
import type { CustomerFormValues } from '@/features/customers/lib/customerSchemas';
import { ApiError } from '@/services/api/httpClient';
import { Badge, Button, Drawer, Skeleton } from '@/shared/ui';

import { CustomerForm } from './CustomerForm';

type SharedCustomerPanelProps = {
  onClose: () => void;
  onCreated: (customerId: string) => void;
  successMessage?: string;
};

type CustomerPanelProps = SharedCustomerPanelProps &
  ({ mode: 'create'; customerId?: never } | { mode: 'detail'; customerId: string });

type PanelMode = 'create' | 'detail' | 'edit';

export function CustomerPanel(props: CustomerPanelProps) {
  const { mode, onClose, onCreated, successMessage } = props;
  const customerId = props.mode === 'detail' ? props.customerId : undefined;
  const [panelMode, setPanelMode] = useState<PanelMode>(mode);
  const [showUpdateSuccess, setShowUpdateSuccess] = useState(false);
  const customerQuery = useCustomer(customerId);
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const resetCreateMutation = createMutation.reset;
  const resetUpdateMutation = updateMutation.reset;

  useEffect(() => {
    setPanelMode(mode);
    setShowUpdateSuccess(false);
    resetCreateMutation();
    resetUpdateMutation();
  }, [customerId, mode, resetCreateMutation, resetUpdateMutation]);

  const customer = customerQuery.data;
  const title =
    panelMode === 'create'
      ? 'Nuevo cliente'
      : panelMode === 'edit'
        ? 'Editar cliente'
        : (customer?.name ?? 'Detalle del cliente');

  function handleClose() {
    resetCreateMutation();
    resetUpdateMutation();
    onClose();
  }

  async function handleCreate(values: CreateCustomerInput) {
    try {
      const createdCustomer = await createMutation.mutateAsync(values);
      onCreated(createdCustomer.id);
    } catch {
      // React Query exposes the error to the form.
    }
  }

  async function handleUpdate(values: CustomerFormValues) {
    if (!customerId) return;

    try {
      await updateMutation.mutateAsync({
        customerId,
        input: values,
      });
      setShowUpdateSuccess(true);
      setPanelMode('detail');
    } catch {
      // React Query exposes the error to the form.
    }
  }

  return (
    <Drawer onOpenChange={(open) => !open && handleClose()} open title={title}>
      {panelMode === 'create' ? (
        <CustomerForm
          apiError={toApiError(createMutation.error)}
          isSubmitting={createMutation.isPending}
          mode="create"
          onCancel={handleClose}
          onSubmit={handleCreate}
        />
      ) : panelMode === 'edit' && customer ? (
        <CustomerForm
          apiError={toApiError(updateMutation.error)}
          customer={customer}
          isSubmitting={updateMutation.isPending}
          mode="edit"
          onCancel={() => {
            resetUpdateMutation();
            setPanelMode('detail');
          }}
          onSubmit={handleUpdate}
        />
      ) : (
        <CustomerDetail
          customer={customer}
          error={customerQuery.error}
          isLoading={Boolean(customerId) && customerQuery.isPending}
          onClose={handleClose}
          onEdit={() => {
            resetUpdateMutation();
            setShowUpdateSuccess(false);
            setPanelMode('edit');
          }}
          onRetry={() => void customerQuery.refetch()}
          successMessage={
            showUpdateSuccess ? 'Cliente actualizado correctamente.' : successMessage
          }
        />
      )}
    </Drawer>
  );
}

function CustomerDetail({
  customer,
  error,
  isLoading,
  onClose,
  onEdit,
  onRetry,
  successMessage,
}: {
  customer?: Customer;
  error: Error | null;
  isLoading: boolean;
  onClose: () => void;
  onEdit: () => void;
  onRetry: () => void;
  successMessage?: string;
}) {
  if (isLoading) {
    return (
      <div aria-label="Cargando cliente" className="space-y-4" role="status">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-10 w-28" />
      </div>
    );
  }

  if (error) {
    const isNotFound = error instanceof ApiError && error.status === 404;

    return (
      <div className="space-y-4" role="alert">
        <div>
          <h3 className="font-semibold">{isNotFound ? 'Cliente no encontrado' : 'No se pudo cargar el cliente'}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {isNotFound ? 'El cliente solicitado no existe o fue eliminado.' : 'Intenta nuevamente en unos momentos.'}
          </p>
        </div>
        <div className="flex gap-3">
          {isNotFound ? null : <Button onClick={onRetry} variant="outline">Reintentar</Button>}
          <Button onClick={onClose} variant="outline">Cerrar</Button>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="space-y-4" role="alert">
        <div>
          <h3 className="font-semibold">No se pudo cargar el cliente</h3>
          <p className="mt-1 text-sm text-muted-foreground">Selecciona un cliente valido para ver su detalle.</p>
        </div>
        <Button onClick={onClose} variant="outline">Cerrar</Button>
      </div>
    );
  }

  const status = customerStatusPresentation[customer.status];

  return (
    <div className="space-y-6">
      {successMessage ? (
        <p className="text-sm text-success" role="status">
          {successMessage}
        </p>
      ) : null}
      <div>
        <p className="text-lg font-semibold">{customer.name}</p>
        <p className="text-sm text-muted-foreground">{customer.email}</p>
      </div>
      <dl className="space-y-4 text-sm">
        <DetailItem label="Empresa">{customer.company}</DetailItem>
        <DetailItem label="Plan"><Badge>{customerPlanLabel[customer.plan]}</Badge></DetailItem>
        <DetailItem label="Estado"><Badge tone={status.tone}>{status.label}</Badge></DetailItem>
        <DetailItem label="Fecha de alta">{formatCustomerDate(customer.createdAt)}</DetailItem>
      </dl>
      <Button onClick={onEdit}>Editar</Button>
    </div>
  );
}

function DetailItem({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground">{children}</dd>
    </div>
  );
}

function toApiError(error: Error | null): ApiError | undefined {
  return error instanceof ApiError ? error : undefined;
}
