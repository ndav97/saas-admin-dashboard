import type {
  CreateCustomerInput,
  Customer,
  CustomerListParams,
  UpdateCustomerInput,
} from '@/entities/customer/types';
import { toCustomerSearchParams } from '@/features/customers/lib/customerParams';
import { apiEndpoints } from '@/services/api/endpoints';
import { apiRequest } from '@/services/api/httpClient';
import type { PaginatedResponse } from '@/services/api/types';

export function getCustomers(params: CustomerListParams): Promise<PaginatedResponse<Customer>> {
  const searchParams = toCustomerSearchParams(params);
  const query = searchParams.toString();
  const path = query ? `${apiEndpoints.customers}?${query}` : apiEndpoints.customers;

  return apiRequest<PaginatedResponse<Customer>>(path);
}

export function getCustomer(customerId: string): Promise<Customer> {
  return apiRequest<Customer>(apiEndpoints.customer(customerId));
}

export function createCustomer(input: CreateCustomerInput): Promise<Customer> {
  return apiRequest<Customer>(apiEndpoints.customers, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCustomer(
  customerId: string,
  input: UpdateCustomerInput,
): Promise<Customer> {
  return apiRequest<Customer>(apiEndpoints.customer(customerId), {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
