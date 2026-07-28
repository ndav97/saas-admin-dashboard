# Customers Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir un modulo de clientes navegable y responsive con listado, busqueda, filtros, paginacion, detalle, alta y edicion sobre la API mock existente.

**Architecture:** `CustomersPage` coordina los parametros de URL y la apertura de paneles. React Query encapsula lectura y mutaciones, TanStack Table genera el modelo de filas, React Hook Form y Zod controlan formularios, y los componentes visuales no conocen la red.

**Tech Stack:** React 19, TypeScript, React Router 8, TanStack Query, TanStack Table, React Hook Form, Zod, MSW, Tailwind CSS, Vitest y Testing Library.

## Global Constraints

- Rutas: `/app/customers` y `/app/customers/:customerId`.
- Query params: `search`, `status`, `plan`, `page` y `pageSize`.
- Valores iniciales: `search=''`, `page=1`, `pageSize=10`; filtros ausentes.
- `pageSize` solo acepta `5`, `10` o `20`.
- La busqueda actualiza la URL despues de 300 ms.
- El listado debe ser legible desde 320 px y no usar scroll horizontal en movil.
- No implementar eliminacion, acciones masivas, exportacion, actividad, facturas ni suscripciones.
- No agregar dependencias.
- La especificacion y el plan no tienen commit independiente.
- Crear un unico commit local al finalizar todo el codigo: `build customers module`.
- No realizar push.

---

## File Map

- Modify `src/entities/customer/types.ts`: tipos de plan y entradas de formulario.
- Create `src/features/customers/lib/customerParams.ts`: lectura y escritura de query params.
- Create `src/features/customers/lib/customerParams.test.ts`: pruebas de URL.
- Create `src/features/customers/lib/customerPresentation.ts`: etiquetas, tonos y fechas.
- Create `src/features/customers/lib/customerSchemas.ts`: schemas de alta y edicion.
- Create `src/features/customers/lib/customerSchemas.test.ts`: pruebas de validacion.
- Create `src/shared/ui/Drawer.tsx`: panel lateral accesible basado en `dialog`.
- Create `src/shared/ui/Drawer.test.tsx`: comportamiento de apertura y cierre.
- Modify `src/shared/ui/index.ts`: exportar `Drawer`.
- Create `src/features/customers/api/customersApi.ts`: acceso HTTP tipado.
- Create `src/features/customers/hooks/useCustomers.ts`: queries, keys y mutations.
- Create `src/features/customers/components/CustomerToolbar.tsx`: busqueda y filtros.
- Create `src/features/customers/components/CustomerList.tsx`: tabla y lista movil.
- Create `src/features/customers/components/CustomerPagination.tsx`: paginacion.
- Create `src/features/customers/components/CustomersStates.tsx`: carga, error y vacios.
- Create `src/features/customers/components/CustomerForm.tsx`: formulario compartido.
- Create `src/features/customers/components/CustomerPanel.tsx`: detalle, alta y edicion.
- Replace `src/features/customers/pages/CustomersPage.tsx`: composicion final.
- Create `src/features/customers/pages/CustomersPage.test.tsx`: integracion con router y MSW.
- Modify `src/app/router/router.tsx`: ruta de detalle.
- Modify `src/services/mocks/handlers.ts`: errores de validacion editables por campo.
- Modify `README.md`: registrar la fase del modulo de clientes.

---

### Task 1: Parametros, Tipos Y Presentacion

**Files:**
- Modify: `src/entities/customer/types.ts`
- Create: `src/features/customers/lib/customerParams.ts`
- Create: `src/features/customers/lib/customerParams.test.ts`
- Create: `src/features/customers/lib/customerPresentation.ts`

**Interfaces:**
- Produces: `CustomerPlan`, `CustomerPageSize`, `CustomerListParams`, `CreateCustomerInput`, `UpdateCustomerInput`.
- Produces: `readCustomerParams`, `toCustomerSearchParams`, `hasActiveCustomerFilters`, `customerPlanLabel`, `customerStatusPresentation`, `formatCustomerDate`.

