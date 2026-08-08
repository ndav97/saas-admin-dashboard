# Settings Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete Settings module with an editable profile, global persistent theme, and server-backed working preferences.

**Architecture:** A bounded `settings` feature owns schemas, API access, query hooks, forms, states, and page orchestration. Typed MSW endpoints store profile and preferences in the mock database, while a global theme provider applies the device-local appearance before network state resolves. The shared header consumes the same settings query cache so profile updates appear globally.

**Tech Stack:** React 19, TypeScript, React Router, TanStack Query, React Hook Form, Zod, MSW, Tailwind CSS, Vitest, Testing Library. No new production dependencies.

## Global Constraints

- Use `/app/settings` and lazy-load the route.
- Keep Profile, Theme, and Preferences on one responsive page.
- Profile and preferences use a typed mock API; theme uses `localStorage` key `nimbus-theme`.
- Theme values are exactly `light`, `dark`, and `system`; resolved values are `light` or `dark`.
- Apply theme and density with root data attributes and semantic CSS tokens.
- Preserve usable layout without horizontal overflow from 320 px upward.
- All controls have visible labels and mutation feedback is announced.
- Do not add production dependencies.
- Do not implement password, MFA, avatar upload, team management, localization, sessions, or account deletion.
- README, specification, plan, and code are integrated by amending the current Settings code commit with `git commit --amend --no-edit`.
- This task does not squash, push, change branches, start a development server, or perform browser QA; the controller owns the deferred visual checks.

---

## File Map

- `src/entities/user/types.ts`: settings domain contracts.
- `src/features/settings/lib/settingsSchemas.ts`: shared client/server Zod schemas.
- `src/features/settings/lib/settingsSchemas.test.ts`: schema contract tests.
- `src/features/settings/api/settingsApi.ts`: typed GET/PATCH functions.
- `src/features/settings/api/settingsApi.test.ts`: API client tests.
- `src/features/settings/hooks/useSettings.ts`: query keys, query, and mutations.
- `src/features/settings/theme/theme.ts`: theme storage and resolution helpers.
- `src/features/settings/theme/ThemeProvider.tsx`: global theme state and DOM synchronization.
- `src/features/settings/theme/ThemeProvider.test.tsx`: persistence/system behavior tests.
- `src/features/settings/components/ProfileSettingsForm.tsx`: profile form.
- `src/features/settings/components/PreferencesSettingsForm.tsx`: preferences form.
- `src/features/settings/components/AppearanceSettings.tsx`: theme mode control.
- `src/features/settings/components/SettingsStates.tsx`: skeleton and initial error state.
- `src/features/settings/pages/SettingsPage.tsx`: page orchestration and section navigation.
- `src/features/settings/pages/SettingsPage.test.tsx`: integrated user workflows.
- `src/shared/ui/Switch.tsx`: accessible binary control.
- `src/shared/ui/components.test.tsx`: switch behavior tests.
- `src/app/providers/AppProviders.tsx`: install `ThemeProvider`.
- `src/app/router/router.tsx`: lazy-load Settings.
- `src/shared/components/layouts/AppHeader.tsx`: render cached profile.
- `src/shared/components/layouts/AppLayout.test.tsx`: global header profile integration.
- `src/services/api/endpoints.ts`: settings endpoints.
- `src/services/mocks/data.ts`: settings fixture and reset.
- `src/services/mocks/handlers.ts`: settings GET/PATCH handlers.
- `src/services/mocks/handlers.test.ts`: endpoint contract tests.
- `src/styles/globals.css`: dark tokens and compact density rules.

---

### Task 1: Settings Contracts And Validation

**Files:**
- Modify: `src/entities/user/types.ts`
- Create: `src/features/settings/lib/settingsSchemas.ts`
- Create: `src/features/settings/lib/settingsSchemas.test.ts`

**Interfaces:**
- Produces: `UserProfile`, `UpdateUserProfileInput`, `UserPreferences`, `UserSettings`, `Timezone`, `DateFormat`, `WeekStart`, and `InterfaceDensity`.
- Produces: `updateUserProfileSchema` and `userPreferencesSchema`.

- [x] **Step 1: Write failing schema tests**

Cover trimmed profile values, invalid email, missing job title, every preference enum, and rejection of partial preference payloads:

```ts
expect(updateUserProfileSchema.parse({
  name: '  Natalia Silva  ',
  email: 'natalia@nimbus.app',
  jobTitle: '  Head of Operations ',
})).toEqual({
  name: 'Natalia Silva',
  email: 'natalia@nimbus.app',
  jobTitle: 'Head of Operations',
});

expect(() => userPreferencesSchema.parse({ timezone: 'UTC' })).toThrow();
```

- [x] **Step 2: Run tests and verify RED**

Run: `npm test -- --run src/features/settings/lib/settingsSchemas.test.ts`

Expected: failure because the schemas do not exist.

- [x] **Step 3: Implement contracts and schemas**

Use exact enum arrays so forms and MSW share one source of truth:

