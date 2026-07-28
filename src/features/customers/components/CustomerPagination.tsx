import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { CustomerPageSize } from '@/entities/customer/types';
import type { PaginationMeta } from '@/services/api/types';
import { Button, Select } from '@/shared/ui';

type CustomerPaginationProps = {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: CustomerPageSize) => void;
};

export function CustomerPagination({ meta, onPageChange, onPageSizeChange }: CustomerPaginationProps) {
  const first = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const last = Math.min(meta.page * meta.pageSize, meta.total);
  const isPreviousDisabled = meta.page <= 1;
  const isNextDisabled = meta.page >= meta.totalPages;

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{first}-{last} de {meta.total} clientes</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm text-muted-foreground" htmlFor="customer-page-size">
          <span className="sr-only">Clientes por pagina</span>
          <Select
            id="customer-page-size"
            aria-label="Clientes por pagina"
            onChange={(event) => onPageSizeChange(Number(event.target.value) as CustomerPageSize)}
            value={meta.pageSize}
            className="w-20"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </Select>
        </label>
        <Button
          aria-label="Pagina anterior"
          disabled={isPreviousDisabled}
          onClick={() => onPageChange(meta.page - 1)}
          size="icon"
          title="Pagina anterior"
          variant="outline"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </Button>
        {meta.totalPages > 0 ? (
          <span aria-live="polite" className="min-w-10 text-center text-sm text-muted-foreground">
            {meta.page} de {meta.totalPages}
          </span>
        ) : null}
        <Button
          aria-label="Pagina siguiente"
          disabled={isNextDisabled}
          onClick={() => onPageChange(meta.page + 1)}
          size="icon"
          title="Pagina siguiente"
          variant="outline"
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
