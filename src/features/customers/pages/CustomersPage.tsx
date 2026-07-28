import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import type { CustomerListParams, CustomerPageSize } from '@/entities/customer/types';
import { CustomerList } from '@/features/customers/components/CustomerList';
import { CustomerPagination } from '@/features/customers/components/CustomerPagination';
import { CustomerPanel } from '@/features/customers/components/CustomerPanel';
import {
  CustomersEmpty,
  CustomersError,
  CustomersNoResults,
  CustomersSkeleton,
} from '@/features/customers/components/CustomersStates';
import { CustomerToolbar } from '@/features/customers/components/CustomerToolbar';
import { useCustomers } from '@/features/customers/hooks/useCustomers';
import {
  hasActiveCustomerFilters,
  readCustomerParams,
  toCustomerSearchParams,
} from '@/features/customers/lib/customerParams';
import { Button, Card, CardContent, PageHeader } from '@/shared/ui';

function customerSearch(params: CustomerListParams) {
  const query = toCustomerSearchParams(params).toString();

  return query ? `?${query}` : '';
}

export function CustomersPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { customerId } = useParams();
  const [searchParams] = useSearchParams();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createdCustomerId, setCreatedCustomerId] = useState<string>();
  const params = readCustomerParams(searchParams);
  const customersQuery = useCustomers(params);
  const customers = customersQuery.data;

  useEffect(() => {
    if (
      !customers ||
      customers.meta.totalPages === 0 ||
      params.page <= customers.meta.totalPages
    ) {
      return;
    }

    void navigate(
      {
        pathname: location.pathname,
        search: customerSearch({ ...params, page: customers.meta.totalPages }),
      },
      { replace: true },
    );
  }, [customers, location.pathname, navigate, params]);

  function updateParams(nextParams: Partial<CustomerListParams>) {
    void navigate({
      pathname: location.pathname,
      search: customerSearch({ ...params, ...nextParams }),
    });
  }

  function clearFilters() {
    updateParams({ search: '', status: undefined, plan: undefined, page: 1 });
  }

  function selectCustomer(id: string) {
    if (createdCustomerId !== id) {
      setCreatedCustomerId(undefined);
    }

    void navigate({ pathname: `/app/customers/${id}`, search: location.search });
  }

  function closeDetail() {
    setCreatedCustomerId(undefined);
    void navigate({ pathname: '/app/customers', search: location.search }, { replace: true });
  }

  function handleCreated(id: string) {
    setIsCreateOpen(false);
    setCreatedCustomerId(id);
    void navigate({ pathname: `/app/customers/${id}`, search: location.search });
  }

  const isInitialLoading = customersQuery.isPending && !customersQuery.isPlaceholderData;
  const shouldShowCreatedConfirmation = createdCustomerId === customerId;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        description={
          customers
            ? `${customers.meta.total} ${customers.meta.total === 1 ? 'cliente registrado' : 'clientes registrados'}`
            : 'Gestiona las cuentas de tu espacio de trabajo.'
        }
        actions={
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Nuevo cliente
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <CustomerToolbar
            onClear={clearFilters}
            onParamsChange={updateParams}
            params={params}
          />
        </CardContent>
      </Card>

      {isInitialLoading ? <CustomersSkeleton /> : null}
      {customersQuery.isError && !customers ? (
        <CustomersError onRetry={() => void customersQuery.refetch()} />
      ) : null}
      {customers && customers.data.length === 0 ? (
        hasActiveCustomerFilters(params) ? (
          <CustomersNoResults onClear={clearFilters} />
        ) : (
          <CustomersEmpty onCreate={() => setIsCreateOpen(true)} />
        )
      ) : null}
      {customers && customers.data.length > 0 ? (
        <div aria-busy={customersQuery.isPlaceholderData} className="space-y-4">
          <CustomerList customers={customers.data} onSelect={selectCustomer} />
          <CustomerPagination
            meta={customers.meta}
            onPageChange={(page) => updateParams({ page })}
            onPageSizeChange={(pageSize: CustomerPageSize) => updateParams({ pageSize, page: 1 })}
          />
        </div>
      ) : null}

      {customerId ? (
        <CustomerPanel
          customerId={customerId}
          mode="detail"
          onClose={closeDetail}
          onCreated={handleCreated}
          successMessage={
            shouldShowCreatedConfirmation ? 'Cliente creado correctamente.' : undefined
          }
        />
      ) : isCreateOpen ? (
        <CustomerPanel
          mode="create"
          onClose={() => setIsCreateOpen(false)}
          onCreated={handleCreated}
        />
      ) : null}
    </div>
  );
}
