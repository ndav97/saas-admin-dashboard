# Reports Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a responsive executive reports module with URL-driven period and plan filters, typed mock aggregation, accessible charts, current plan performance, and filtered CSV export.

**Architecture:** A bounded `reports` feature owns query parameters, API access, pure analytics, presentation components, and page orchestration. MSW combines deterministic plan-level history with the current mock customer and subscription database; TanStack Query caches each normalized filter set and invalidates current report snapshots after related mutations.

**Tech Stack:** React 19, TypeScript, React Router, TanStack Query, Recharts (pre-existing), MSW, Tailwind CSS, Vitest, Testing Library. This phase adds only `@testing-library/dom` as a direct development dependency; npm continues to resolve Recharts' `react-is` runtime peer.

## Global Constraints

- Keep `/app/reports` and load it lazily.
- Support `period=3m|6m|12m`, defaulting to `6m`, and optional `plan=starter|growth|enterprise`.
- Support responsive layouts from 320 px without horizontal page overflow.
- Charts must expose complete text summaries and not rely on color alone.
- Export only the currently visible monthly trend as CSV.
- Do not add direct production dependencies. Recharts is pre-existing, its `react-is` runtime peer remains npm-resolved, and the only direct dependency added by this phase is `@testing-library/dom` as a development dependency.
- Do not implement custom ranges, saved reports, scheduling, PDF export, forecasting, or a report builder.
- Create no intermediate commits; documentation and code ship in one phase commit and are then pushed to `origin/main`.

---

## File Structure

### New files

- `src/entities/report/types.ts`: report filters, trend, metrics, and plan performance contracts.
- `src/features/reports/lib/reportParams.ts`: URL parsing and serialization.
- `src/features/reports/lib/reportParams.test.ts`: URL contract tests.
- `src/features/reports/lib/reportAnalytics.ts`: history aggregation, metrics, plan performance, CSV, and download helpers.
- `src/features/reports/lib/reportAnalytics.test.ts`: analytics and CSV tests.
- `src/features/reports/api/reportsApi.ts`: typed GET request.
- `src/features/reports/api/reportsApi.test.ts`: request URL and response tests.
- `src/features/reports/hooks/useReports.ts`: query keys and report query.
- `src/features/reports/components/ReportFilters.tsx`: period and plan controls.
- `src/features/reports/components/ReportMetrics.tsx`: four summary cards.
- `src/features/reports/components/RevenuePerformanceChart.tsx`: revenue and target chart.
- `src/features/reports/components/CustomerMovementChart.tsx`: acquisition and cancellation bars.
- `src/features/reports/components/PlanPerformance.tsx`: desktop table and mobile rows.
- `src/features/reports/components/ReportStates.tsx`: skeleton, error, and empty states.
- `src/features/reports/components/ReportsPresentation.test.tsx`: accessible chart and plan presentation tests.
- `src/features/reports/pages/ReportsPage.test.tsx`: page integration tests.

### Modified files

- `src/services/mocks/data.ts`: deterministic plan-level report history.
- `src/services/mocks/handlers.ts`: `GET /api/reports` aggregation.
- `src/services/mocks/handlers.test.ts`: report endpoint contract tests.
- `src/services/api/endpoints.ts`: reports endpoint.
- `src/app/router/router.tsx`: lazy reports route.
- `src/features/customers/hooks/useCustomers.ts`: invalidate report snapshots after customer mutations.
- `src/features/subscriptions/hooks/useSubscriptions.ts`: invalidate report snapshots after subscription mutations.
- `README.md`: endpoint and completed-phase summary.
- `package.json`: add `@testing-library/dom` as a development dependency.
- `package-lock.json`: lock the `@testing-library/dom` development dependency.

---

### Task 1: Domain Contracts, URL Filters, And Pure Analytics

**Files:**
- Create: `src/entities/report/types.ts`
- Create: `src/features/reports/lib/reportParams.ts`
- Create: `src/features/reports/lib/reportParams.test.ts`
- Create: `src/features/reports/lib/reportAnalytics.ts`
- Create: `src/features/reports/lib/reportAnalytics.test.ts`

**Interfaces:**
- Produces: `ReportPeriod`, `ReportFilters`, `ReportHistoryPoint`, `ReportTrendPoint`, `PlanPerformance`, `ReportsSummary`.
- Produces: `readReportParams(searchParams)`, `toReportSearchParams(filters)`.
- Produces: `buildReportsSummary(history, customers, subscriptions, filters, generatedAt)`, `serializeReportCsv(summary)`, `reportCsvFilename(filters)`, `downloadReportCsv(summary)`.

