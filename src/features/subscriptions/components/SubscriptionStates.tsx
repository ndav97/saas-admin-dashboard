import { AlertCircle, SearchX } from 'lucide-react';
import { Button, Skeleton } from '@/shared/ui';

export function SubscriptionMetricsSkeleton() {
  return <div aria-label="Cargando resumen de suscripciones" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status">{Array.from({ length: 4 }, (_, index) => <Skeleton className="h-24" key={index} />)}</div>;
}

export function SubscriptionListSkeleton() {
  return <div aria-label="Cargando listado de suscripciones" className="space-y-4" role="status"><div className="hidden space-y-2 lg:block"><Skeleton className="h-12" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div><div className="space-y-2 lg:hidden"><Skeleton className="h-36" /><Skeleton className="h-36" /></div><Skeleton className="h-12" /></div>;
}

export function SubscriptionError({ onRetry }: { onRetry: () => void }) {
  return <div className="space-y-3 rounded-lg border border-destructive/25 bg-card p-5" role="alert"><AlertCircle aria-hidden="true" className="h-5 w-5 text-destructive" /><h2 className="font-semibold">No se pudieron cargar las suscripciones</h2><Button onClick={onRetry} variant="outline">Reintentar</Button></div>;
}

export function SubscriptionEmpty() {
  return <div className="rounded-lg border border-border bg-card p-5"><h2 className="font-semibold">Aun no hay suscripciones</h2><p className="mt-1 text-sm text-muted-foreground">Las suscripciones apareceran aqui cuando existan.</p></div>;
}

export function SubscriptionNoResults({ onClear }: { onClear: () => void }) {
  return <div className="space-y-3 rounded-lg border border-border bg-card p-5"><SearchX aria-hidden="true" className="h-5 w-5 text-muted-foreground" /><h2 className="font-semibold">No encontramos suscripciones</h2><p className="text-sm text-muted-foreground">Prueba con otros criterios.</p><Button onClick={onClear} variant="outline">Limpiar filtros</Button></div>;
}
