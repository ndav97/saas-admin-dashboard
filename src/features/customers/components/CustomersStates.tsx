import { AlertCircle, Plus, SearchX } from 'lucide-react';

import { Button, Skeleton } from '@/shared/ui';

export function CustomersSkeleton() {
  return (
    <div aria-label="Cargando clientes" className="space-y-3" role="status">
      <Skeleton className="h-10 w-full" />
      <div className="hidden space-y-2 rounded-lg border border-border p-4 lg:block">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
      <div className="space-y-2 lg:hidden">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
      <span className="sr-only">Cargando clientes</span>
    </div>
  );
}

export function CustomersError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/25 bg-card p-5" role="alert">
      <AlertCircle aria-hidden="true" className="h-5 w-5 text-destructive" />
      <div>
        <h2 className="font-semibold">No se pudieron cargar los clientes</h2>
        <p className="mt-1 text-sm text-muted-foreground">Intenta nuevamente en unos momentos.</p>
      </div>
      <Button onClick={onRetry} variant="outline">Reintentar</Button>
    </div>
  );
}

export function CustomersEmpty({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-5">
      <h2 className="font-semibold">Aun no hay clientes</h2>
      <p className="text-sm text-muted-foreground">Crea tu primer cliente para comenzar a gestionarlos.</p>
      <Button onClick={onCreate}><Plus aria-hidden="true" className="h-4 w-4" />Crear cliente</Button>
    </div>
  );
}

export function CustomersNoResults({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-5">
      <SearchX aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
      <div>
        <h2 className="font-semibold">No encontramos clientes</h2>
        <p className="mt-1 text-sm text-muted-foreground">Prueba con otros filtros o limpia la busqueda.</p>
      </div>
      <Button onClick={onClear} variant="outline">Limpiar filtros</Button>
    </div>
  );
}