- [ ] **Step 1: Write failing URL tests**

```ts
const params = readCustomerParams(
  new URLSearchParams('search=lumina&status=active&plan=growth&page=2&pageSize=5'),
);
expect(params).toEqual({
  search: 'lumina', status: 'active', plan: 'growth', page: 2, pageSize: 5,
});

expect(readCustomerParams(new URLSearchParams('status=x&page=-2&pageSize=99'))).toEqual({
  search: '', status: undefined, plan: undefined, page: 1, pageSize: 10,
});

expect(toCustomerSearchParams({ ...params, page: 1 }).toString()).toBe(
  'search=lumina&status=active&plan=growth&pageSize=5',
);
```

- [ ] **Step 2: Run the URL test and verify RED**

Run: `npm test -- --run src/features/customers/lib/customerParams.test.ts`

Expected: FAIL because `customerParams.ts` does not exist.

- [ ] **Step 3: Add domain and request types**

```ts
export type CustomerStatus = 'active' | 'trial' | 'canceled';
export type CustomerPlan = 'starter' | 'growth' | 'enterprise';
export type CustomerPageSize = 5 | 10 | 20;

export type CustomerListParams = {
  search: string;
  status?: CustomerStatus;
  plan?: CustomerPlan;
  page: number;
  pageSize: CustomerPageSize;
};

export type CreateCustomerInput = Pick<Customer, 'name' | 'email' | 'company' | 'plan'>;
export type UpdateCustomerInput = Partial<CreateCustomerInput> & { status?: CustomerStatus };
```

- [ ] **Step 4: Implement URL parsing and serialization**

```ts
export function readCustomerParams(searchParams: URLSearchParams): CustomerListParams {
  const page = Number(searchParams.get('page'));
  const pageSize = Number(searchParams.get('pageSize'));
  const status = searchParams.get('status');
  const plan = searchParams.get('plan');

  return {
    search: searchParams.get('search')?.trim() ?? '',
    status: customerStatuses.includes(status as CustomerStatus)
      ? (status as CustomerStatus)
      : undefined,
    plan: customerPlans.includes(plan as CustomerPlan) ? (plan as CustomerPlan) : undefined,
    page: Number.isInteger(page) && page > 1 ? page : 1,
    pageSize: customerPageSizes.includes(pageSize as CustomerPageSize)
      ? (pageSize as CustomerPageSize)
      : 10,
  };
}
```

`toCustomerSearchParams` omite valores iniciales y agrega los valores en orden `search`, `status`, `plan`, `page`, `pageSize`. `hasActiveCustomerFilters` devuelve `true` si existe `search`, `status` o `plan`.

- [ ] **Step 5: Add presentation mappings**

```ts
export const customerPlanLabel: Record<CustomerPlan, string> = {
  starter: 'Starter', growth: 'Growth', enterprise: 'Enterprise',
};

export const customerStatusPresentation = {
  active: { label: 'Activo', tone: 'success' },
  trial: { label: 'Prueba', tone: 'info' },
  canceled: { label: 'Cancelado', tone: 'neutral' },
} as const;

export function formatCustomerDate(value: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(new Date(value));
}
```

- [ ] **Step 6: Run unit tests and verify GREEN**

Run: `npm test -- --run src/features/customers/lib/customerParams.test.ts`

Expected: all parameter tests pass.

---

### Task 2: Schemas Y Drawer Accesible

**Files:**
- Create: `src/features/customers/lib/customerSchemas.ts`
- Create: `src/features/customers/lib/customerSchemas.test.ts`
- Create: `src/shared/ui/Drawer.tsx`
- Create: `src/shared/ui/Drawer.test.tsx`
- Modify: `src/shared/ui/index.ts`

**Interfaces:**
- Produces: `createCustomerSchema`, `updateCustomerSchema`, `CustomerFormValues`.
- Produces: `Drawer({ open, onOpenChange, title, description, children, footer })`.

- [ ] **Step 1: Write failing schema tests**

