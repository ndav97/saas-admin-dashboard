# Reports Module Design

## Objective

Replace the `/app/reports` placeholder with an executive analytics workspace that demonstrates data aggregation, URL-driven filtering, accessible data visualization, responsive presentation, and client-side export. The module must remain consistent with the existing feature-based architecture, typed mock API, design system, and testing conventions.

## Product Scope

The report answers four operational questions for a SaaS administrator:

1. How much revenue was generated during the selected period?
2. How closely did revenue track the target?
3. How many customers were acquired or lost?
4. Which plans contribute most to the current business?

The first release supports preset periods and plan segmentation. It is an analysis surface, not a report builder.

Dependency note: Recharts was already present in the application before this phase. Its `react-is` runtime peer remains resolved by npm without becoming a direct dependency. The only direct dependency introduced by this phase is `@testing-library/dom` as a development dependency for test support.

## Route And Navigation

- Keep the existing route at `/app/reports`.
- Convert the route to lazy loading, matching Customers, Subscriptions, and Billing.
- Preserve the existing sidebar item and label.
- Store filters in query parameters so browser navigation and copied URLs restore the view.

Supported query parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `period` | `3m`, `6m`, `12m` | `6m` |
| `plan` | `starter`, `growth`, `enterprise` | omitted, meaning all plans |

Invalid values fall back to defaults. Selecting the default period or all plans removes unnecessary query parameters where possible.

## Page Composition

### Header And Filters

The page header uses the title `Reportes` and a short description that includes the last update time. Its actions contain:

- A segmented control for `3 meses`, `6 meses`, and `12 meses`.
- A plan select for `Todos los planes`, `Starter`, `Growth`, and `Enterprise`.
- An `Exportar CSV` command with a download icon.

Controls wrap cleanly on narrow screens without introducing horizontal page overflow. Export is disabled while data is unavailable or empty.

### Summary Metrics

Show four compact metric cards:

- `Ingresos`: total recognized revenue in the filtered history.
- `Cumplimiento`: filtered revenue divided by filtered target.
- `Nuevos clientes`: sum of acquisitions in the filtered history.
- `Churn`: cancellations divided by customer exposure for the filtered history.

Each card includes a concise context label and an icon. Values use the existing currency and percentage presentation conventions.

### Revenue Performance

An accessible responsive chart compares monthly revenue with the monthly target. The chart includes:

- Revenue as the primary area or line.
- Target as a neutral dashed line.
- Currency-formatted tooltip values.
- A concise latest-period summary in the card header.
- A text equivalent in the chart accessible name.

### Customer Movement

A second responsive chart compares monthly new and canceled customers. Use grouped bars with distinct semantic colors and a tooltip. The accessible name lists the values for every visible month.

### Plan Performance

A responsive table presents one row per visible plan with:

- Plan name.
- Current customers.
- Active subscriptions.
- Current MRR.
- Share of total active MRR.

Desktop uses a table optimized for scanning. Mobile uses stable stacked rows without horizontal page scrolling. Selecting a plan filter narrows this section to that plan while preserving the same columns.

## Data Contract

Add `GET /api/reports` with the same `period` and `plan` parameters as the URL.

```ts
type ReportPeriod = '3m' | '6m' | '12m';

type ReportFilters = {
  period: ReportPeriod;
  plan?: CustomerPlan;
};

type ReportTrendPoint = {
  month: string;
  label: string;
  revenue: number;
  target: number;
  newCustomers: number;
  churnedCustomers: number;
  customerExposure: number;
};

type PlanPerformance = {
  plan: CustomerPlan;
  customers: number;
  activeSubscriptions: number;
  mrr: number;
  revenueShare: number;
};

type ReportsSummary = {
  filters: ReportFilters;
  metrics: {
    revenue: number;
    targetAchievement: number;
    newCustomers: number;
    churnRate: number;
  };
  trend: ReportTrendPoint[];
  planPerformance: PlanPerformance[];
  generatedAt: string;
};
```

The endpoint aggregates deterministic twelve-month historical fixtures by selected plan, slices the requested period, and derives plan performance from the current mock customer and subscription database. This keeps current plan metrics synchronized with mutations made in other modules while retaining meaningful historical series.

