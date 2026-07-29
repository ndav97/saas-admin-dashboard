import { useEffect, useState } from 'react';

import type { InvoiceRecord } from '@/entities/invoice/types';
import { useInvoice, usePayInvoice } from '@/features/billing/hooks/useBilling';
import {
  billingStatusPresentation,
  formatBillingDate,
  formatInvoiceAmount,
} from '@/features/billing/lib/billingPresentation';
import { ApiError } from '@/services/api/httpClient';
import { Badge, Button, Drawer, Skeleton } from '@/shared/ui';

export function InvoicePanel({ invoiceId, onClose }: { invoiceId: string; onClose: () => void }) {
  const [mode, setMode] = useState<'detail' | 'confirm-payment'>('detail');
  const [success, setSuccess] = useState(false);
  const [reconciliationError, setReconciliationError] = useState<string>();
  const query = useInvoice(invoiceId);
  const mutation = usePayInvoice();
  const resetPayment = mutation.reset;

  useEffect(() => {
    setMode('detail');
    setSuccess(false);
    setReconciliationError(undefined);
    resetPayment();
  }, [invoiceId, resetPayment]);

  async function confirmPayment() {
    try {
      await mutation.mutateAsync(invoiceId);
      setMode('detail');
      setSuccess(true);
      setReconciliationError(undefined);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        await query.refetch();
        setReconciliationError(error.message);
        setMode('detail');
      }
    }
  }

  return (
    <Drawer
      onOpenChange={(open) => !open && onClose()}
      open
      title={`Factura ${query.data?.invoice.id ?? invoiceId}`}
    >
      {mode === 'confirm-payment' && query.data ? (
        <PaymentConfirmation
          error={mutation.error}
          isPending={mutation.isPending}
          onCancel={() => { mutation.reset(); setMode('detail'); }}
          onConfirm={confirmPayment}
          record={query.data}
        />
      ) : (
        <InvoiceDetail
          error={query.error}
          isLoading={query.isPending}
          onClose={onClose}
          onPay={() => { mutation.reset(); setSuccess(false); setReconciliationError(undefined); setMode('confirm-payment'); }}
          onRetry={() => void query.refetch()}
          record={query.data}
          reconciliationError={reconciliationError}
          success={success}
        />
      )}
    </Drawer>
  );
}

function InvoiceDetail({ error, isLoading, onClose, onPay, onRetry, record, reconciliationError, success }: {
  error: Error | null;
  isLoading: boolean;
  onClose: () => void;
  onPay: () => void;
  onRetry: () => void;
  record?: InvoiceRecord;
  reconciliationError?: string;
  success: boolean;
}) {
  if (isLoading) return <div aria-label="Cargando factura" className="space-y-4" role="status"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>;
  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return <div className="space-y-4" role="alert"><h3 className="font-semibold">{notFound ? 'Factura no encontrada' : 'No se pudo cargar la factura'}</h3><p className="text-sm text-muted-foreground">{notFound ? 'La factura solicitada no existe.' : 'Intenta nuevamente en unos momentos.'}</p><div className="flex gap-3">{notFound ? null : <Button onClick={onRetry} variant="outline">Reintentar</Button>}<Button onClick={onClose} variant="outline">Cerrar</Button></div></div>;
  }
  if (!record) return null;
  const status = billingStatusPresentation[record.invoice.status];

  return (
    <div className="space-y-6">
      {success ? <p className="text-sm text-success" role="status">Pago registrado correctamente.</p> : null}
      {reconciliationError ? <p className="text-sm text-destructive" role="alert">{reconciliationError}</p> : null}
      <div><p className="text-lg font-semibold">{record.customer.name}</p><p className="text-sm text-muted-foreground">{record.customer.email}</p></div>
      <dl className="space-y-4 text-sm">
        <Detail label="Empresa">{record.customer.company}</Detail>
        <Detail label="Importe">{formatInvoiceAmount(record.invoice.amount, record.invoice.currency)}</Detail>
        <Detail label="Estado"><Badge tone={status.tone}>{status.label}</Badge></Detail>
        <Detail label="Emision">{formatBillingDate(record.invoice.issuedAt)}</Detail>
        <Detail label="Vencimiento">{formatBillingDate(record.invoice.dueAt)}</Detail>
      </dl>
      {record.invoice.status === 'paid' ? null : <Button onClick={onPay}>Registrar pago</Button>}
    </div>
  );
}

function PaymentConfirmation({ error, isPending, onCancel, onConfirm, record }: {
  error: Error | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  record: InvoiceRecord;
}) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h3 className="font-semibold">Confirmar pago de la factura {record.invoice.id}</h3>
        <p className="text-sm leading-6 text-muted-foreground">Registrar como pagado {formatInvoiceAmount(record.invoice.amount, record.invoice.currency)} de {record.customer.name}.</p>
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error.message}</p> : null}
      <div className="flex justify-end gap-3">
        <Button disabled={isPending} onClick={onCancel} variant="outline">Cancelar</Button>
        <Button disabled={isPending} onClick={() => void onConfirm()}>{isPending ? 'Registrando pago...' : 'Confirmar pago'}</Button>
      </div>
    </div>
  );
}

function Detail({ children, label }: { children: React.ReactNode; label: string }) {
  return <div className="space-y-1"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium text-foreground">{children}</dd></div>;
}
