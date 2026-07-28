export type InvoiceStatus = 'paid' | 'pending' | 'overdue';

export type Invoice = {
  id: string;
  customerId: string;
  amount: number;
  currency: 'USD';
  status: InvoiceStatus;
  issuedAt: string;
  dueAt: string;
};
