import { AlertCircle, SearchX } from 'lucide-react';

import { Button, Skeleton } from '@/shared/ui';

export function BillingMetricsSkeleton() {
  return <div aria-label="Cargando resumen de facturacion" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status">{Array.from({ length: 4 }, (_, index) => <Skeleton className="h-24" key={index} />)}</div>;
}

export function BillingListSkeleton() {
  return <div aria-label="Cargando listado de facturas" className="space-y-4" role="status"><div className="hidden space-y-2 lg:block"><Skeleton className="h-12" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div><div className="space-y-2 lg:hidden"><Skeleton className="h-44" /><Skeleton className="h-44" /></div><Skeleton className="h-12" /></div>;
}

export function BillingError({ onRetry }: { onRetry: () => void }) {
  return <div className="space-y-3 rounded-lg border border-destructive/25 bg-card p-5" role="alert"><AlertCircle aria-hidden="true" className="h-5 w-5 text-destructive" /><h2 className="font-semibold">No se pudo cargar la facturacion</h2><Button onClick={onRetry} variant="outline">Reintentar</Button></div>;
}

export function BillingEmpty() {
  return <div className="rounded-lg border border-border bg-card p-5"><h2 className="font-semibold">Aun no hay facturas</h2><p className="mt-1 text-sm text-muted-foreground">Las facturas apareceran aqui cuando existan.</p></div>;
}

export function BillingNoResults({ onClear }: { onClear: () => void }) {
  return <div className="space-y-3 rounded-lg border border-border bg-card p-5"><SearchX aria-hidden="true" className="h-5 w-5 text-muted-foreground" /><h2 className="font-semibold">No encontramos facturas</h2><p className="text-sm text-muted-foreground">Prueba con otros criterios.</p><Button onClick={onClear} variant="outline">Limpiar filtros</Button></div>;
}
