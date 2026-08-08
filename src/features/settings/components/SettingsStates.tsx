import { AlertCircle, RotateCcw } from 'lucide-react';

import { Button, Card, Skeleton } from '@/shared/ui';

type SettingsErrorProps = {
  onRetry: () => void;
};

export function SettingsSkeleton() {
  return (
    <div aria-label="Cargando configuracion" className="space-y-4" role="status">
      <Card className="h-[420px] p-5" data-testid="settings-skeleton-section">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="mt-6 h-12 w-72 max-w-full" />
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="h-16 w-full" key={index} />
          ))}
        </div>
      </Card>
      <Card className="h-[560px] p-5" data-testid="settings-skeleton-section">
        <Skeleton className="h-5 w-32" />
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton className="h-16 w-full" key={index} />
          ))}
        </div>
        <Skeleton className="mt-6 h-16 w-64 max-w-full" />
        <div className="mt-6 space-y-5">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton className="h-14 w-full" key={index} />
          ))}
        </div>
      </Card>
    </div>
  );
}

export function SettingsError({ onRetry }: SettingsErrorProps) {
  return (
    <Card
      className="flex min-h-64 flex-col items-center justify-center p-6 text-center"
      role="alert"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertCircle aria-hidden="true" className="h-5 w-5" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">No se pudo cargar la configuracion</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Intenta nuevamente en unos momentos.
      </p>
      <Button className="mt-5" onClick={onRetry} variant="outline">
        <RotateCcw aria-hidden="true" className="h-4 w-4" />
        Reintentar
      </Button>
    </Card>
  );
}
