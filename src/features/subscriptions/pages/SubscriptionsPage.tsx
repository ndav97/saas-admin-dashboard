import { useEffect } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import type { SubscriptionListParams, SubscriptionPageSize } from '@/entities/subscription/types';
import { SubscriptionList } from '@/features/subscriptions/components/SubscriptionList';
import { SubscriptionMetrics } from '@/features/subscriptions/components/SubscriptionMetrics';
import { SubscriptionPagination } from '@/features/subscriptions/components/SubscriptionPagination';
import { SubscriptionPanel } from '@/features/subscriptions/components/SubscriptionPanel';
import { SubscriptionEmpty, SubscriptionError, SubscriptionListSkeleton, SubscriptionMetricsSkeleton, SubscriptionNoResults } from '@/features/subscriptions/components/SubscriptionStates';
import { SubscriptionToolbar } from '@/features/subscriptions/components/SubscriptionToolbar';
import { useSubscriptions, useSubscriptionSummary } from '@/features/subscriptions/hooks/useSubscriptions';
import { hasActiveSubscriptionFilters, readSubscriptionParams, toSubscriptionSearchParams } from '@/features/subscriptions/lib/subscriptionParams';
import { Card, CardContent, PageHeader } from '@/shared/ui';

function subscriptionSearch(params: SubscriptionListParams) {
  const query = toSubscriptionSearchParams(params).toString();
  return query ? `?${query}` : '';
}

export function SubscriptionsPage() {
  const location = useLocation();
  const navigationState = location.state as { fromList?: boolean } | null;
  const navigate = useNavigate();
  const { subscriptionId } = useParams();
  const [searchParams] = useSearchParams();
  const params = readSubscriptionParams(searchParams);
  const summaryQuery = useSubscriptionSummary();
  const listQuery = useSubscriptions(params);
  const list = listQuery.data;

  useEffect(() => {
    if (!list) return;
    const lastPage = Math.max(1, list.meta.totalPages);
    if (params.page <= lastPage) return;
    void navigate({ pathname: location.pathname, search: subscriptionSearch({ ...params, page: lastPage }) }, { replace: true });
  }, [list, location.pathname, navigate, params]);

  function updateParams(next: Partial<SubscriptionListParams>) {
    void navigate(
      { pathname: location.pathname, search: subscriptionSearch({ ...params, ...next }) },
      { state: navigationState },
    );
  }

  function clearFilters() {
    updateParams({ search: '', status: undefined, plan: undefined, page: 1 });
  }

  const initialLoading = listQuery.isPending && !listQuery.isPlaceholderData;

  return (
    <div className="space-y-6">
      <PageHeader title="Suscripciones" description={list ? `${list.meta.total} ${list.meta.total === 1 ? 'suscripcion registrada' : 'suscripciones registradas'}` : 'Gestiona planes, estados y capacidad contratada.'} />
      {summaryQuery.isPending ? <SubscriptionMetricsSkeleton /> : null}
      {summaryQuery.data ? <SubscriptionMetrics summary={summaryQuery.data} /> : null}
      {summaryQuery.isError ? <SubscriptionError onRetry={() => void summaryQuery.refetch()} /> : null}
      <Card><CardContent className="pt-5"><SubscriptionToolbar onClear={clearFilters} onParamsChange={updateParams} params={params} /></CardContent></Card>
      {initialLoading ? <SubscriptionListSkeleton /> : null}
      {listQuery.isError ? <SubscriptionError onRetry={() => void listQuery.refetch()} /> : null}
      {list && list.data.length === 0 ? (hasActiveSubscriptionFilters(params) ? <SubscriptionNoResults onClear={clearFilters} /> : <SubscriptionEmpty />) : null}
      {list && list.data.length > 0 ? <div aria-busy={listQuery.isPlaceholderData} className="space-y-4"><SubscriptionList onSelect={(id) => void navigate({ pathname: `/app/subscriptions/${id}`, search: location.search }, { state: { fromList: true } })} records={list.data} /><SubscriptionPagination meta={list.meta} onPageChange={(page) => updateParams({ page })} onPageSizeChange={(pageSize: SubscriptionPageSize) => updateParams({ pageSize, page: 1 })} /></div> : null}
      {subscriptionId ? <SubscriptionPanel onClose={() => { if (navigationState?.fromList) void navigate(-1); else void navigate({ pathname: '/app/subscriptions', search: location.search }, { replace: true }); }} subscriptionId={subscriptionId} /> : null}
    </div>
  );
}