- [ ] **Step 1: Write URL tests**

```ts
expect(readReportParams(new URLSearchParams())).toEqual({ period: '6m' });
expect(readReportParams(new URLSearchParams('period=12m&plan=growth'))).toEqual({
  period: '12m',
  plan: 'growth',
});
expect(readReportParams(new URLSearchParams('period=bad&plan=bad'))).toEqual({ period: '6m' });
expect(toReportSearchParams({ period: '6m' }).toString()).toBe('');
```

- [ ] **Step 2: Run URL tests and verify failure**

Run: `npm test -- --run src/features/reports/lib/reportParams.test.ts`

Expected: FAIL because `reportParams.ts` and report contracts do not exist.

- [ ] **Step 3: Implement report contracts and URL helpers**

```ts
export function readReportParams(searchParams: URLSearchParams): ReportFilters {
  const period = periods.includes(searchParams.get('period') as ReportPeriod)
    ? (searchParams.get('period') as ReportPeriod)
    : '6m';
  const plan = plans.includes(searchParams.get('plan') as CustomerPlan)
    ? (searchParams.get('plan') as CustomerPlan)
    : undefined;
  return { period, plan };
}
```

Serialize only non-default values.

- [ ] **Step 4: Write analytics and CSV tests**

Use a two-month fixture with starter and growth plan values. Assert plan aggregation, period slicing, zero-safe target achievement and churn, current active subscription MRR, RFC-compatible escaping, and `reporte-saas-6m-todos.csv` naming.

```ts
const summary = buildReportsSummary(history, customers, subscriptions, { period: '3m', plan: 'growth' }, generatedAt);
expect(summary.filters).toEqual({ period: '3m', plan: 'growth' });
expect(summary.trend.map((point) => point.revenue)).toEqual([160, 180]);
expect(summary.metrics.targetAchievement).toBe(80);
expect(serializeReportCsv(summary)).toContain('Periodo,Ingresos,Objetivo,Cumplimiento,Nuevos clientes,Cancelaciones');
```

- [ ] **Step 5: Run analytics tests and verify failure**

Run: `npm test -- --run src/features/reports/lib/reportAnalytics.test.ts`

Expected: FAIL because analytics functions do not exist.

- [ ] **Step 6: Implement aggregation and CSV utilities**

Aggregate selected plans per month, take the last `3`, `6`, or `12` points, sum revenue, target, acquisitions, cancellations, and customer exposure, then calculate percentages with zero guards and two-decimal rounding. Derive plan performance from current entities using the shared prices `{ starter: 190, growth: 690, enterprise: 2490 }`.

CSV fulfillment per row:

```ts
const achievement = point.target ? (point.revenue / point.target) * 100 : 0;
return [point.label, point.revenue, point.target, achievement.toFixed(2), point.newCustomers, point.churnedCustomers]
  .map(escapeCsvCell)
  .join(',');
```

- [ ] **Step 7: Run Task 1 tests**

Run: `npm test -- --run src/features/reports/lib/reportParams.test.ts src/features/reports/lib/reportAnalytics.test.ts`

Expected: PASS.

---

### Task 2: Mock Report Data And API Contract

**Files:**
- Modify: `src/services/mocks/data.ts`
- Modify: `src/services/api/endpoints.ts`
- Modify: `src/services/mocks/handlers.ts`
- Modify: `src/services/mocks/handlers.test.ts`
- Create: `src/features/reports/api/reportsApi.ts`
- Create: `src/features/reports/api/reportsApi.test.ts`

**Interfaces:**
- Consumes: `ReportHistoryPoint`, `ReportsSummary`, `readReportParams`, `buildReportsSummary`.
- Produces: `apiEndpoints.reports` and `getReports(filters): Promise<ReportsSummary>`.

- [ ] **Step 1: Write failing MSW contract tests**

```ts
const response = await fetch(`${apiOrigin}/api/reports?period=3m&plan=growth`);
const report = (await response.json()) as ReportsSummary;
expect(report.filters).toEqual({ period: '3m', plan: 'growth' });
expect(report.trend).toHaveLength(3);
expect(report.planPerformance.map((row) => row.plan)).toEqual(['growth']);
```

Also mutate a growth subscription status to `paused` before a request and assert active subscription count and MRR decrease. Assert invalid values normalize to `{ period: '6m' }`.

- [ ] **Step 2: Run handler tests and verify failure**

Run: `npm test -- --run src/services/mocks/handlers.test.ts`

