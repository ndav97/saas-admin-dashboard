import { Link } from 'react-router';

import { Button } from '@/shared/ui/Button';

export function LoginPage() {
  return (
    <section className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-soft">
      <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
        Acceso privado
      </p>
      <h1 className="mt-2 text-2xl font-semibold">Entrar al dashboard</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        La autenticacion simulada se implementara en la siguiente fase.
      </p>
      <Button asChild className="mt-6 w-full">
        <Link to="/app/dashboard">Continuar como admin</Link>
      </Button>
    </section>
  );
}
