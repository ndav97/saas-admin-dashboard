# Billing and Subscriptions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build operational subscription and billing modules with URL-restorable lists, route-backed details, subscription editing, simulated invoice payments, and synchronized dashboard data.

**Architecture:** Keep `subscriptions` and `billing` as independent feature modules with their own API, hooks, presentation logic, components, and pages. MSW remains the only persistence layer, React Query owns server state, and route/search params own navigable UI state.

**Tech Stack:** React 19, TypeScript, React Router, TanStack Query, TanStack Table, React Hook Form, Zod, MSW, Tailwind CSS, Vitest, Testing Library.

## Global Constraints

- Reuse the existing design system and `Drawer`; add no new dependency.
- Support desktop and mobile layouts from 320 px without horizontal page overflow.
- Preserve search, filters, page, page size, and selected record in the URL.
- Use a 300 ms debounce for both search fields.
- Use non-optimistic mutations and reconcile React Query caches on success.
- Keep creation, deletion, refunds, payment methods, exports, and external integrations out of scope.
- Use TDD for each task and run focused tests before the full verification suite.
- Create one local commit only after all code and documentation are complete; do not push.

---

### Task 1: Domain Contracts, URL Parameters, and Presentation

**Files:**
- Modify: `src/entities/subscription/types.ts`
- Modify: `src/entities/invoice/types.ts`
- Create: `src/features/subscriptions/lib/subscriptionParams.ts`
- Create: `src/features/subscriptions/lib/subscriptionParams.test.ts`
- Create: `src/features/subscriptions/lib/subscriptionPresentation.ts`
- Create: `src/features/billing/lib/billingParams.ts`
- Create: `src/features/billing/lib/billingParams.test.ts`
- Create: `src/features/billing/lib/billingPresentation.ts`

**Interfaces:**
- Produces: `SubscriptionPageSize`, `SubscriptionListParams`, `SubscriptionRecord`, `SubscriptionSummary`, `UpdateSubscriptionInput`.
- Produces: `InvoicePageSize`, `InvoiceListParams`, `InvoiceRecord`, `BillingSummary`.
- Produces: `readSubscriptionParams`, `toSubscriptionSearchParams`, `hasActiveSubscriptionFilters`.
- Produces: `readBillingParams`, `toBillingSearchParams`, `hasActiveBillingFilters`.
- Produces localized plan/status/date/currency formatters and pure summary calculators used by tests and mocks.

- [ ] **Step 1: Write failing URL and presentation tests**

Cover invalid enum values, positive page normalization, allowed sizes `5 | 10 | 20`, omission of default params, active-filter detection, `USD` currency formatting, UTC dates, localized statuses, and summary calculations.

```ts
expect(readSubscriptionParams(new URLSearchParams('status=broken&page=-2&pageSize=99'))).toEqual({
  search: '', page: 1, pageSize: 10,
});
expect(toBillingSearchParams({ search: 'inv_1050', status: 'pending', page: 2, pageSize: 5 }).toString())
  .toBe('search=inv_1050&status=pending&page=2&pageSize=5');
expect(formatInvoiceAmount(690, 'USD')).toMatch(/690/);
```

- [ ] **Step 2: Run tests and verify RED**

Run:

```powershell
& 'C:\nvm4w\nodejs\npm.cmd' test -- --run src/features/subscriptions/lib/subscriptionParams.test.ts src/features/billing/lib/billingParams.test.ts
```

Expected: FAIL because the modules and expanded contracts do not exist.

- [ ] **Step 3: Implement typed contracts and pure helpers**

Use these shapes:

```ts
export type SubscriptionListParams = {
  search: string;
  status?: SubscriptionStatus;
  plan?: CustomerPlan;
  page: number;
  pageSize: 5 | 10 | 20;
};
export type SubscriptionRecord = { subscription: Subscription; customer: Customer };
export type SubscriptionSummary = Record<SubscriptionStatus, number>;
export type UpdateSubscriptionInput = Pick<Subscription, 'plan' | 'status' | 'seats'>;

export type InvoiceListParams = {
  search: string;
  status?: InvoiceStatus;
  page: number;
  pageSize: 5 | 10 | 20;
};
export type InvoiceRecord = { invoice: Invoice; customer: Customer };
export type BillingSummary = {
  collected: number;
  outstanding: number;
  overdue: number;
  collectionRate: number;
};
```

