import type { Customer, CustomerStatus } from '@/entities/customer/types';
import { Avatar, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

type RecentCustomersProps = {
  customers: Customer[];
};

const planLabel: Record<Customer['plan'], string> = {
  starter: 'Starter',
  growth: 'Growth',
  enterprise: 'Enterprise',
};

const statusPresentation: Record<
  CustomerStatus,
  { label: string; tone: 'success' | 'info' | 'neutral' }
> = {
  active: { label: 'Activo', tone: 'success' },
  trial: { label: 'Prueba', tone: 'info' },
  canceled: { label: 'Cancelado', tone: 'neutral' },
};

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
}

function formatCreatedAt(value: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function RecentCustomers({ customers }: RecentCustomersProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Clientes recientes</CardTitle>
        <CardDescription>Ultimas cuentas incorporadas al espacio de trabajo</CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {customers.length ? (
          <table className="w-full table-fixed border-collapse text-left">
            <thead className="border-y border-border bg-muted/45 text-xs text-muted-foreground">
              <tr>
                <th className="w-[55%] px-4 py-2.5 font-medium sm:w-[45%] sm:px-5">Cliente</th>
                <th className="w-[45%] px-3 py-2.5 font-medium sm:w-[20%]">Plan</th>
                <th className="hidden w-[17%] px-3 py-2.5 font-medium sm:table-cell">Estado</th>
                <th className="hidden w-[18%] px-5 py-2.5 text-right font-medium md:table-cell">
                  Alta
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((customer) => {
                const status = statusPresentation[customer.status];

                return (
                  <tr className="transition hover:bg-muted/30" key={customer.id}>
                    <td className="px-4 py-3 sm:px-5">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar alt={customer.name} fallback={initials(customer.name)} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{customer.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{customer.company}</p>
                          <div className="mt-1 sm:hidden">
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Badge>{planLabel[customer.plan]}</Badge>
                    </td>
                    <td className="hidden px-3 py-3 sm:table-cell">
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </td>
                    <td className="hidden px-5 py-3 text-right text-xs text-muted-foreground md:table-cell">
                      {formatCreatedAt(customer.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="px-5 pb-5 text-sm text-muted-foreground">No hay clientes recientes.</p>
        )}
      </CardContent>
    </Card>
  );
}