```ts
expect(createCustomerSchema.safeParse({
  name: 'A', email: 'invalid', company: '', plan: 'other',
}).success).toBe(false);

expect(createCustomerSchema.parse({
  name: '  Alex Morgan  ', email: 'alex@example.com', company: ' Acme ', plan: 'growth',
})).toEqual({
  name: 'Alex Morgan', email: 'alex@example.com', company: 'Acme', plan: 'growth',
});

expect(updateCustomerSchema.safeParse({
  name: 'Alex Morgan', email: 'alex@example.com', company: 'Acme',
  plan: 'growth', status: 'active',
}).success).toBe(true);
```

- [ ] **Step 2: Run schema tests and verify RED**

Run: `npm test -- --run src/features/customers/lib/customerSchemas.test.ts`

Expected: FAIL because schemas do not exist.

- [ ] **Step 3: Implement schemas with localized messages**

```ts
const baseCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Ingresa al menos 2 caracteres.'),
  email: z.email('Ingresa un email valido.'),
  company: z.string().trim().min(2, 'Ingresa al menos 2 caracteres.'),
  plan: z.enum(['starter', 'growth', 'enterprise'], {
    error: 'Selecciona un plan.',
  }),
});

export const createCustomerSchema = baseCustomerSchema;
export const updateCustomerSchema = baseCustomerSchema.extend({
  status: z.enum(['active', 'trial', 'canceled'], {
    error: 'Selecciona un estado.',
  }),
});
```

- [ ] **Step 4: Write failing Drawer behavior tests**

Mock `HTMLDialogElement.prototype.showModal` so it sets `open=true` and `close` so it removes `open`. Assert:

```tsx
render(
  <Drawer open onOpenChange={onOpenChange} title="Detalle del cliente">
    Contenido
  </Drawer>,
);
expect(screen.getByRole('dialog', { name: 'Detalle del cliente' })).toBeInTheDocument();
await user.click(screen.getByRole('button', { name: 'Cerrar panel' }));
expect(onOpenChange).toHaveBeenCalledWith(false);
fireEvent.cancel(screen.getByRole('dialog'));
expect(onOpenChange).toHaveBeenCalledWith(false);
```

- [ ] **Step 5: Run Drawer tests and verify RED**

Run: `npm test -- --run src/shared/ui/Drawer.test.tsx`

Expected: FAIL because `Drawer.tsx` does not exist.

- [ ] **Step 6: Implement native dialog Drawer**

Use `useId`, `useEffect` and a ref. Open with `showModal()`, close with `close()`, call `onOpenChange(false)` for `cancel`, overlay click and close button. Structure:

```tsx
<dialog
  aria-describedby={description ? descriptionId : undefined}
  aria-labelledby={titleId}
  className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-foreground/35"
  onCancel={handleCancel}
  onClick={(event) => event.target === event.currentTarget && onOpenChange(false)}
  ref={dialogRef}
>
  <section className="ml-auto flex h-dvh w-full max-w-[480px] flex-col bg-card shadow-xl">
    {/* header, scrollable content and optional footer */}
  </section>
</dialog>
```

- [ ] **Step 7: Export Drawer and run focused tests**

Run: `npm test -- --run src/features/customers/lib/customerSchemas.test.ts src/shared/ui/Drawer.test.tsx`

Expected: both test files pass.

---

### Task 3: API Y React Query

**Files:**
- Create: `src/features/customers/api/customersApi.ts`
- Create: `src/features/customers/hooks/useCustomers.ts`
- Modify: `src/services/mocks/handlers.ts`
- Test: `src/services/mocks/handlers.test.ts`

**Interfaces:**
- Consumes: types from `src/entities/customer/types.ts` and `apiRequest`.
- Produces: `getCustomers`, `getCustomer`, `createCustomer`, `updateCustomer`.
- Produces: `customerKeys`, `useCustomers`, `useCustomer`, `useCreateCustomer`, `useUpdateCustomer`.

- [ ] **Step 1: Extend mock tests for update validation details**

Send `PATCH /api/customers/cus_001` with `{ email: 'invalid' }` and assert status `422`, code `VALIDATION_ERROR` and `details.email` exists.

- [ ] **Step 2: Run mock contract test and verify RED**

