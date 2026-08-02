import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { ReportsSummary } from '@/entities/report/types';
import { formatUpdatedAt } from '@/features/dashboard/lib/dashboard';
import { apiEndpoints } from '@/services/api/endpoints';
import { resetMockDatabase } from '@/services/mocks/data';
import { handlers } from '@/services/mocks/handlers';

const analyticsMocks = vi.hoisted(() => ({ downloadReportCsv: vi.fn() }));

vi.mock('@/features/reports/lib/reportAnalytics', async (importOriginal) => ({
  ...(await importOriginal()),
  downloadReportCsv: analyticsMocks.downloadReportCsv,
}));

import { ReportsPage } from './ReportsPage';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetMockDatabase();
  vi.clearAllMocks();
});
afterAll(() => server.close());

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div>
      <output data-testid="location">{`${location.pathname}${location.search}`}</output>
      <button onClick={() => void navigate(-1)} type="button">
        Historial anterior
      </button>
      <button onClick={() => void navigate(1)} type="button">
        Historial siguiente
      </button>
    </div>
  );
}

function renderPage(initialEntries: string[] = ['/app/reports']) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route element={<ReportsPage />} path="/app/reports" />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function emptySummary(
  filters: ReportsSummary['filters'] = { period: '6m' },
): ReportsSummary {
  return {
    filters,
    generatedAt: '2026-08-01T12:00:00.000Z',
    metrics: { revenue: 0, targetAchievement: 0, newCustomers: 0, churnRate: 0 },
    planPerformance: [],
    trend: [],
  };
}

function populatedSummary(filters: ReportsSummary['filters']): ReportsSummary {
  return {
    ...emptySummary(),
    filters,
    trend: [
      {
        month: '2026-07',
        label: 'Jul',
        revenue: 12000,
        target: 10000,
        newCustomers: 8,
        churnedCustomers: 1,
        customerExposure: 80,
      },
    ],
  };
}

