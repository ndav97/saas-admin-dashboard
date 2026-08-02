import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { useCreateCustomer } from '@/features/customers/hooks/useCustomers';
import { useReports } from '@/features/reports/hooks/useReports';
import { useUpdateSubscription } from '@/features/subscriptions/hooks/useSubscriptions';
import { apiEndpoints } from '@/services/api/endpoints';
import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

const server = setupServer(...handlers);
let reportRequests = 0;

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  server.events.on('request:start', ({ request }) => {
    if (new URL(request.url).pathname === apiEndpoints.reports) {
      reportRequests += 1;
    }
  });
});

beforeEach(() => {
  reportRequests = 0;
});

afterEach(() => {
  server.resetHandlers();
  resetMockDatabase();
});

afterAll(() => server.close());

function ReportsProbe() {
  const reportsQuery = useReports({ period: '6m' });
  const growth = reportsQuery.data?.planPerformance.find((row) => row.plan === 'growth');

  return (
    <div>
      <output data-testid="growth-customers">{growth?.customers ?? '-'}</output>
      <output data-testid="growth-active-subscriptions">
        {growth?.activeSubscriptions ?? '-'}
      </output>
      <output data-testid="growth-mrr">{growth?.mrr ?? '-'}</output>
    </div>
  );
}

function CustomerMutationProbe() {
  const mutation = useCreateCustomer();

  return (
    <button
      disabled={mutation.isPending}
      onClick={() =>
        void mutation.mutateAsync({
          name: 'Alex Morgan',
          email: 'alex@example.com',
          company: 'Example Co',
          plan: 'growth',
        })
      }
      type="button"
    >
      Create growth customer
    </button>
  );
}

function SubscriptionMutationProbe() {
  const mutation = useUpdateSubscription();

  return (
    <button
      disabled={mutation.isPending}
      onClick={() =>
        void mutation.mutateAsync({
          subscriptionId: 'sub_002',
          input: { plan: 'growth', status: 'paused', seats: 15 },
        })
      }
      type="button"
    >
      Pause growth subscription
    </button>
  );
}

function renderCacheCoherence() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ReportsProbe />
      <CustomerMutationProbe />
      <SubscriptionMutationProbe />
    </QueryClientProvider>,
  );
}

describe('reports cache coherence', () => {
  it('refetches current customer counts after a customer write', async () => {
    const user = userEvent.setup();
    renderCacheCoherence();

    await waitFor(() => expect(screen.getByTestId('growth-customers')).toHaveTextContent('5'));
    expect(reportRequests).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Create growth customer' }));

    await waitFor(() => expect(screen.getByTestId('growth-customers')).toHaveTextContent('6'));
    expect(reportRequests).toBe(2);
  });

  it('refetches active subscription counts and MRR after a subscription write', async () => {
    const user = userEvent.setup();
    renderCacheCoherence();

    await waitFor(() => {
      expect(screen.getByTestId('growth-active-subscriptions')).toHaveTextContent('3');
      expect(screen.getByTestId('growth-mrr')).toHaveTextContent('2070');
    });
    expect(reportRequests).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Pause growth subscription' }));

    await waitFor(() => {
      expect(screen.getByTestId('growth-active-subscriptions')).toHaveTextContent('2');
      expect(screen.getByTestId('growth-mrr')).toHaveTextContent('1380');
    });
    expect(reportRequests).toBe(2);
  });
});
