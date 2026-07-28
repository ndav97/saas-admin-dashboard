import { createBrowserRouter, Navigate } from 'react-router';

import { AppLayout } from '@/shared/components/layouts/AppLayout';
import { AuthLayout } from '@/shared/components/layouts/AuthLayout';
import { BillingPage } from '@/features/billing/pages/BillingPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ReportsPage } from '@/features/reports/pages/ReportsPage';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { SubscriptionsPage } from '@/features/subscriptions/pages/SubscriptionsPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { NotFoundPage } from '@/shared/components/feedback/NotFoundPage';

async function loadCustomersRoute() {
  const { CustomersPage } = await import('@/features/customers/pages/CustomersPage');

  return { Component: CustomersPage };
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/app/dashboard" replace />,
  },
  {
    path: '/login',
    element: <AuthLayout />,
    children: [{ index: true, element: <LoginPage /> }],
  },
  {
    path: '/app',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/app/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'customers', lazy: loadCustomersRoute },
      { path: 'customers/:customerId', lazy: loadCustomersRoute },
      { path: 'subscriptions', element: <SubscriptionsPage /> },
      { path: 'billing', element: <BillingPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