```ts
export const timezoneValues = [
  'America/Lima',
  'America/Bogota',
  'America/Mexico_City',
  'America/New_York',
] as const;

export const updateUserProfileSchema = z.object({
  name: z.string().trim().min(2, 'Ingresa tu nombre.'),
  email: z.email('Ingresa un email valido.'),
  jobTitle: z.string().trim().min(2, 'Ingresa tu cargo.'),
});
```

- [x] **Step 4: Run tests and verify GREEN**

Run: `npm test -- --run src/features/settings/lib/settingsSchemas.test.ts`

Expected: all schema tests pass.

- [x] **Step 5: Review scope**

Confirm the domain contracts contain no theme state and no excluded account-management fields.

---

### Task 2: Typed Settings Mock API

**Files:**
- Create: `src/features/settings/api/settingsApi.ts`
- Create: `src/features/settings/api/settingsApi.test.ts`
- Modify: `src/services/api/endpoints.ts`
- Modify: `src/services/mocks/data.ts`
- Modify: `src/services/mocks/handlers.ts`
- Modify: `src/services/mocks/handlers.test.ts`

**Interfaces:**
- Produces: `getSettings(): Promise<UserSettings>`.
- Produces: `updateProfile(input: UpdateUserProfileInput): Promise<UserSettings>`.
- Produces: `updatePreferences(input: UserPreferences): Promise<UserSettings>`.
- Produces endpoints `settings`, `settingsProfile`, and `settingsPreferences`.

- [x] **Step 1: Write failing API contract tests**

Assert the fixture, valid updates, `422 VALIDATION_ERROR`, immutable role/id, updated timestamps, and reset behavior:

```ts
const response = await fetch(`${apiOrigin}/api/settings/profile`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Nati Silva', email: 'nati@nimbus.app', jobTitle: 'COO' }),
});
expect((await response.json()).profile.name).toBe('Nati Silva');
```

- [x] **Step 2: Run contract tests and verify RED**

Run: `npm test -- --run src/services/mocks/handlers.test.ts src/features/settings/api/settingsApi.test.ts`

Expected: settings endpoints return unhandled request failures.

- [x] **Step 3: Add fixture, reset, endpoints, handlers, and client**

Initialize `mockDatabase.settings` with structured cloned fixtures. Use `safeParse`, `z.flattenError`, and existing `errorResponse()` for validation. Every successful PATCH updates `updatedAt` with a valid ISO timestamp and returns a structured clone of the full snapshot.

- [x] **Step 4: Run contract tests and verify GREEN**

Run: `npm test -- --run src/services/mocks/handlers.test.ts src/features/settings/api/settingsApi.test.ts`

Expected: all focused API tests pass with no unhandled MSW requests.

- [x] **Step 5: Run `git diff --check`**

Expected: no whitespace errors.

---

### Task 3: Global Theme Provider And Density Tokens

**Files:**
- Create: `src/features/settings/theme/theme.ts`
- Create: `src/features/settings/theme/ThemeProvider.tsx`
- Create: `src/features/settings/theme/ThemeProvider.test.tsx`
- Modify: `src/app/providers/AppProviders.tsx`
- Modify: `src/styles/globals.css`

**Interfaces:**
- Produces: `ThemePreference`, `ResolvedTheme`, `readStoredTheme`, `resolveTheme`, and `useTheme()`.
- `useTheme()` returns `{ theme, resolvedTheme, setTheme }`.

- [x] **Step 1: Write failing theme tests**

Cover default `system`, valid storage, invalid fallback, immediate `data-theme`, `colorScheme`, persistence, and media query changes:

```tsx
await user.click(screen.getByRole('button', { name: 'Oscuro' }));
expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
expect(localStorage.getItem('nimbus-theme')).toBe('dark');
```

- [x] **Step 2: Run tests and verify RED**

Run: `npm test -- --run src/features/settings/theme/ThemeProvider.test.tsx`

Expected: failure because provider/helpers do not exist.

- [x] **Step 3: Implement provider and semantic tokens**

Use a context with an explicit missing-provider error. Subscribe to `matchMedia` only when theme is `system`. Add `:root[data-theme='dark']` values for every existing semantic token and focused `[data-density='compact']` spacing rules; do not add component-specific dark colors.

- [x] **Step 4: Run tests and verify GREEN**

Run: `npm test -- --run src/features/settings/theme/ThemeProvider.test.tsx`

Expected: all theme tests pass and cleanup restores document attributes.

- [x] **Step 5: Run typecheck**

Run: `npm run typecheck`

Expected: exit code 0.

---

### Task 4: Accessible Settings Controls And Forms

**Files:**
- Create: `src/shared/ui/Switch.tsx`
- Modify: `src/shared/ui/index.ts`
- Modify: `src/shared/ui/components.test.tsx`
- Create: `src/features/settings/components/ProfileSettingsForm.tsx`
- Create: `src/features/settings/components/PreferencesSettingsForm.tsx`
- Create: `src/features/settings/components/AppearanceSettings.tsx`
- Create: `src/features/settings/components/SettingsStates.tsx`
- Create: `src/features/settings/components/SettingsComponents.test.tsx`

