export type CustomerStatus = 'active' | 'trial' | 'canceled';

export type Customer = {
  id: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  plan: 'starter' | 'growth' | 'enterprise';
  createdAt: string;
};