Run: `npm test -- --run src/services/mocks/handlers.test.ts`

Expected: FAIL because PATCH validation currently omits `details`.

- [ ] **Step 3: Return field details for PATCH validation**

```ts
return HttpResponse.json<ApiErrorPayload>(
  {
    code: 'VALIDATION_ERROR',
    message: 'Revisa los datos del cliente.',
    details: z.flattenError(result.error).fieldErrors,
  },
  { status: 422 },
);
```

- [ ] **Step 4: Implement typed API functions**

```ts
export function getCustomers(params: CustomerListParams) {
  const searchParams = toCustomerSearchParams(params);
  return apiRequest<PaginatedResponse<Customer>>(
    `${apiEndpoints.customers}?${searchParams.toString()}`,
  );
}

export function getCustomer(customerId: string) {
  return apiRequest<Customer>(apiEndpoints.customer(customerId));
}

export function createCustomer(input: CreateCustomerInput) {
  return apiRequest<Customer>(apiEndpoints.customers, {
    method: 'POST', body: JSON.stringify(input),
  });
}

export function updateCustomer(customerId: string, input: UpdateCustomerInput) {
  return apiRequest<Customer>(apiEndpoints.customer(customerId), {
    method: 'PATCH', body: JSON.stringify(input),
  });
}
```

- [ ] **Step 5: Implement query keys and hooks**

```ts
export const customerKeys = {
  all: ['customers'] as const,
  lists: () => [...customerKeys.all, 'list'] as const,
  list: (params: CustomerListParams) => [...customerKeys.lists(), params] as const,
  details: () => [...customerKeys.all, 'detail'] as const,
  detail: (customerId: string) => [...customerKeys.details(), customerId] as const,
};
```

`useCustomers` uses `placeholderData: keepPreviousData`. `useCustomer` uses `enabled: Boolean(customerId)`. On successful create or update, set detail data, invalidate `customerKeys.lists()` and `['dashboard', 'summary']`.

- [ ] **Step 6: Run contract tests and typecheck**

Run:

```bash
npm test -- --run src/services/mocks/handlers.test.ts
npm run typecheck
```

Expected: both commands exit 0.

---

### Task 4: Toolbar, Listado Y Paginacion

**Files:**
- Create: `src/features/customers/components/CustomerToolbar.tsx`
- Create: `src/features/customers/components/CustomerList.tsx`
- Create: `src/features/customers/components/CustomerPagination.tsx`
- Create: `src/features/customers/components/CustomersStates.tsx`
- Create: `src/features/customers/components/CustomerList.test.tsx`

**Interfaces:**
- `CustomerToolbar` consumes `{ params, onParamsChange, onClear }`.
- `CustomerList` consumes `{ customers, onSelect }`.
- `CustomerPagination` consumes `{ meta, onPageChange, onPageSizeChange }`.
- `CustomersError` consumes `{ onRetry }`; empty states consume `{ filtered, onCreate, onClear }`.

- [ ] **Step 1: Write failing list and pagination tests**

```tsx
render(<CustomerList customers={[customer]} onSelect={onSelect} />);
expect(screen.getAllByText('Olivia Martin').length).toBeGreaterThan(0);
expect(screen.getAllByText('Enterprise').length).toBeGreaterThan(0);
await user.click(screen.getAllByRole('button', { name: 'Ver detalle de Olivia Martin' })[0]);
expect(onSelect).toHaveBeenCalledWith('cus_001');

render(<CustomerPagination meta={meta} onPageChange={onPageChange} onPageSizeChange={fn} />);
expect(screen.getByText('1-5 de 12 clientes')).toBeInTheDocument();
await user.click(screen.getByRole('button', { name: 'Pagina siguiente' }));
expect(onPageChange).toHaveBeenCalledWith(2);
```

- [ ] **Step 2: Run component test and verify RED**

Run: `npm test -- --run src/features/customers/components/CustomerList.test.tsx`

Expected: FAIL because components do not exist.

- [ ] **Step 3: Implement toolbar with debounced search**

