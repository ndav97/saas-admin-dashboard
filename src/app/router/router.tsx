import { createBrowserRouter, Navigate } from 'react-router';

import { AppLayout } from '@/shared/components/layouts/AppLayout';
import { AuthLayout } from '@/shared/components/layouts/AuthLayout';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { NotFoundPage } from '@/shared/components/feedback/NotFoundPage';

async function loadCustomersRoute() {
  const { CustomersPage } = await import('@/features/customers/pages/CustomersPage');

  return { Component: CustomersPage };
}

async function loadSubscriptionsRoute() {
  const { SubscriptionsPage } =
    await import('@/features/subscriptions/pages/SubscriptionsPage');

  return { Component: SubscriptionsPage };
}

async function loadBillingRoute() {
  const { BillingPage } = await import('@/features/billing/pages/BillingPage');

  return { Component: BillingPage };
}

async function loadReportsRoute() {
  const { ReportsPage } = await import('@/features/reports/pages/ReportsPage');

  return { Component: ReportsPage };
}

async function loadSettingsRoute() {
  const { SettingsPage } = await import('@/features/settings/pages/SettingsPage');

  return { Component: SettingsPage };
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
      { path: 'subscriptions', lazy: loadSubscriptionsRoute },
      { path: 'subscriptions/:subscriptionId', lazy: loadSubscriptionsRoute },
      { path: 'billing', lazy: loadBillingRoute },
      { path: 'billing/:invoiceId', lazy: loadBillingRoute },
      { path: 'reports', lazy: loadReportsRoute },
      { path: 'settings', lazy: loadSettingsRoute },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