Keep query serialization order stable: `search`, filters, `page`, then `pageSize`.

- [ ] **Step 4: Run focused tests and typecheck**

Expected: both test files PASS and `npm run typecheck` exits with code 0.

---

### Task 2: Mock API for Subscriptions and Billing

**Files:**
- Modify: `src/services/api/endpoints.ts`
- Modify: `src/services/mocks/handlers.ts`
- Modify: `src/services/mocks/handlers.test.ts`
- Modify: `src/services/mocks/data.ts`

**Interfaces:**
- Consumes: contracts and calculators from Task 1.
- Produces: paginated subscription and invoice records, two summary endpoints, details, subscription update, and invoice payment behavior.

- [ ] **Step 1: Add failing handler tests**

Test:

```ts
GET /api/subscriptions/summary
GET /api/subscriptions?search=northstar&status=active&plan=enterprise&page=1&pageSize=5
GET /api/subscriptions/sub_001
PATCH /api/subscriptions/sub_001
GET /api/billing/summary
GET /api/invoices?search=olivia&status=paid&page=1&pageSize=5
GET /api/invoices/inv_1050
POST /api/invoices/inv_1050/pay
```

Assert `422` for seats `0`, `404` for unknown ids, and `409` when paying an already paid invoice. Assert a subscription plan patch also changes its related customer's plan.

- [ ] **Step 2: Run the handler test and verify RED**

Run:

```powershell
& 'C:\nvm4w\nodejs\npm.cmd' test -- --run --maxWorkers=1 src/services/mocks/handlers.test.ts
```

Expected: new endpoint assertions fail.

- [ ] **Step 3: Implement endpoints and Zod validation**

Add endpoint constants:

```ts
subscriptionSummary: '/api/subscriptions/summary',
subscription: (id: string) => `/api/subscriptions/${id}`,
billingSummary: '/api/billing/summary',
invoice: (id: string) => `/api/invoices/${id}`,
```

Register static summary handlers before dynamic `/:id` handlers. Join records to customers in the handler. Validate updates with:

```ts
z.object({
  plan: z.enum(['starter', 'growth', 'enterprise']),
  status: z.enum(['active', 'trialing', 'paused', 'canceled']),
  seats: z.number().int().min(1).max(500),
});
```

Update dashboard MRR from active subscriptions using the existing plan price map. Keep `activeCustomers` based on customer account status.

- [ ] **Step 4: Run handler and dashboard tests**

Run the focused handler test plus `src/features/dashboard/pages/DashboardPage.test.tsx` and `src/features/dashboard/lib/dashboard.test.ts`. Expected: PASS.

---

### Task 3: Typed API Clients and React Query Hooks

**Files:**
- Create: `src/features/subscriptions/api/subscriptionsApi.ts`
- Create: `src/features/subscriptions/hooks/useSubscriptions.ts`
- Create: `src/features/billing/api/billingApi.ts`
- Create: `src/features/billing/hooks/useBilling.ts`

**Interfaces:**
- Consumes: Task 1 params/records and Task 2 endpoints.
- Produces: `getSubscriptionSummary`, `getSubscriptions`, `getSubscription`, `updateSubscription`.
- Produces: `getBillingSummary`, `getInvoices`, `getInvoice`, `payInvoice`.
- Produces: `subscriptionKeys`, `useSubscriptionSummary`, `useSubscriptions`, `useSubscription`, `useUpdateSubscription`.
- Produces: `billingKeys`, `useBillingSummary`, `useInvoices`, `useInvoice`, `usePayInvoice`.

- [ ] **Step 1: Define query keys and API signatures**

Use keys:

```ts
['subscriptions', 'summary']
['subscriptions', 'list', params]
['subscriptions', 'detail', id]
['billing', 'summary']
['billing', 'invoices', params]
['billing', 'invoice', id]
```