Expected: FAIL with an unhandled `/api/reports` request.

- [ ] **Step 3: Add deterministic twelve-month history and handler**

Create twelve monthly points from August 2025 through July 2026. Every point carries `starter`, `growth`, and `enterprise` values for revenue, target, acquisitions, cancellations, and exposure. Export this immutable fixture separately from `mockDatabase` because report history is read-only.

```ts
http.get(apiEndpoints.reports, ({ request }) => {
  const filters = readReportParams(new URL(request.url).searchParams);
  return HttpResponse.json(
    buildReportsSummary(reportHistoryFixtures, mockDatabase.customers, mockDatabase.subscriptions, filters, '2026-08-01T12:00:00.000Z'),
  );
});
```

- [ ] **Step 4: Write API client test**

Spy on the MSW request URL and assert `getReports({ period: '12m', plan: 'enterprise' })` sends `/api/reports?period=12m&plan=enterprise` and returns typed data.

- [ ] **Step 5: Implement API client and run Task 2 tests**

```ts
export function getReports(filters: ReportFilters): Promise<ReportsSummary> {
  const query = toReportSearchParams(filters).toString();
  return apiRequest<ReportsSummary>(query ? `${apiEndpoints.reports}?${query}` : apiEndpoints.reports);
}
```

Run: `npm test -- --run src/services/mocks/handlers.test.ts src/features/reports/api/reportsApi.test.ts`

Expected: PASS.

---

### Task 3: Query Hook And Presentational Components

**Files:**
- Create: `src/features/reports/hooks/useReports.ts`
- Create: `src/features/reports/components/ReportFilters.tsx`
- Create: `src/features/reports/components/ReportMetrics.tsx`
- Create: `src/features/reports/components/RevenuePerformanceChart.tsx`
- Create: `src/features/reports/components/CustomerMovementChart.tsx`
- Create: `src/features/reports/components/PlanPerformance.tsx`
- Create: `src/features/reports/components/ReportStates.tsx`
- Create: `src/features/reports/components/ReportsPresentation.test.tsx`

**Interfaces:**
- Consumes: `getReports`, report domain contracts, shared `Button`, `Card`, `Select`, `SegmentedControl`, `Skeleton`, and dashboard formatting helpers.
- Produces: `reportsKeys`, `useReports(filters)`, and focused presentational components.

- [ ] **Step 1: Write failing presentation tests**

Render both charts with two points and assert their `role="img"` names contain every month and value. Render `PlanPerformance` and assert the desktop table headers plus mobile accessible row labels. Render `ReportFilters` and assert period and plan callbacks receive normalized values.

- [ ] **Step 2: Run presentation tests and verify failure**

Run: `npm test -- --run src/features/reports/components/ReportsPresentation.test.tsx`

Expected: FAIL because report components do not exist.

- [ ] **Step 3: Implement query hook**

```ts
export const reportsKeys = {
  all: ['reports'] as const,
  summary: (filters: ReportFilters) => ['reports', 'summary', filters] as const,
};

export function useReports(filters: ReportFilters) {
  return useQuery({
    queryKey: reportsKeys.summary(filters),
    queryFn: () => getReports(filters),
    placeholderData: keepPreviousData,
  });
}
```

- [ ] **Step 4: Implement filters, metrics, and states**

Use existing design-system controls. Keep the plan label visible to assistive technology, use a four-column responsive metric grid, preserve skeleton dimensions, and provide retry and empty actions with explicit labels.

- [ ] **Step 5: Implement accessible charts and plan performance**

Use Recharts `AreaChart` for revenue and target and `BarChart` for new and canceled customers. Render complete values into `aria-label`. Use `hidden md:block` for the table and `md:hidden` for mobile rows; do not nest cards.

- [ ] **Step 6: Run Task 3 tests**

Run: `npm test -- --run src/features/reports/components/ReportsPresentation.test.tsx`

Expected: PASS.

---

### Task 4: Reports Page And Route Integration

**Files:**
- Replace: `src/features/reports/pages/ReportsPage.tsx`
- Create: `src/features/reports/pages/ReportsPage.test.tsx`
- Modify: `src/app/router/router.tsx`

**Interfaces:**
- Consumes: `readReportParams`, `toReportSearchParams`, `useReports`, report components, and `downloadReportCsv`.
- Produces: a complete route-compatible `ReportsPage`.

- [ ] **Step 1: Write failing page integration tests**

Cover:

```ts
renderPage('/app/reports?period=12m&plan=growth');
expect(await screen.findByText('Rendimiento por plan')).toBeInTheDocument();
expect(screen.getByLabelText('Plan del reporte')).toHaveValue('growth');
await user.click(screen.getByRole('button', { name: '3 meses' }));
expect(screen.getByTestId('location')).toHaveTextContent('/app/reports?period=3m&plan=growth');
```

Also cover invalid parameter normalization, back/forward restoration, filter-transition busy state, API error retry, empty history, and export using the active three-month response.

- [ ] **Step 2: Run page tests and verify failure**

Run: `npm test -- --run src/features/reports/pages/ReportsPage.test.tsx`

Expected: FAIL because the placeholder lacks report behavior.

- [ ] **Step 3: Implement page orchestration**

Read filters from `useSearchParams`, navigate using serialized filters, render the header and controls regardless of query state, and wrap results in `aria-busy={query.isPlaceholderData}`. Export calls `downloadReportCsv(query.data)` only when current data exists and the query is settled.

- [ ] **Step 4: Lazy-load the reports route**

```ts
async function loadReportsRoute() {
  const { ReportsPage } = await import('@/features/reports/pages/ReportsPage');
  return { Component: ReportsPage };
}
```

Replace the eager import and route element with `{ path: 'reports', lazy: loadReportsRoute }`.

- [ ] **Step 5: Run Task 4 tests**

Run: `npm test -- --run src/features/reports/pages/ReportsPage.test.tsx`

Expected: PASS.

---

### Task 5: Cross-Module Cache Coherence And Documentation

**Files:**
- Modify: `src/features/customers/hooks/useCustomers.ts`
- Modify: `src/features/subscriptions/hooks/useSubscriptions.ts`
- Modify: related hook or page tests when necessary
- Modify: `README.md`

**Interfaces:**
- Consumes: root query key `['reports']`.
- Produces: current plan performance that refreshes after customer and subscription writes.

- [ ] **Step 1: Add failing invalidation assertions**

Extend existing mutation tests or page tests to seed a report query, perform a customer or subscription mutation, and assert that a subsequent reports request reflects current customers, active subscriptions, and MRR.

- [ ] **Step 2: Run focused tests and verify failure**

Run: `npm test -- --run src/features/customers src/features/subscriptions src/features/reports`

Expected: FAIL because report queries remain cached after related writes.

- [ ] **Step 3: Invalidate reports after relevant writes**

Add this invalidation alongside existing customer, subscription, and dashboard invalidations:

```ts
void queryClient.invalidateQueries({ queryKey: ['reports'] });
```

Apply it after customer create/update and subscription update success.

- [ ] **Step 4: Update README**

Add `GET /api/reports`, document period and plan aggregation, and change current state to `Fase 8 completada: modulo de reportes...`.

- [ ] **Step 5: Run focused regression tests**

Run: `npm test -- --run src/features/customers src/features/subscriptions src/features/reports src/services/mocks/handlers.test.ts`

Expected: PASS.

---

### Task 6: Full Verification, Visual QA, Commit, And Push

**Files:**
- Modify only files required to fix verification findings.

**Interfaces:**
- Produces: verified phase commit on `main`, synchronized with `origin/main`.

- [ ] **Step 1: Run deterministic test suite**

Run: `npm test -- --run --maxWorkers=1`

Expected: all test files and tests pass.

- [ ] **Step 2: Run static verification**

Run: `npm run lint`

Run: `npm run typecheck`

Run: `npm run build`

Expected: all commands exit `0`; build emits a separate lazy Reports chunk.

- [ ] **Step 3: Run responsive visual QA**

Start Vite on an available LAN host and inspect `/app/reports` at approximately `1280x800`, `768x900`, and `390x844`. Confirm charts render nonblank, filters wrap, mobile plan rows replace the table, text does not overlap, and the page has no horizontal overflow.

- [ ] **Step 4: Review the complete phase diff**

Run: `git diff --check`

Run: `git status --short`

Confirm no generated build output, temporary files, unrelated changes, or credentials are included.

- [ ] **Step 5: Create the single phase commit**

```bash
git add README.md package.json package-lock.json docs/superpowers/specs/2026-08-01-reports-module-design.md docs/superpowers/plans/2026-08-01-reports-module.md src
git commit -m "build reports module"
```

- [ ] **Step 6: Push and verify synchronization**

Run: `git push origin main`

Run: `git status -sb`

Run: `git rev-list --left-right --count origin/main...main`

Expected: clean `main...origin/main` and `0 0` divergence.
