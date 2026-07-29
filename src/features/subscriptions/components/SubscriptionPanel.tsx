import { useEffect, useState } from 'react';

import type { SubscriptionRecord, UpdateSubscriptionInput } from '@/entities/subscription/types';
import { useSubscription, useUpdateSubscription } from '@/features/subscriptions/hooks/useSubscriptions';
import { formatSubscriptionDate, subscriptionPlanLabel, subscriptionStatusPresentation } from '@/features/subscriptions/lib/subscriptionPresentation';
import { ApiError } from '@/services/api/httpClient';
import { Badge, Button, Drawer, Skeleton } from '@/shared/ui';

import { SubscriptionForm } from './SubscriptionForm';

export function SubscriptionPanel({ onClose, subscriptionId }: { onClose: () => void; subscriptionId: string }) {
  const [mode, setMode] = useState<'detail' | 'edit'>('detail');
  const [success, setSuccess] = useState(false);
  const query = useSubscription(subscriptionId);
  const mutation = useUpdateSubscription();
  const resetMutation = mutation.reset;

  useEffect(() => {
    setMode('detail');
    setSuccess(false);
    resetMutation();
  }, [resetMutation, subscriptionId]);

  async function update(values: UpdateSubscriptionInput) {
    try {
      await mutation.mutateAsync({ subscriptionId, input: values });
      setSuccess(true);
      setMode('detail');
    } catch {
      // Mutation state is rendered by the form.
    }
  }

  return (
    <Drawer onOpenChange={(open) => !open && onClose()} open title={query.data?.customer.name ?? 'Detalle de suscripcion'}>
      {mode === 'edit' && query.data ? (
        <SubscriptionForm
          apiError={mutation.error instanceof ApiError ? mutation.error : undefined}
          isSubmitting={mutation.isPending}
          onCancel={() => { mutation.reset(); setMode('detail'); }}
          onSubmit={update}
          record={query.data}
        />
      ) : (
        <SubscriptionDetail
          error={query.error}
          isLoading={query.isPending}
          onClose={onClose}
          onEdit={() => { mutation.reset(); setSuccess(false); setMode('edit'); }}
          onRetry={() => void query.refetch()}
          record={query.data}
          success={success}
        />
      )}
    </Drawer>
  );
}

function SubscriptionDetail({ error, isLoading, onClose, onEdit, onRetry, record, success }: {
  error: Error | null;
  isLoading: boolean;
  onClose: () => void;
  onEdit: () => void;
  onRetry: () => void;
  record?: SubscriptionRecord;
  success: boolean;
}) {
  if (isLoading) return <div aria-label="Cargando suscripcion" className="space-y-4" role="status"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>;
  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return <div className="space-y-4" role="alert"><h3 className="font-semibold">{notFound ? 'Suscripcion no encontrada' : 'No se pudo cargar la suscripcion'}</h3><p className="text-sm text-muted-foreground">{notFound ? 'La suscripcion solicitada no existe.' : 'Intenta nuevamente en unos momentos.'}</p><div className="flex gap-3">{notFound ? null : <Button onClick={onRetry} variant="outline">Reintentar</Button>}<Button onClick={onClose} variant="outline">Cerrar</Button></div></div>;
  }
  if (!record) return null;
  const status = subscriptionStatusPresentation[record.subscription.status];
  return (
    <div className="space-y-6">
      {success ? <p className="text-sm text-success" role="status">Suscripcion actualizada correctamente.</p> : null}
      <div><p className="text-lg font-semibold">{record.customer.name}</p><p className="text-sm text-muted-foreground">{record.customer.email}</p></div>
      <dl className="space-y-4 text-sm">
        <Detail label="Empresa">{record.customer.company}</Detail>
        <Detail label="Plan"><Badge>{subscriptionPlanLabel[record.subscription.plan]}</Badge></Detail>
        <Detail label="Estado"><Badge tone={status.tone}>{status.label}</Badge></Detail>
        <Detail label="Asientos">{record.subscription.seats}</Detail>
        <Detail label="Proxima renovacion">{formatSubscriptionDate(record.subscription.renewsAt)}</Detail>
      </dl>
      <Button onClick={onEdit}>Editar suscripcion</Button>
    </div>
  );
}

function Detail({ children, label }: { children: React.ReactNode; label: string }) {
  return <div className="space-y-1"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium text-foreground">{children}</dd></div>;
}
