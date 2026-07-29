import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { SubscriptionPageSize } from '@/entities/subscription/types';
import type { PaginationMeta } from '@/services/api/types';
import { Button, Select } from '@/shared/ui';

export function SubscriptionPagination({ meta, onPageChange, onPageSizeChange }: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: SubscriptionPageSize) => void;
}) {
  const first = meta.total ? (meta.page - 1) * meta.pageSize + 1 : 0;
  const last = Math.min(meta.page * meta.pageSize, meta.total);
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{first}-{last} de {meta.total} suscripciones</p>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          aria-label="Suscripciones por pagina"
          className="w-20"
          onChange={(event) => onPageSizeChange(Number(event.target.value) as SubscriptionPageSize)}
          value={meta.pageSize}
        >
          <option value={5}>5</option><option value={10}>10</option><option value={20}>20</option>
        </Select>
        <Button aria-label="Pagina anterior" disabled={meta.page <= 1} onClick={() => onPageChange(meta.page - 1)} size="icon" title="Pagina anterior" variant="outline">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </Button>
        {meta.totalPages ? <span className="min-w-12 text-center text-sm text-muted-foreground">{meta.page} de {meta.totalPages}</span> : null}
        <Button aria-label="Pagina siguiente" disabled={meta.page >= meta.totalPages} onClick={() => onPageChange(meta.page + 1)} size="icon" title="Pagina siguiente" variant="outline">
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
