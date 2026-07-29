import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { InvoiceListParams, InvoiceStatus } from '@/entities/invoice/types';
import { Button, Input, Select } from '@/shared/ui';

type BillingToolbarProps = {
  params: InvoiceListParams;
  onParamsChange: (params: Partial<InvoiceListParams>) => void;
  onClear: () => void;
};

export function BillingToolbar({ onClear, onParamsChange, params }: BillingToolbarProps) {
  const [search, setSearch] = useState(params.search);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onParamsChangeRef = useRef(onParamsChange);
  const hasFilters = Boolean(search.trim() || params.status);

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
      <label className="relative min-w-0 flex-1" htmlFor="invoice-search">
        <span className="sr-only">Buscar facturas</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          id="invoice-search"
          onChange={(event) => updateSearch(event.target.value)}
          placeholder="Buscar por factura, cliente, email o empresa"
          value={search}
        />
      </label>
      <label className="sm:w-44" htmlFor="invoice-status-filter">
        <span className="sr-only">Estado de factura</span>
        <Select
          id="invoice-status-filter"
          onChange={(event) =>
            onParamsChange({
              status: (event.target.value || undefined) as InvoiceStatus | undefined,
              page: 1,
            })
          }
          value={params.status ?? ''}
        >
          <option value="">Todos los estados</option>
          <option value="paid">Pagada</option>
          <option value="pending">Pendiente</option>
          <option value="overdue">Vencida</option>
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
