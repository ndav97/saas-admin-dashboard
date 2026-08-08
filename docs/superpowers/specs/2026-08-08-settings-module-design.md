# Settings Module Design

**Date:** 2026-08-08
**Status:** Approved under the standing recommendation-first authorization

## Objective

Add a production-style Settings administration surface for the signed-in user. The phase covers three bounded areas: profile data, application theme, and working preferences.

The module must feel integrated with the existing SaaS dashboard. Profile changes update the global header, theme changes affect the whole application immediately, and server-backed preferences use the same typed mock API and TanStack Query patterns as Customers, Billing, Subscriptions, and Reports.

## Recommended Architecture

Use a hybrid model:

- Profile and working preferences are server state exposed by a typed `GET /api/settings` endpoint and section-specific `PATCH` endpoints.
- Theme is local UI state managed by a global React provider and persisted in `localStorage` under `nimbus-theme`.
- TanStack Query owns settings loading, caching, mutation, and cache replacement.
- React Hook Form and Zod own form state and validation.
- MSW validates mutations with the same schemas used by the client and updates the in-memory mock database.

This separates immediate rendering concerns from account data. A stored theme can be applied before the Settings request settles, while profile and preferences retain realistic network states.

## Route And Navigation

- Route: `/app/settings`.
- Settings becomes a lazy route, matching other feature modules.
- The page header title is `Configuracion` and the description is `Administra tu perfil, apariencia y preferencias.`
- A compact section navigation links to `#appearance-settings`, `#profile-settings`, and `#preferences-settings`.
- Desktop uses a restrained two-column layout with section navigation on the left and forms on the right.
- Mobile uses a horizontal, wrapping section navigation above the forms.
- All three sections remain on one route so changes are easy to scan and compare.

## Data Contracts

### Profile

```ts
type UserProfile = {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  role: 'admin' | 'manager' | 'viewer';
};

type UpdateUserProfileInput = Pick<UserProfile, 'name' | 'email' | 'jobTitle'>;
```

The role is displayed but cannot be edited from this phase.

### Preferences

```ts
type DateFormat = 'dd/mm/yyyy' | 'mm/dd/yyyy';
type WeekStart = 'monday' | 'sunday';
type InterfaceDensity = 'comfortable' | 'compact';

type UserPreferences = {
  timezone: 'America/Lima' | 'America/Bogota' | 'America/Mexico_City' | 'America/New_York';
  dateFormat: DateFormat;
  weekStart: WeekStart;
  density: InterfaceDensity;
  emailDigest: boolean;
  billingAlerts: boolean;
  productUpdates: boolean;
};
```

### Settings Response

```ts
type UserSettings = {
  profile: UserProfile;
  preferences: UserPreferences;
  updatedAt: string;
};
```

### Theme

```ts
type ThemePreference = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';
```

Theme is deliberately excluded from `UserSettings`; it is device-local and must be available before server state loads.

## API Contract

- `GET /api/settings` returns the current `UserSettings` snapshot.
- `PATCH /api/settings/profile` accepts `UpdateUserProfileInput` and returns the complete updated `UserSettings`.
- `PATCH /api/settings/preferences` accepts `UserPreferences` and returns the complete updated `UserSettings`.
- Invalid payloads return `422 VALIDATION_ERROR` with field-level details.
- The mock database includes a settings fixture and `resetMockDatabase()` restores it for deterministic tests.

Profile fixture:

- Name: Natalia Silva
- Email: natalia@nimbus.app
- Job title: Head of Operations
- Role: admin

Preference fixture:

- Timezone: America/Lima
- Date format: dd/mm/yyyy
- Week starts Monday
- Comfortable density
- Email digest enabled
- Billing alerts enabled
- Product updates disabled

## Theme Behavior

