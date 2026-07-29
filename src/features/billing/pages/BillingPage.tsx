import { useEffect } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import type { InvoiceListParams, InvoicePageSize } from '@/entities/invoice/types';
import { BillingMetrics } from '@/features/billing/components/BillingMetrics';
import { BillingEmpty, BillingError, BillingListSkeleton, BillingMetricsSkeleton, BillingNoResults } from '@/features/billing/components/BillingStates';
import { BillingToolbar } from '@/features/billing/components/BillingToolbar';
import { InvoiceList } from '@/features/billing/components/InvoiceList';
import { InvoicePagination } from '@/features/billing/components/InvoicePagination';
import { InvoicePanel } from '@/features/billing/components/InvoicePanel';
import { useBillingSummary, useInvoices } from '@/features/billing/hooks/useBilling';
import { hasActiveBillingFilters, readBillingParams, toBillingSearchParams } from '@/features/billing/lib/billingParams';
import { Card, CardContent, PageHeader } from '@/shared/ui';

function billingSearch(params: InvoiceListParams) {
  const query = toBillingSearchParams(params).toString();
  return query ? `?${query}` : '';
}

export function BillingPage() {
  const location = useLocation();
  const navigationState = location.state as { fromList?: boolean } | null;
  const navigate = useNavigate();
  const { invoiceId } = useParams();
  const [searchParams] = useSearchParams();
  const params = readBillingParams(searchParams);
  const summaryQuery = useBillingSummary();
  const listQuery = useInvoices(params);
  const list = listQuery.data;

  useEffect(() => {
    if (!list) return;
    const lastPage = Math.max(1, list.meta.totalPages);
    if (params.page <= lastPage) return;
    void navigate(
      { pathname: location.pathname, search: billingSearch({ ...params, page: lastPage }) },
      { replace: true },
    );
  }, [list, location.pathname, navigate, params]);

  function updateParams(next: Partial<InvoiceListParams>) {
    void navigate(
      { pathname: location.pathname, search: billingSearch({ ...params, ...next }) },
      { state: navigationState },
    );
  }

  function clearFilters() {
    updateParams({ search: '', status: undefined, page: 1 });
  }

  const initialLoading = listQuery.isPending && !listQuery.isPlaceholderData;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Facturacion"
        description={list ? `${list.meta.total} ${list.meta.total === 1 ? 'factura registrada' : 'facturas registradas'}` : 'Consulta facturas y registra pagos simulados.'}
      />
      {summaryQuery.isPending ? <BillingMetricsSkeleton /> : null}
      {summaryQuery.data ? <BillingMetrics summary={summaryQuery.data} /> : null}
      {summaryQuery.isError ? <BillingError onRetry={() => void summaryQuery.refetch()} /> : null}
      <Card><CardContent className="pt-5"><BillingToolbar onClear={clearFilters} onParamsChange={updateParams} params={params} /></CardContent></Card>
      {initialLoading ? <BillingListSkeleton /> : null}
      {listQuery.isError ? <BillingError onRetry={() => void listQuery.refetch()} /> : null}
      {list && list.data.length === 0 ? (hasActiveBillingFilters(params) ? <BillingNoResults onClear={clearFilters} /> : <BillingEmpty />) : null}
      {list && list.data.length > 0 ? <div aria-busy={listQuery.isPlaceholderData} className="space-y-4"><InvoiceList onSelect={(id) => void navigate({ pathname: `/app/billing/${id}`, search: location.search }, { state: { fromList: true } })} records={list.data} /><InvoicePagination meta={list.meta} onPageChange={(page) => updateParams({ page })} onPageSizeChange={(pageSize: InvoicePageSize) => updateParams({ pageSize, page: 1 })} /></div> : null}
      {invoiceId ? <InvoicePanel invoiceId={invoiceId} onClose={() => { if (navigationState?.fromList) void navigate(-1); else void navigate({ pathname: '/app/billing', search: location.search }, { replace: true }); }} /> : null}
    </div>
  );
}