Export the API functions with the exact signatures listed in this task's Interfaces block. Type the list promises as `Promise<PaginatedResponse<SubscriptionRecord>>` and `Promise<PaginatedResponse<InvoiceRecord>>`; type detail, summary, and mutation promises with their corresponding entity contracts.

- [ ] **Step 2: Implement API functions with `apiRequest`**

Build query strings through the Task 1 serializers. Return `PaginatedResponse<SubscriptionRecord>` and `PaginatedResponse<InvoiceRecord>` for lists.

- [ ] **Step 3: Implement hooks and invalidation**

Use `keepPreviousData` for both list hooks. After subscription update, set detail cache and invalidate subscription summary/lists, customer lists, and dashboard summary. After payment, set invoice detail cache and invalidate billing summary/lists and dashboard summary.

- [ ] **Step 4: Run typecheck and affected API tests**

Expected: typecheck and handler tests PASS.

---

### Task 4: Subscription User Interface

**Files:**
- Create: `src/features/subscriptions/components/SubscriptionMetrics.tsx`
- Create: `src/features/subscriptions/components/SubscriptionToolbar.tsx`
- Create: `src/features/subscriptions/components/SubscriptionList.tsx`
- Create: `src/features/subscriptions/components/SubscriptionPagination.tsx`
- Create: `src/features/subscriptions/components/SubscriptionForm.tsx`
- Create: `src/features/subscriptions/components/SubscriptionPanel.tsx`
- Create: `src/features/subscriptions/components/SubscriptionStates.tsx`
- Create: `src/features/subscriptions/components/SubscriptionList.test.tsx`
- Create: `src/features/subscriptions/components/SubscriptionPanel.test.tsx`
- Modify: `src/features/subscriptions/pages/SubscriptionsPage.tsx`
- Create: `src/features/subscriptions/pages/SubscriptionsPage.test.tsx`

**Interfaces:**
- Consumes: Task 1 helpers and Task 3 hooks.
- Produces: a complete route-compatible `SubscriptionsPage` supporting optional `subscriptionId`.

- [ ] **Step 1: Write failing component tests**

Assert metrics, desktop/mobile data, localized badges, row/detail action, conditional clear action, pagination boundaries, form validation, API field errors, loading, `404`, edit cancel, successful update, and persisted values after failure.

- [ ] **Step 2: Implement the presentational components**

Use a table at `lg` and mobile list below `lg`. Group customer avatar, name, and email. Keep stable dimensions and use explicit icon buttons with accessible labels.

- [ ] **Step 3: Implement `SubscriptionPanel`**

Modes: `detail` and `edit`. The form fields are Plan, Estado, and Asientos. Cancel returns from edit to detail; close delegates navigation to the page. Success appears as `role="status"` inside the drawer.

- [ ] **Step 4: Write failing page integration tests**

Cover debounce, filters, pagination normalization, route-backed detail, browser history, successful edit, retry, empty state, and no-results state using MSW and `MemoryRouter`.

- [ ] **Step 5: Implement `SubscriptionsPage` orchestration**

Read params from URL, call summary/list hooks, preserve search when opening `/app/subscriptions/:subscriptionId`, and replace invalid pages with the last available page.

- [ ] **Step 6: Run all subscription tests**

Expected: component and page tests PASS.

---

### Task 5: Billing User Interface

**Files:**
- Create: `src/features/billing/components/BillingMetrics.tsx`
- Create: `src/features/billing/components/BillingToolbar.tsx`
- Create: `src/features/billing/components/InvoiceList.tsx`
- Create: `src/features/billing/components/InvoicePagination.tsx`
- Create: `src/features/billing/components/InvoicePanel.tsx`
- Create: `src/features/billing/components/BillingStates.tsx`
- Create: `src/features/billing/components/InvoiceList.test.tsx`
- Create: `src/features/billing/components/InvoicePanel.test.tsx`
- Modify: `src/features/billing/pages/BillingPage.tsx`
- Create: `src/features/billing/pages/BillingPage.test.tsx`

**Interfaces:**
- Consumes: Task 1 helpers and Task 3 hooks.
- Produces: a complete route-compatible `BillingPage` supporting optional `invoiceId`.

- [ ] **Step 1: Write failing billing component tests**