Keep a local `searchValue`, synchronize it when `params.search` changes, and call `onParamsChange({ search: searchValue, page: 1 })` after 300 ms. Status and plan selects update immediately and reset page. The clear button sets search to empty and calls `onClear`.

- [ ] **Step 4: Implement TanStack table and mobile list**

Use `createColumnHelper<Customer>()` and `useReactTable({ data, columns, getCoreRowModel })`. Render:

- `<table className="hidden w-full table-fixed md:table">` for desktop.
- `<ul className="divide-y divide-border md:hidden">` for mobile.

Both variants include explicit buttons named `Ver detalle de ${customer.name}`. The mobile row contains name, email, company, plan and status. Use stable widths and truncation for long values.

- [ ] **Step 5: Implement pagination and states**

Calculate:

```ts
const first = meta.total ? (meta.page - 1) * meta.pageSize + 1 : 0;
const last = Math.min(meta.page * meta.pageSize, meta.total);
```

Disable previous at page 1 and next at `page >= totalPages`. Add `CustomersSkeleton`, `CustomersError`, `CustomersEmpty` and `CustomersNoResults` with the actions defined in the spec.

- [ ] **Step 6: Run component tests and verify GREEN**

Run: `npm test -- --run src/features/customers/components/CustomerList.test.tsx`

Expected: list and pagination tests pass.

---

### Task 5: Formulario Y Panel De Cliente

**Files:**
- Create: `src/features/customers/components/CustomerForm.tsx`
- Create: `src/features/customers/components/CustomerPanel.tsx`
- Create: `src/features/customers/components/CustomerPanel.test.tsx`

**Interfaces:**
- `CustomerForm` consumes `{ mode, customer?, isSubmitting, apiError?, onSubmit, onCancel }`.
- `CustomerPanel` consumes `{ mode: 'create' | 'detail', customerId?, onClose, onCreated }`.
- `CustomerPanel` calls query and mutation hooks and manages internal `detail | edit` mode.

- [ ] **Step 1: Write failing form validation test**

```tsx
render(<CustomerForm mode="create" onSubmit={onSubmit} onCancel={fn} />);
await user.click(screen.getByRole('button', { name: 'Crear cliente' }));
expect(await screen.findByText('Ingresa al menos 2 caracteres.')).toBeInTheDocument();
expect(screen.getByText('Ingresa un email valido.')).toBeInTheDocument();
expect(onSubmit).not.toHaveBeenCalled();
```

- [ ] **Step 2: Run panel tests and verify RED**

Run: `npm test -- --run src/features/customers/components/CustomerPanel.test.tsx`

Expected: FAIL because form and panel do not exist.

- [ ] **Step 3: Implement CustomerForm**

Use `useForm` with `zodResolver(mode === 'create' ? createCustomerSchema : updateCustomerSchema)`. Render `Field`, `Input` and `Select` controls for `name`, `email`, `company`, `plan`, plus `status` only in edit mode. Map `ApiError.details` with `setError` and show the general message in `role="alert"`.

- [ ] **Step 4: Write failing detail-to-edit test**

Render `CustomerPanel` under QueryClient and MSW with `customerId="cus_001"`. Assert detail content, click `Editar`, change company, save, then assert detail mode displays the new company and a success message.

- [ ] **Step 5: Implement CustomerPanel state machine**

- `mode='create'`: render create form immediately.
- `mode='detail'`: load customer and render skeleton/error/detail.
- `Editar`: switch internal state to `edit` and populate form.
- Successful create: call `onCreated(customer.id)` and show confirmation after route transition.
- Successful update: return to detail, update cache and show `Cliente actualizado correctamente.`.
- Cancel edit: return to detail. Cancel create: call `onClose`.

- [ ] **Step 6: Run panel tests and verify GREEN**

Run: `npm test -- --run src/features/customers/components/CustomerPanel.test.tsx`

Expected: validation and detail/edit flow tests pass.

---

### Task 6: Composicion, URL Y Rutas

**Files:**
- Replace: `src/features/customers/pages/CustomersPage.tsx`
- Create: `src/features/customers/pages/CustomersPage.test.tsx`
- Modify: `src/app/router/router.tsx`

