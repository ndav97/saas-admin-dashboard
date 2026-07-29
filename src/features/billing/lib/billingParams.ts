import type {
  InvoiceListParams,
  InvoicePageSize,
  InvoiceStatus,
} from '@/entities/invoice/types';

const statuses: InvoiceStatus[] = ['paid', 'pending', 'overdue'];
const pageSizes: InvoicePageSize[] = [5, 10, 20];

function parseEnum<T extends string>(value: string | null, values: T[]): T | undefined {
  return values.includes(value as T) ? (value as T) : undefined;
}

export function readBillingParams(searchParams: URLSearchParams): InvoiceListParams {
  const page = Number(searchParams.get('page'));
  const pageSize = Number(searchParams.get('pageSize'));

  return {
    search: searchParams.get('search') ?? '',
    status: parseEnum(searchParams.get('status'), statuses),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: pageSizes.includes(pageSize as InvoicePageSize) ? (pageSize as InvoicePageSize) : 10,
  };
}

export function toBillingSearchParams(params: InvoiceListParams): URLSearchParams {
  const searchParams = new URLSearchParams();

  if (params.search) searchParams.set('search', params.search);
  if (params.status) searchParams.set('status', params.status);
  if (params.page !== 1) searchParams.set('page', String(params.page));
  if (params.pageSize !== 10) searchParams.set('pageSize', String(params.pageSize));

  return searchParams;
}

export function hasActiveBillingFilters(params: InvoiceListParams): boolean {
  return Boolean(params.search || params.status);
}
