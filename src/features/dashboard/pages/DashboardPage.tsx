import { PageHeader } from '@/shared/ui/PageHeader';

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Resumen operativo del producto SaaS."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {['MRR', 'Clientes activos', 'Churn', 'Ingresos pendientes'].map((label) => (
          <section key={label} className="rounded-lg border border-border bg-card p-5 shadow-soft">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-3 text-2xl font-semibold">Pendiente</p>
          </section>
        ))}
      </div>
    </div>
  );
}
