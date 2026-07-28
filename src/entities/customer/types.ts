export type CustomerStatus = 'active' | 'trial' | 'canceled';
export type CustomerPlan = 'starter' | 'growth' | 'enterprise';
export type CustomerPageSize = 5 | 10 | 20;

export type Customer = {
  id: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  plan: CustomerPlan;
  createdAt: string;
};

export type CustomerListParams = {
  search: string;
  status?: CustomerStatus;
  plan?: CustomerPlan;
  page: number;
  pageSize: CustomerPageSize;
};

export type CreateCustomerInput = Pick<Customer, 'name' | 'email' | 'company' | 'plan'>;
export type UpdateCustomerInput = Partial<CreateCustomerInput> & { status?: CustomerStatus };
