import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { CustomerListParams, CustomerPlan, CustomerStatus } from '@/entities/customer/types';
import { Button, Input, Select } from '@/shared/ui';

type CustomerToolbarProps = {
  params: CustomerListParams;
  onParamsChange: (params: Partial<CustomerListParams>) => void;
  onClear: () => void;
};

export function CustomerToolbar({ params, onParamsChange, onClear }: CustomerToolbarProps) {
  const [search, setSearch] = useState(params.search);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hasActiveFilters = Boolean(search.trim() || params.status || params.plan);

  useEffect(() => {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
      searchTimeout.current = undefined;
    }

    setSearch(params.search);
  }, [params.search]);

  useEffect(() => {
    return () => {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, []);

  function handleSearchChange(value: string) {
    setSearch(value);

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    searchTimeout.current = setTimeout(() => {
      searchTimeout.current = undefined;
      onParamsChange({ search: value, page: 1 });
    }, 300);
  }

  function handleClear() {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
      searchTimeout.current = undefined;
    }

    setSearch('');
    onClear();
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <label className="relative min-w-0 flex-1" htmlFor="customer-search">
        <span className="sr-only">Buscar clientes</span>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="customer-search"
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder="Buscar por nombre, email o empresa"
          value={search}
          className="pl-9"
        />
      </label>

      <label className="min-w-0 sm:w-40" htmlFor="customer-status">
        <span className="sr-only">Estado</span>
        <Select
          id="customer-status"
          onChange={(event) =>
            onParamsChange({
              status: (event.target.value || undefined) as CustomerStatus | undefined,
              page: 1,
            })
          }
          value={params.status ?? ''}
        >
          <option value="">Todos los estados</option>
          <option value="active">Activo</option>
          <option value="trial">Prueba</option>
          <option value="canceled">Cancelado</option>
        </Select>
      </label>

      <label className="min-w-0 sm:w-40" htmlFor="customer-plan">
        <span className="sr-only">Plan</span>
        <Select
          id="customer-plan"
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

      {hasActiveFilters ? (
        <Button
          aria-label="Limpiar filtros"
          onClick={handleClear}
          size="icon"
          title="Limpiar filtros"
          variant="outline"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}