Assert all four metrics, formatted amounts, desktop/mobile invoice data, status filters, pagination, detail loading/errors, hidden payment action for paid invoices, confirmation cancel, mutation progress, `409`, and success.

- [ ] **Step 2: Implement billing presentation components**

Use the same responsive breakpoints and geometry as Subscriptions. Show full invoice id, customer identity, amount, dates, status, and explicit detail action.

- [ ] **Step 3: Implement `InvoicePanel` confirmation flow**

Modes: `detail` and `confirm-payment`. Confirmation text includes invoice id, customer, and formatted amount. On success return to detail and announce `Pago registrado correctamente.`

- [ ] **Step 4: Write failing billing page integration tests**

Cover URL debounce/filter state, route-backed detail/history, payment updating detail and metrics, retries, page normalization, empty state, and no results.

- [ ] **Step 5: Implement `BillingPage` orchestration**

Read URL params, load summary and invoices independently, preserve query params in detail routes, and expose isolated retry controls.

- [ ] **Step 6: Run all billing tests**

Expected: component and page tests PASS.

---

### Task 6: Lazy Routes and Cross-Module Regression Coverage

**Files:**
- Modify: `src/app/router/router.tsx`
- Modify: `src/features/customers/pages/CustomersPage.test.tsx` only if assertions require synchronized subscription plan behavior.
- Modify: `src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: completed page exports from Tasks 4 and 5.
- Produces: lazy routes for list and detail URLs in both modules.

- [ ] **Step 1: Add route loaders**

```ts
async function loadSubscriptionsRoute() {
  const { SubscriptionsPage } = await import('@/features/subscriptions/pages/SubscriptionsPage');
  return { Component: SubscriptionsPage };
}
async function loadBillingRoute() {
  const { BillingPage } = await import('@/features/billing/pages/BillingPage');
  return { Component: BillingPage };
}
```

Register list and `/:id` paths with the same loader and remove eager imports.

- [ ] **Step 2: Add cross-module regression assertions**

Verify a subscription plan change is visible when Customers refetches and dashboard MRR changes when an active subscription is paused. Verify paying an overdue invoice reduces pending revenue.

- [ ] **Step 3: Run regression tests and production build**

Expected: routes compile, dashboard/customers tests PASS, and Vite produces separate lazy chunks without a chunk-size warning caused by these pages.

---

### Task 7: Final Verification, Documentation, and Single Commit

**Files:**
- Modify: `README.md`
- Include: `docs/superpowers/specs/2026-07-28-billing-subscriptions-module-design.md`
- Include: `docs/superpowers/plans/2026-07-28-billing-subscriptions-module.md`

**Interfaces:**
- Consumes: all completed tasks.
- Produces: verified, documented, committed modules with no push.

- [ ] **Step 1: Update project status and mock API table**

Document the new summary/detail/update/payment endpoints and mark the Billing and Subscriptions phase complete.

- [ ] **Step 2: Run the full deterministic test suite**

```powershell
& 'C:\nvm4w\nodejs\npm.cmd' test -- --run --maxWorkers=1
```

Expected: all test files and tests PASS.

- [ ] **Step 3: Run static and production verification**

```powershell
& 'C:\nvm4w\nodejs\npm.cmd' run lint
& 'C:\nvm4w\nodejs\npm.cmd' run typecheck
& 'C:\nvm4w\nodejs\npm.cmd' run build
git diff --check
```

Expected: every command exits with code 0.

- [ ] **Step 4: Verify the live application**

Start Vite on `0.0.0.0`, confirm both local and LAN URLs return HTTP 200, and inspect `/app/subscriptions` and `/app/billing` at desktop and 320 px widths. Check lists, drawers, forms, payment confirmation, focus, and overflow.

- [ ] **Step 5: Stage only phase files and create one commit**

```powershell
git add README.md docs/superpowers/plans/2026-07-28-billing-subscriptions-module.md docs/superpowers/specs/2026-07-28-billing-subscriptions-module-design.md src/app/router/router.tsx src/entities src/features/billing src/features/subscriptions src/services
git diff --cached --check
git commit -m "build billing and subscriptions modules"
```

Do not push. Confirm `git status --short` is empty and report the commit hash plus LAN URL.
