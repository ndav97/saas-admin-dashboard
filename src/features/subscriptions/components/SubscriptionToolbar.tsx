import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type {
  SubscriptionListParams,
  SubscriptionStatus,
} from '@/entities/subscription/types';
import type { CustomerPlan } from '@/entities/customer/types';
import { Button, Input, Select } from '@/shared/ui';

type SubscriptionToolbarProps = {
  params: SubscriptionListParams;
  onParamsChange: (params: Partial<SubscriptionListParams>) => void;
  onClear: () => void;
};

export function SubscriptionToolbar({ params, onClear, onParamsChange }: SubscriptionToolbarProps) {
  const [search, setSearch] = useState(params.search);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onParamsChangeRef = useRef(onParamsChange);
  const hasFilters = Boolean(search.trim() || params.status || params.plan);

  useEffect(() => {
    onParamsChangeRef.current = onParamsChange;
  }, [onParamsChange]);

  useEffect(() => {
    if (timeout.current) clearTimeout(timeout.current);
    setSearch(params.search);
  }, [params.search]);

  useEffect(() => () => timeout.current && clearTimeout(timeout.current), []);

  function updateSearch(value: string) {
    setSearch(value);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(
      () => onParamsChangeRef.current({ search: value, page: 1 }),
      300,
    );
  }

  function clearFilters() {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = undefined;
    setSearch('');
    onClear();
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <label className="relative min-w-0 flex-1" htmlFor="subscription-search">
        <span className="sr-only">Buscar suscripciones</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          id="subscription-search"
          onChange={(event) => updateSearch(event.target.value)}
          placeholder="Buscar por cliente, email o empresa"
          value={search}
        />
      </label>
      <label className="sm:w-44" htmlFor="subscription-status-filter">
        <span className="sr-only">Estado de suscripcion</span>
        <Select
          id="subscription-status-filter"
          onChange={(event) =>
            onParamsChange({
              status: (event.target.value || undefined) as SubscriptionStatus | undefined,
              page: 1,
            })
          }
          value={params.status ?? ''}
        >
          <option value="">Todos los estados</option>
          <option value="active">Activa</option>
          <option value="trialing">En prueba</option>
          <option value="paused">Pausada</option>
          <option value="canceled">Cancelada</option>
        </Select>
      </label>
      <label className="sm:w-40" htmlFor="subscription-plan-filter">
        <span className="sr-only">Plan de suscripcion</span>
        <Select
          id="subscription-plan-filter"
          onChange={(event) =>
            onParamsChange({
              plan: (event.target.value || undefined) as CustomerPlan | undefined,
              page: 1,
            })
          }
          value={params.plan ?? ''}
        >
          <option value="">Todos los planes</option>
          <option value="starter">Starter</option>
          <option value="growth">Growth</option>
          <option value="enterprise">Enterprise</option>
        </Select>
      </label>
      {hasFilters ? (
        <Button aria-label="Limpiar filtros" onClick={clearFilters} size="icon" title="Limpiar filtros" variant="outline">
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}
