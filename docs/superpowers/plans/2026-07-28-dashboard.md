# Dashboard Principal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir el dashboard principal con datos de la API mock, filtros de periodo, exportacion CSV y estados asincronos completos.

**Architecture:** `DashboardPage` orquesta una consulta TanStack Query y estado local de periodo. La capa `api` encapsula HTTP, `lib` contiene transformaciones puras y los componentes visuales reciben datos por props sin conocer la red.

**Tech Stack:** React 19, TypeScript, TanStack Query, Recharts, MSW, Tailwind CSS, Vitest y Testing Library.

## Global Constraints

- Mantener el contrato `/api/dashboard`; solo ampliar su serie simulada a doce meses.
- No agregar dependencias.
- Periodos disponibles: `3m`, `6m` y `all`; el valor inicial es `6m`.
- Exportar solo los puntos visibles a `nimbus-dashboard-YYYY-MM-DD.csv`.
- Formatear moneda como USD con locale `es-PE`.
- Mantener legibilidad desde 320 px hasta escritorio ancho.
- Crear un unico commit de implementacion al cerrar la fase, segun el flujo solicitado por el usuario.

---

## File Map

- Create `src/features/dashboard/api/dashboardApi.ts`: acceso tipado al resumen.
- Create `src/features/dashboard/hooks/useDashboardSummary.ts`: consulta y cache.
- Create `src/features/dashboard/lib/dashboard.ts`: periodos, formatos y CSV.
- Create `src/features/dashboard/lib/dashboard.test.ts`: pruebas unitarias puras.
- Create `src/features/dashboard/components/MetricCard.tsx`: tarjeta de metrica.
- Create `src/features/dashboard/components/RevenueChart.tsx`: grafico de ingresos.
- Create `src/features/dashboard/components/PlanDistribution.tsx`: distribucion por plan.
- Create `src/features/dashboard/components/RecentCustomers.tsx`: clientes recientes responsive.
- Create `src/features/dashboard/components/DashboardStates.tsx`: carga, error y vacios.
- Create `src/features/dashboard/pages/DashboardPage.test.tsx`: integracion de la pantalla.
- Modify `src/features/dashboard/pages/DashboardPage.tsx`: composicion final.
- Modify `src/services/api/httpClient.ts`: resolver rutas relativas en pruebas y navegador.
- Modify `src/services/mocks/handlers.ts`: ampliar la serie a doce meses.
- Modify `src/services/mocks/handlers.test.ts`: actualizar el contrato esperado.
- Modify `README.md`: registrar la fase 5.

---

### Task 1: Transformaciones y exportacion

**Files:**
- Create: `src/features/dashboard/lib/dashboard.ts`
- Test: `src/features/dashboard/lib/dashboard.test.ts`

**Interfaces:**
- Consumes: `RevenuePoint` de `src/services/api/types.ts`.
- Produces: `DashboardPeriod`, `filterRevenueByPeriod`, `formatCurrency`, `formatPercent`, `buildDashboardCsv`, `downloadDashboardCsv`.

- [ ] **Step 1: Write failing tests for periods and formatting**

```tsx
expect(filterRevenueByPeriod(points, '3m')).toEqual(points.slice(-3));
expect(filterRevenueByPeriod(points, '6m')).toEqual(points.slice(-6));
expect(filterRevenueByPeriod(points, 'all')).toEqual(points);
expect(formatCurrency(9920)).toMatch(/9[.,]920/);
expect(formatPercent(16.7)).toMatch(/16[.,]7/);
```

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- --run src/features/dashboard/lib/dashboard.test.ts`
Expected: FAIL because `dashboard.ts` does not exist.

- [ ] **Step 3: Implement period and format helpers**

```ts
export type DashboardPeriod = '3m' | '6m' | 'all';

export function filterRevenueByPeriod(points: RevenuePoint[], period: DashboardPeriod) {
  if (period === 'all') return points;
  return points.slice(period === '3m' ? -3 : -6);
}

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

export const formatPercent = (value: number) =>
  new Intl.NumberFormat('es-PE', { style: 'percent', maximumFractionDigits: 1 }).format(value / 100);
