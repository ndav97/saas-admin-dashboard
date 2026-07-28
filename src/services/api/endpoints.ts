export const apiEndpoints = {
  health: '/api/health',
  dashboard: '/api/dashboard',
  customers: '/api/customers',
  customer: (customerId: string) => `/api/customers/${customerId}`,
  subscriptions: '/api/subscriptions',
  invoices: '/api/invoices',
  markInvoicePaid: (invoiceId: string) => `/api/invoices/${invoiceId}/pay`,
} as const;
