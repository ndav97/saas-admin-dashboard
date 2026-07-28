import { Link } from 'react-router';

import { Button } from '@/shared/ui/Button';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center text-foreground">
      <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold">Pagina no encontrada</h1>
      <p className="max-w-md text-muted-foreground">
        La ruta solicitada no existe en el dashboard.
      </p>
      <Button asChild>
        <Link to="/app/dashboard">Volver al dashboard</Link>
      </Button>
    </main>
  );
}