```

- [ ] **Step 4: Write failing CSV test**

```ts
expect(buildDashboardCsv(points.slice(-3))).toBe(
  'Mes,Ingresos,Objetivo\nMay,31800,31000\nJun,34600,34000\nJul,38200,37000',
);
```

- [ ] **Step 5: Implement CSV creation and browser download**

```ts
export function buildDashboardCsv(points: RevenuePoint[]) {
  return ['Mes,Ingresos,Objetivo', ...points.map((point) =>
    `${point.month},${point.revenue},${point.target}`
  )].join('\n');
}

export function downloadDashboardCsv(points: RevenuePoint[], date = new Date()) {
  const blob = new Blob([buildDashboardCsv(points)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nimbus-dashboard-${date.toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
```

- [ ] **Step 6: Run unit tests and verify GREEN**

Run: `npm test -- --run src/features/dashboard/lib/dashboard.test.ts`
Expected: all dashboard utility tests pass.

### Task 2: Capa de consulta y serie historica

**Files:**
- Create: `src/features/dashboard/api/dashboardApi.ts`
- Create: `src/features/dashboard/hooks/useDashboardSummary.ts`
- Modify: `src/services/api/httpClient.ts`
- Modify: `src/services/mocks/handlers.ts`
- Modify: `src/services/mocks/handlers.test.ts`

**Interfaces:**
- Consumes: `apiRequest<T>`, `apiEndpoints.dashboard`, `DashboardSummary`.
- Produces: `getDashboardSummary(): Promise<DashboardSummary>` y `useDashboardSummary()`.

- [ ] **Step 1: Extend the mock contract test to require twelve months**

```ts
expect(summary.revenue).toHaveLength(12);
expect(summary.revenue.at(-1)?.month).toBe('Jul');
```

- [ ] **Step 2: Run the contract test and verify RED**

Run: `npm test -- --run src/services/mocks/handlers.test.ts`
Expected: FAIL because the response contains six revenue points.

- [ ] **Step 3: Add six earlier revenue points**

Add `Ago`, `Sep`, `Oct`, `Nov`, `Dic` and `Ene` before the existing `Feb` through `Jul` points. Preserve chronological order and the existing latest values.

- [ ] **Step 4: Add an HTTP client test through the page integration test**

The integration test must render `DashboardPage` under a fresh `QueryClientProvider` and MSW server, then expect `Resumen del negocio` and a value matching `/9[.,]920/` after loading. The initial run must fail because `dashboardApi` and the hook do not exist.

- [ ] **Step 5: Resolve relative API paths and implement the query**

```ts
// dashboardApi.ts
export const getDashboardSummary = () =>
  apiRequest<DashboardSummary>(apiEndpoints.dashboard);

// useDashboardSummary.ts
export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: getDashboardSummary,
  });
}
```

In `apiRequest`, resolve `path` with `new URL(path, window.location.origin)` before calling `fetch`, so Node tests and the browser use the same route.

- [ ] **Step 6: Run contract and integration tests**

Run: `npm test -- --run src/services/mocks/handlers.test.ts src/features/dashboard/pages/DashboardPage.test.tsx`
Expected: contract passes; integration remains RED only for missing visual composition.

### Task 3: Metricas, grafico y distribucion

**Files:**
- Create: `src/features/dashboard/components/MetricCard.tsx`
- Create: `src/features/dashboard/components/RevenueChart.tsx`
- Create: `src/features/dashboard/components/PlanDistribution.tsx`
- Test: `src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- `MetricCard` accepts `{ label, value, context, icon, tone }`.
- `RevenueChart` accepts `{ data: RevenuePoint[] }`.
- `PlanDistribution` accepts `{ data: DashboardSummary['planDistribution'] }`.

- [ ] **Step 1: Write failing render assertions**

```tsx
expect(await screen.findByText(/9[.,]920/)).toBeInTheDocument();
expect(screen.getByText('Ingresos vs. objetivo')).toBeInTheDocument();
expect(screen.getByText('Distribucion por plan')).toBeInTheDocument();
expect(screen.getByText('Enterprise')).toBeInTheDocument();
```

- [ ] **Step 2: Run the integration test and verify RED**

Run: `npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
Expected: FAIL on the first missing dashboard module.

- [ ] **Step 3: Implement metric cards**

Render four stable cards using design-system `Card`. Context copy must be derived from returned values, such as `Ingresos recurrentes mensuales`, `Cuentas con servicio activo`, `Cancelaciones sobre el total` and `Facturas por cobrar`.

- [ ] **Step 4: Implement the revenue chart**

Use `ResponsiveContainer`, `AreaChart`, `CartesianGrid`, `XAxis`, `YAxis`, `Tooltip`, `Area` and `Line` from Recharts. Revenue uses primary teal; target uses neutral gray with a dashed stroke. Include an `aria-label` summary on the chart container.

- [ ] **Step 5: Implement plan distribution**

Render a total, three labeled rows and proportional horizontal bars. Use distinct semantic colors for Starter, Growth and Enterprise; do not add a second chart library.

- [ ] **Step 6: Run integration tests and verify GREEN for these modules**

Run: `npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
Expected: metric, chart title and plan assertions pass.

### Task 4: Clientes recientes y estados asincronos

**Files:**
- Create: `src/features/dashboard/components/RecentCustomers.tsx`
- Create: `src/features/dashboard/components/DashboardStates.tsx`
- Test: `src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- `RecentCustomers` accepts `{ customers: Customer[] }`.
- `DashboardSkeleton` has no props.
- `DashboardError` accepts `{ onRetry: () => void }`.

- [ ] **Step 1: Write failing customer and loading assertions**

```tsx
expect(await screen.findByText('Olivia Martin')).toBeInTheDocument();
expect(screen.getByText('Northstar')).toBeInTheDocument();
expect(screen.getByText('Enterprise')).toBeInTheDocument();
```

Use a deferred MSW response in a separate test and assert `getByLabelText('Cargando dashboard')` before resolving it.

- [ ] **Step 2: Run integration tests and verify RED**

Run: `npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
Expected: FAIL because recent customers and loading geometry are absent.

- [ ] **Step 3: Implement recent customers**

Desktop renders semantic table columns `Cliente`, `Plan`, `Estado` and `Alta`. Mobile renders one row per customer with avatar, company, plan badge and status badge. Map `active`, `trial` and `canceled` to localized labels and badge tones.

- [ ] **Step 4: Implement loading and error states**

`DashboardSkeleton` mirrors header, four metric cards, chart, distribution and customer list dimensions. `DashboardError` uses a single bordered region with message and `Reintentar` button.

- [ ] **Step 5: Write and pass error retry test**

Override `/api/dashboard` to return status 500 until the error state appears. Replace the override with a successful handler before clicking `Reintentar`, then assert that the value matching `/9[.,]920/` eventually appears.

- [ ] **Step 6: Run integration tests and verify GREEN**

Run: `npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
Expected: customer, loading and retry tests pass.

### Task 5: Page composition, period control and CSV action

**Files:**
- Modify: `src/features/dashboard/pages/DashboardPage.tsx`
- Test: `src/features/dashboard/pages/DashboardPage.test.tsx`
- Modify: `README.md`

**Interfaces:**
- Consumes all outputs from Tasks 1-4.
- Produces the complete `/app/dashboard` experience.

- [ ] **Step 1: Write failing period interaction test**

```tsx
expect(await screen.findByText('Feb')).toBeInTheDocument();
await user.click(screen.getByRole('button', { name: '3 meses' }));
expect(screen.queryByText('Feb')).not.toBeInTheDocument();
expect(screen.getByText('May')).toBeInTheDocument();
```

- [ ] **Step 2: Write failing export test**

Stub `URL.createObjectURL`, click `Exportar CSV`, and assert that the generated blob contains exactly three data rows after selecting `3 meses`.

- [ ] **Step 3: Run tests and verify RED**

Run: `npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`
Expected: period and export assertions fail.

- [ ] **Step 4: Implement final page composition**

Use `PageHeader`, `SegmentedControl` and `Button` with `Download` icon. Default to `6m`, derive `visibleRevenue` with `useMemo`, pass it to the chart and export function, and disable export only when the series is empty.

- [ ] **Step 5: Update project status documentation**

Change the README state to: `Fase 5 completada: dashboard principal conectado a la API mock, con metricas, analitica, clientes recientes, filtros y exportacion CSV.`

- [ ] **Step 6: Run focused and full verification**

Run:

```bash
npm test -- --run
npm run lint
npm run typecheck
npm run build
```

Expected: all commands exit 0 without warnings from application code.

- [ ] **Step 7: Review requirements and create the phase commit**

Verify the spec checklist, inspect `git diff --stat`, then commit all phase implementation files:

```bash
git add README.md src/features/dashboard src/services/api/httpClient.ts src/services/mocks/handlers.ts src/services/mocks/handlers.test.ts
git commit -m "build dashboard overview"
```