describe('ReportsPage', () => {
  it('shows the report generation time after the initial request settles', async () => {
    renderPage();

    expect(
      screen.getByText('Analiza el rendimiento por periodo y segmento de clientes.'),
    ).toBeInTheDocument();
    const description = await screen.findByText(/^Actualizado:/);

    expect(description.textContent).toBe(
      `${formatUpdatedAt(Date.parse('2026-08-01T12:00:00.000Z'))} | Analiza el rendimiento por periodo y segmento de clientes.`,
    );
  });

  it('loads report filters from the URL and serializes period changes', async () => {
    const user = userEvent.setup();
    renderPage(['/app/reports?period=12m&plan=growth']);

    expect(await screen.findByText('Rendimiento por plan')).toBeInTheDocument();
    expect(screen.getByLabelText('Plan del reporte')).toHaveValue('growth');

    await user.click(screen.getByRole('button', { name: '3 meses' }));

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/app/reports?period=3m&plan=growth',
      );
    });
  });

  it('replaces invalid report parameters with the canonical default URL', async () => {
    renderPage(['/app/reports?period=invalid&plan=unknown']);

    await screen.findByText('Rendimiento por plan');

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/app/reports');
    });
  });

  it('restores report filters when moving through browser history', async () => {
    const user = userEvent.setup();
    renderPage(['/app/reports?period=12m&plan=growth']);

    await screen.findByText('Rendimiento por plan');
    await user.click(screen.getByRole('button', { name: '3 meses' }));
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/app/reports?period=3m&plan=growth',
      );
    });

    await user.click(screen.getByRole('button', { name: 'Historial anterior' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '12 meses' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    await user.click(screen.getByRole('button', { name: 'Historial siguiente' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '3 meses' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  it('keeps settled results visible and marked busy while filters transition', async () => {
    const user = userEvent.setup();
    let releaseThreeMonthResponse: () => void = () => undefined;
    const threeMonthResponse = new Promise<void>((resolve) => {
      releaseThreeMonthResponse = resolve;
    });

    server.use(
      http.get(apiEndpoints.reports, async ({ request }) => {
        const period = new URL(request.url).searchParams.get('period') ?? '6m';

        if (period === '3m') {
          await threeMonthResponse;
        }

        return HttpResponse.json(populatedSummary({ period: period as '3m' | '6m' }));
      }),
    );
    renderPage();

    await screen.findByText('Rendimiento por plan');
    await user.click(screen.getByRole('button', { name: '3 meses' }));

    try {
      expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeDisabled();
      expect(
        screen.getByRole('region', { name: 'Resultados del reporte' }),
      ).toHaveAttribute('aria-busy', 'true');
    } finally {
      releaseThreeMonthResponse();
    }
  });

  it('keeps an empty settled response inside the busy region while filters transition', async () => {
    const user = userEvent.setup();
    let releaseThreeMonthResponse: () => void = () => undefined;
    const threeMonthResponse = new Promise<void>((resolve) => {
      releaseThreeMonthResponse = resolve;
    });

    server.use(
      http.get(apiEndpoints.reports, async ({ request }) => {
        const period = new URL(request.url).searchParams.get('period') ?? '6m';

        if (period === '3m') {
          await threeMonthResponse;
        }

        return HttpResponse.json(emptySummary({ period: period as '3m' | '6m' }));
      }),
    );
    renderPage();

    await screen.findByText('No hay datos para estos filtros');
    await user.click(screen.getByRole('button', { name: '3 meses' }));

    try {
      expect(
        screen.getByRole('region', { name: 'Resultados del reporte' }),
      ).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByText('No hay datos para estos filtros')).toBeInTheDocument();
    } finally {
      releaseThreeMonthResponse();
    }
  });

  it('keeps the header and filters available during initial loading', () => {
    let releaseResponse: () => void = () => undefined;
    const response = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });

    server.use(
      http.get(apiEndpoints.reports, async () => {
        await response;
        return HttpResponse.json(emptySummary());
      }),
    );
    renderPage();

    try {
      expect(screen.getByRole('heading', { name: 'Reportes' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '6 meses' })).toBeInTheDocument();
      expect(screen.getByLabelText('Plan del reporte')).toBeInTheDocument();
      expect(
        screen.getByRole('status', { name: 'Cargando reportes' }),
      ).toBeInTheDocument();
    } finally {
      releaseResponse();
    }
  });

  it('keeps the header and filters available when the report request fails and retries', async () => {
    const user = userEvent.setup();
    let calls = 0;

    server.use(
      http.get(apiEndpoints.reports, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(
              { code: 'REPORTS_UNAVAILABLE', message: 'No disponible.' },
              { status: 503 },
            )
          : HttpResponse.json(emptySummary());
      }),
    );
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'No se pudieron cargar los reportes' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reportes' })).toBeInTheDocument();
    expect(screen.getByLabelText('Plan del reporte')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reintentar reportes' }));

    expect(
      await screen.findByText('No hay datos para estos filtros'),
    ).toBeInTheDocument();
  });

  it('shows the empty report state and restores the default filters', async () => {
    const user = userEvent.setup();
    server.use(http.get(apiEndpoints.reports, () => HttpResponse.json(emptySummary())));
    renderPage(['/app/reports?period=3m&plan=growth']);

    expect(
      await screen.findByText('No hay datos para estos filtros'),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Restablecer filtros del reporte' }),
    );

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/app/reports');
    });
  });

  it('exports only the settled active three-month response', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Rendimiento por plan');
    await user.click(screen.getByRole('button', { name: '3 meses' }));
    await screen.findByRole('button', { name: 'Exportar CSV' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }));

    expect(analyticsMocks.downloadReportCsv).toHaveBeenCalledWith(
      expect.objectContaining({ filters: { period: '3m' } }),
    );
  });
});