**Interfaces:**
- Consumes all outputs from Tasks 1-5.
- Produces the complete `/app/customers` and `/app/customers/:customerId` experience.

- [ ] **Step 1: Write failing integration test for URL filters**

Render with `MemoryRouter initialEntries={['/app/customers?pageSize=5']}` and both routes. Assert first page data, type `lumina`, advance fake timers by 300 ms, then assert URL contains `search=lumina` and only `Mateo Ramirez` remains.

- [ ] **Step 2: Write failing detail navigation test**

Click `Ver detalle de Olivia Martin`, assert pathname `/app/customers/cus_001`, panel heading `Olivia Martin`, then click `Cerrar panel` and assert pathname `/app/customers` with query params preserved.

- [ ] **Step 3: Write failing creation integration test**

Click `Nuevo cliente`, fill valid fields, submit, assert navigation to `/app/customers/<new-id>`, confirmation text and the new customer in the refreshed listing.

- [ ] **Step 4: Run page integration tests and verify RED**

Run: `npm test -- --run src/features/customers/pages/CustomersPage.test.tsx`

Expected: FAIL against the placeholder page.

- [ ] **Step 5: Implement CustomersPage orchestration**

Use `useSearchParams`, `useParams`, `useLocation` and `useNavigate`. Derive params with `readCustomerParams`, query with `useCustomers`, and update URL with `toCustomerSearchParams`. Maintain only `isCreateOpen` locally.

On customer selection:

```ts
navigate({
  pathname: `/app/customers/${customerId}`,
  search: location.search,
});
```

On close:

```ts
navigate({ pathname: '/app/customers', search: location.search }, { replace: true });
```

If `meta.page > meta.totalPages` and `totalPages > 0`, replace the URL with the last valid page.

- [ ] **Step 6: Add detail route**

```tsx
{ path: 'customers', element: <CustomersPage /> },
{ path: 'customers/:customerId', element: <CustomersPage /> },
```

- [ ] **Step 7: Run integration tests and verify GREEN**

Run: `npm test -- --run src/features/customers/pages/CustomersPage.test.tsx`

Expected: URL, detail and creation tests pass.

---

### Task 7: Documentacion, Revision Y Commit Final

**Files:**
- Modify: `README.md`
- Include: `docs/superpowers/specs/2026-07-28-customers-module-design.md`
- Include: `docs/superpowers/plans/2026-07-28-customers-module.md`

**Interfaces:**
- Produces a verified phase commit with no pending implementation files.

- [ ] **Step 1: Update project status**

Set README status to:

```md
Fase 6 completada: modulo de clientes con busqueda, filtros, paginacion, detalle navegable, alta y edicion sobre la API mock.
```

- [ ] **Step 2: Run focused customer tests**

```bash
npm test -- --run src/features/customers src/shared/ui/Drawer.test.tsx src/services/mocks/handlers.test.ts
```

Expected: every focused test passes.

- [ ] **Step 3: Run full verification**

```bash
npm test -- --run
npm run lint
npm run typecheck
npm run build
```

Expected: all commands exit 0 with no application warnings.

- [ ] **Step 4: Review requirements and working tree**

Run:

```bash
git diff --check
git status --short
git diff --stat
```

Confirm every acceptance criterion from the spec is represented by code or a passing test. Do not include temporary logs, build artifacts or server output.

- [ ] **Step 5: Create the only phase commit**

```bash
git add README.md docs/superpowers/specs/2026-07-28-customers-module-design.md docs/superpowers/plans/2026-07-28-customers-module.md src/entities/customer/types.ts src/features/customers src/shared/ui/Drawer.tsx src/shared/ui/Drawer.test.tsx src/shared/ui/index.ts src/app/router/router.tsx src/services/mocks/handlers.ts src/services/mocks/handlers.test.ts
git commit -m "build customers module"
```

- [ ] **Step 6: Verify clean final state**

Run:

```bash
git status --short
git log -1 --oneline
```

Expected: empty status and latest commit message `build customers module`.