**Interfaces:**
- Produces `Switch({ checked, onCheckedChange, label, description, disabled })`.
- Produces section components with typed submit callbacks and pending/API error props.

- [x] **Step 1: Write failing presentation tests**

Assert switch semantics, profile reset, profile validation, preference reset, three notification switches, theme control, loading skeleton dimensions, and retry action.

```tsx
expect(screen.getByRole('switch', { name: 'Alertas de facturacion' })).toHaveAttribute(
  'aria-checked',
  'true',
);
```

- [x] **Step 2: Run tests and verify RED**

Run: `npm test -- --run src/shared/ui/components.test.tsx src/features/settings/components/SettingsComponents.test.tsx`

Expected: imports/components are missing.

- [x] **Step 3: Implement minimal accessible components**

Use native forms and buttons, `Field`, `Input`, `Select`, `SegmentedControl`, semantic `Card` sections, and lucide icons already installed. Keep each form responsible only for its draft/reset/validation behavior; network state stays in the page.

- [x] **Step 4: Run tests and verify GREEN**

Run: `npm test -- --run src/shared/ui/components.test.tsx src/features/settings/components/SettingsComponents.test.tsx`

Expected: all focused UI tests pass.

- [x] **Step 5: Run lint and typecheck**

Run `npm run lint`, then run `npm run typecheck`.

Expected: both commands exit 0.

---

### Task 5: Settings Page, Query Hooks, Header, And Lazy Route

**Files:**
- Create: `src/features/settings/hooks/useSettings.ts`
- Modify: `src/features/settings/pages/SettingsPage.tsx`
- Create: `src/features/settings/pages/SettingsPage.test.tsx`
- Modify: `src/shared/components/layouts/AppHeader.tsx`
- Modify: `src/shared/components/layouts/AppLayout.test.tsx`
- Modify: `src/app/router/router.tsx`

**Interfaces:**
- Produces `settingsQueryKey`, `useSettings`, `useUpdateProfile`, and `useUpdatePreferences`.
- Both mutations replace `settingsQueryKey` with the returned snapshot.

- [x] **Step 1: Write failing integration tests**

Cover initial loading, retry, populated data, profile save/header synchronization, client validation, server error preservation, preference save, density application, theme operation during API failure, and lazy route declaration.

```tsx
await user.clear(screen.getByLabelText('Nombre'));
await user.type(screen.getByLabelText('Nombre'), 'Natalia Vega');
await user.click(screen.getByRole('button', { name: 'Guardar perfil' }));
expect(await screen.findByRole('status')).toHaveTextContent('Perfil actualizado');
expect(screen.getByText('Natalia Vega')).toBeInTheDocument();
```

- [x] **Step 2: Run integration tests and verify RED**

Run: `npm test -- --run src/features/settings/pages/SettingsPage.test.tsx src/shared/components/layouts/AppLayout.test.tsx`

Expected: page workflows and global synchronization fail.

- [x] **Step 3: Implement hooks, page orchestration, header query, and lazy route**

Render Theme independently. Set `document.documentElement.dataset.density` from loaded preferences and update it after mutation. Clean up no global state on page unmount; density is an application preference and remains active. Use fallback header identity while the settings query is pending or failed.

- [x] **Step 4: Run integration tests and verify GREEN**

Run: `npm test -- --run src/features/settings/pages/SettingsPage.test.tsx src/shared/components/layouts/AppLayout.test.tsx`

Expected: all integration tests pass.

- [x] **Step 5: Run all Settings-focused tests**

Run: `npm test -- --run src/features/settings src/services/mocks/handlers.test.ts src/shared/ui/components.test.tsx src/shared/components/layouts/AppLayout.test.tsx`

Expected: all focused tests pass.

---

### Task 6: Verification, Visual QA, And Delivery

**Files:**
- Modify: `README.md`
- Verify: all files changed since the phase base commit.

**Interfaces:**
- No new runtime interface.

- [x] **Step 1: Update README module status**

Describe Settings as Profile, Theme, and Preferences. Do not add a documentation-only commit.

- [x] **Step 2: Run a clean install and full verification**

Run in order:

```powershell
npm ci --legacy-peer-deps
npm test -- --run --maxWorkers=1
npm run lint
npm run typecheck
npm run build
git diff --check
```

Expected: installation succeeds; all tests pass; lint, TypeScript, build, and diff checks exit 0.

- [x] **Step 3: Controller-run development check**

The controller starts the development server after this task and verifies that `/app/settings` returns HTTP 200. This agent must not start a server.

- [x] **Step 4: Controller-run browser QA**

The controller inspects 1280x800, 768x900, and 390x844 after automated verification. It verifies light/dark/system changes, profile and preference save feedback, section navigation, no overlap, no horizontal page overflow, and no console errors.

- [x] **Step 5: Run final automated code review**

Review the full phase diff against this plan. Resolve only load-bearing findings, rerun affected tests, and repeat full verification.

- [x] **Step 6: Amend the documentation into the current code commit**

Stage `README.md`, the Settings specification, and this plan with the code already in the worktree, then run `git commit --amend --no-edit`. Do not squash, push, change branches, remove the worktree, or create a documentation-only commit.