- `ThemeProvider` wraps the application inside `AppProviders`.
- Initial preference is read safely from `localStorage`; invalid values fall back to `system`.
- `system` resolves with `window.matchMedia('(prefers-color-scheme: dark)')` and reacts to OS changes.
- The resolved theme is written to `document.documentElement.dataset.theme`.
- `document.documentElement.style.colorScheme` is kept in sync for native controls.
- The preference is persisted whenever it changes.
- Dark theme is implemented with semantic CSS tokens under `:root[data-theme='dark']`; components do not gain theme-specific color classes.
- Density is server-backed and applied as `data-density` on the document root while Settings data is available. Compact density reduces main content spacing and common control/card spacing through focused semantic selectors, without changing font sizes.

## Page Sections

### Profile

- Avatar with initials derived from the current name.
- Editable name, email, and job title.
- Read-only role label `Administradora`, `Manager`, or `Visualizadora`.
- `Restablecer` returns the form to the last server snapshot.
- `Guardar perfil` sends the mutation.
- Client and API validation errors are shown next to fields.
- Successful save emits a polite status message and replaces the settings query cache.
- `AppHeader` reads the cached settings query and falls back to Natalia Silva while loading or unavailable.

### Theme

- A three-option segmented control: `Claro`, `Oscuro`, `Sistema`.
- Each selection applies and persists immediately; no separate save button.
- A concise live label reports the resolved theme when `Sistema` is selected.
- Theme controls remain usable even if the mock API fails.

### Preferences

- Timezone select.
- Date format select.
- Week start select.
- Density segmented control with `Comoda` and `Compacta`.
- Accessible switches for email digest, billing alerts, and product updates.
- `Restablecer` and `Guardar preferencias` follow the same mutation and feedback rules as Profile.

Language selection is excluded because the application is not localized; presenting an English option would create a setting that does not affect the product.

## Shared UI

Add a reusable `Switch` component because binary preferences need a semantic `role="switch"` control. It accepts `checked`, `onCheckedChange`, `label`, and optional `description`, exposes `aria-checked`, supports keyboard activation through a native button, and uses existing semantic tokens.

Do not introduce new production dependencies.

## Loading, Error, And Feedback States

- The page header and theme section render immediately.
- Profile and Preferences show stable skeleton cards during initial loading.
- Initial API failure shows a dedicated retry panel while Theme remains available.
- Mutation errors remain within their section and preserve unsaved values.
- Save buttons expose pending labels and are disabled during mutation.
- Success messages use `role="status"`; errors use `role="alert"`.
- Repeated submissions are prevented while a mutation is pending.

## Accessibility

- Every form control has a visible label.
- Section navigation has an accessible label.
- Forms use section headings and native form semantics.
- Switches expose label, description, `role="switch"`, and `aria-checked`.
- Theme mode uses `aria-pressed` through the segmented control.
- Status and error feedback is announced.
- Dark and light token sets retain readable contrast and visible focus rings.
- No page-level horizontal overflow from 320 px upward.

## Testing Strategy

Follow red-green-refactor for each behavior.

1. Schema tests cover trimming, email validation, required job title, enum values, and full preference payloads.
2. Theme tests cover stored preference loading, invalid fallback, system resolution, DOM application, persistence, and OS change listeners.
3. API contract tests cover GET, valid profile/preferences updates, validation errors, and mock reset.
4. Hook tests are exercised through page behavior rather than mocking TanStack Query internals.
5. Page tests cover loading, retry, populated values, reset, validation, successful mutations, failure preservation, theme changes, and header synchronization.
6. Shared Switch tests cover accessible state and toggling.
7. Full suite, lint, typecheck, build, and `git diff --check` must pass.
8. Visual QA covers 1280 px, 768 px, and 390 px viewports in light and dark themes, with overflow and console checks.

## Scope Exclusions

- Password or multi-factor authentication changes.
- Avatar file upload or image processing.
- Team management and invitations.
- Session/device management.
- Full product localization.
- Destructive account deletion.
- Notification delivery infrastructure.

These belong to later modules and are not implied by Profile, Theme, or Preferences.

## Delivery

- README, specification, and plan are staged with the Settings code and amend the current code commit with `git commit --amend --no-edit`; there is no documentation-only commit.
- This task does not squash, push, or change branches. Publication and any later integration into `main` are outside its scope.
- The controller performs the deferred browser QA after automated verification.