The API returns `200` with an empty trend when valid filters have no historical data. Invalid filter values are normalized rather than rejected, matching client URL behavior.

## Architecture

Create a bounded `reports` feature with these responsibilities:

- `api/reportsApi.ts`: request construction and typed API access.
- `hooks/useReports.ts`: TanStack Query integration and stable query keys.
- `lib/reportParams.ts`: parse and serialize URL filters.
- `lib/reportAnalytics.ts`: pure aggregation, formatting helpers, and CSV serialization.
- `components/`: filters, metrics, charts, plan performance, and loading/error/empty states.
- `pages/ReportsPage.tsx`: URL orchestration and page composition only.
- `entities/report/types.ts`: report domain contracts shared with mock handlers.

Historical fixtures live beside existing mock data. The handler delegates aggregation to pure report analytics functions so calculations can be unit tested independently from MSW.

## Data Flow

1. `ReportsPage` reads and normalizes query parameters.
2. `useReports` requests the normalized filter set.
3. MSW aggregates historical fixtures and current database state.
4. The query response renders metrics, charts, and plan performance.
5. Filter changes replace the corresponding URL parameters and trigger a keyed refetch.
6. CSV export serializes the currently visible trend, never an unfiltered cached dataset.

The query keeps previous data while filters change to prevent large layout flashes, but controls expose the pending state and export remains disabled until the active response is settled.

## CSV Export

The generated file name follows `reporte-saas-<period>-<plan|todos>.csv`.

The CSV contains one row per visible month with these columns:

- `Periodo`
- `Ingresos`
- `Objetivo`
- `Cumplimiento`
- `Nuevos clientes`
- `Cancelaciones`

CSV escaping is implemented in a pure utility. The browser-only download wrapper creates and revokes its object URL. Tests validate serialized content without relying on a real download.

## Loading, Error, And Empty States

- Initial loading uses skeletons that preserve the page structure.
- Filter transitions keep the previous result visible and mark the report region busy.
- API errors show a focused retry action without removing the page header and filters.
- Empty history shows a compact empty state and disables export.
- Chart components handle empty arrays without throwing.

## Accessibility And Responsive Behavior

- Every filter has an accessible label and visible focus treatment.
- Charts expose complete text summaries through `role="img"` and `aria-label`.
- Color is not the only distinction between chart series; labels, legends, and geometry differ.
- Metrics and table values remain readable at 320 px.
- Mobile plan rows preserve the same information and reading order as the desktop table.
- Loading transitions use `aria-busy` without moving keyboard focus.
- Buttons and controls retain at least the existing design-system touch target size.

## Testing Strategy

### Unit Tests

- URL parsing, normalization, and serialization.
- Period slicing and plan aggregation.
- Metric calculations, including zero-target and zero-exposure cases.
- CSV escaping, filtered rows, and file naming.

### API Tests

- Default report response.
- Period slicing for `3m`, `6m`, and `12m`.
- Plan-specific aggregation.
- Current plan performance reflects mock database mutations.
- Invalid parameters normalize to defaults.

### Component Tests

- Revenue and customer movement accessible summaries.
- Desktop and mobile plan presentation.
- Loading, error, retry, and empty states.

### Page Integration Tests

- Initial defaults and URL restoration.
- Filter controls update query parameters and request data.
- Browser navigation restores previous filters.
- Export receives only the active filtered response.
- Existing Dashboard, Customers, Subscriptions, and Billing tests remain green.

## Out Of Scope

- Arbitrary date pickers or custom date ranges.
- Saved report templates.
- Scheduled or emailed reports.
- PDF, XLSX, or ODS export.
- Drag-and-drop report construction.
- Server-side files or real analytics storage.
- Forecasting, cohort analysis, and geographic segmentation.

## Completion Criteria

- `/app/reports` is a complete responsive module rather than a placeholder.
- URL filters, API filters, charts, metrics, table, and CSV agree on the same dataset.
- All new calculations have deterministic tests.
- Typecheck, lint, full test suite, and production build pass.
- Documentation and code are included in one phase commit, followed by a push to `origin/main`.
