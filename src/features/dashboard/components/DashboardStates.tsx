import { AlertCircle, RotateCcw } from 'lucide-react';

import { Button, Card, Skeleton } from '@/shared/ui';

type DashboardErrorProps = {
  onRetry: () => void;
};

export function DashboardError({ onRetry }: DashboardErrorProps) {
  return (
    <Card className="flex min-h-80 flex-col items-center justify-center p-6 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertCircle aria-hidden="true" className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-lg font-semibold">No se pudo cargar el dashboard</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Hubo un problema al consultar los datos. Intenta nuevamente.
      </p>
      <Button className="mt-5" onClick={onRetry} variant="outline">
        <RotateCcw aria-hidden="true" className="h-4 w-4" />
        Reintentar
      </Button>
    </Card>
  );
}

export function RevenueChartSkeleton() {
  return (
    <Card aria-label="Cargando grafico de ingresos" className="h-[370px] p-5" role="status">
      <Skeleton className="h-5 w-44" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <Skeleton className="mt-6 h-72 w-full" />
    </Card>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-label="Cargando dashboard" className="space-y-6" role="status">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 w-52 max-w-full" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card className="h-32 p-5" key={index}>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-7 w-28" />
            <Skeleton className="mt-4 h-3 w-36 max-w-full" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="h-[370px] p-5 xl:col-span-2">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-6 h-72 w-full" />
        </Card>
        <Card className="h-[370px] p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-8 h-52 w-full" />
        </Card>
      </div>
      <Card className="h-72 p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-6 h-52 w-full" />
      </Card>
    </div>
  );
}
