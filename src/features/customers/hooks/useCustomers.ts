import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type {
  CreateCustomerInput,
  CustomerListParams,
  UpdateCustomerInput,
} from '@/entities/customer/types';
import {
  createCustomer,
  getCustomer,
  getCustomers,
  updateCustomer,
} from '@/features/customers/api/customersApi';

export const customerKeys = {
  all: ['customers'] as const,
  lists: () => ['customers', 'list'] as const,
  list: (params: CustomerListParams) => ['customers', 'list', params] as const,
  details: () => ['customers', 'detail'] as const,
  detail: (customerId: string) => ['customers', 'detail', customerId] as const,
};

export function useCustomers(params: CustomerListParams) {
  return useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => getCustomers(params),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(customerId?: string) {
  return useQuery({
    queryKey: customerKeys.detail(customerId ?? ''),
    queryFn: () => getCustomer(customerId as string),
    enabled: Boolean(customerId),
  });
}

function useCustomerMutationInvalidation() {
  const queryClient = useQueryClient();

  return (customerId: string, customer: Awaited<ReturnType<typeof getCustomer>>) => {
    queryClient.setQueryData(customerKeys.detail(customerId), customer);
    void queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  };
}

export function useCreateCustomer() {
  const updateCustomerCache = useCustomerMutationInvalidation();

  return useMutation({
    mutationFn: (input: CreateCustomerInput) => createCustomer(input),
    onSuccess: (customer) => updateCustomerCache(customer.id, customer),
  });
}

export function useUpdateCustomer() {
  const updateCustomerCache = useCustomerMutationInvalidation();

  return useMutation({
    mutationFn: ({ customerId, input }: { customerId: string; input: UpdateCustomerInput }) =>
      updateCustomer(customerId, input),
    onSuccess: (customer) => updateCustomerCache(customer.id, customer),
  });
}
