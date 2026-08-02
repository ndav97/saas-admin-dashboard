export const apiEndpoints = {
  health: '/api/health',
  dashboard: '/api/dashboard',
  reports: '/api/reports',
  customers: '/api/customers',
  customer: (customerId: string) => `/api/customers/${customerId}`,
  subscriptions: '/api/subscriptions',
  subscriptionSummary: '/api/subscriptions/summary',
  subscription: (id: string) => `/api/subscriptions/${id}`,
  billingSummary: '/api/billing/summary',
  invoices: '/api/invoices',
  invoice: (id: string) => `/api/invoices/${id}`,
  markInvoicePaid: (invoiceId: string) => `/api/invoices/${invoiceId}/pay`,
} as const;
