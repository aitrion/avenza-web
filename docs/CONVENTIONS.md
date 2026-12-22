# AVENZA web: conventions

## Code organisation

- **By feature.** `src/features/<feature>/` holds that feature's `api.ts` (calls through `src/lib/api`), `queries.ts` (key factory + `queryOptions`), `schemas.ts` (Zod, with types inferred from them) and `components/`.
- Feature folders are created when their phase starts, never ahead of time.
- Shared building blocks: `src/components` (UI, layout, states), `src/lib` (API client, query client, formatting), `src/validations` (shared Zod primitives), `src/stores` (cross-feature client state), `src/hooks`.
- Route-private components live next to the route in `_components/`.
- `src/components/ui` is shadcn/ui output. It is our source code: edit it when needed and keep it lint-clean. Add components with `npx shadcn@4.24.1 add <name>`, then **check the imports**: CLI 4.24.1 writes `import { cn } from "cn"` and adds an unrelated `cn` npm package. Change the import to `@/lib/utils` and remove the package.

## TypeScript

- `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`. No `any` (lint error).
- Types for API data are inferred from Zod schemas (`z.infer`). Do not hand-write duplicate interfaces.
- Type-only imports use `import type` / inline `type` (lint-enforced).

## Talking to the API

- Never call `fetch` directly (lint error outside `src/lib/api`). Use `apiRequest` / `apiRequestPage` with a Zod schema.
- Only call endpoints that exist in `avenza-backend/api/openapi.yaml`. Never invent endpoints or fields.
- Money is integer paise (`…Paise`), tax rates are basis points (`…Bps`), IDs are 24-char hex, timestamps are RFC 3339 UTC.
- Bills and orders send an `Idempotency-Key` (UUID v4) created once per logical attempt and reused on retry.

## Query keys

Each feature exports a key factory and `queryOptions`:

```ts
export const productKeys = {
  all: (shopId: string) => ["shops", shopId, "products"] as const,
  list: (shopId: string, params: ProductListParams) =>
    [...productKeys.all(shopId), "list", params] as const,
  detail: (shopId: string, productId: string) =>
    [...productKeys.all(shopId), "detail", productId] as const,
};
```

| Scope              | Prefix                 | Invalidation                                                  |
| ------------------ | ---------------------- | ------------------------------------------------------------- |
| Shop-scoped        | `["shops", shopId, …]` | Remove `["shops", shopId]` on shop switch or lost access      |
| Signed-in user     | `["me", …]`            | Cleared on logout (`authKeys.me()`, `authKeys.memberships()`) |
| Auth (public)      | `["auth", …]`          | `authKeys.invitation(token)`                                  |
| Public marketplace | `["marketplace", …]`   |                                                               |
| Platform admin     | `["admin", …]`         |                                                               |
| API status         | `["health", …]`        |                                                               |

Logout clears the whole cache (`queryClient.clear()`). Components use `useQuery(featureQueries.x(...))`, so keys and fetchers always travel together.

## Errors

- Branch on `error.code`, never on `message`. Show `message` to users; it is safe.
- Show the `requestId` as "Reference" in error UI so support can trace it.
- Map `validation_failed` onto forms with `applyServerFieldErrors(form.setError, error, fields)` (`src/features/auth/form-errors.ts`), which wraps `getFieldErrors`.
- 429 responses carry `error.retryAfterSeconds`; tell the user how long to wait.
- Handle unknown codes as a generic error.
- `describeApiError(error, overrides)` (`src/lib/api/messages.ts`) gives a user-facing message for a code, with per-screen overrides (for example `email_taken` → "This person is already a member of this shop.").

## Data views

Every data view handles loading, error, empty and permission-denied. Use `QueryState` (or the individual components in `src/components/states`). A 403 shows `PermissionDeniedState`, even if the screen is normally hidden by permission.

## Lists

- `useListParams(defaults, allowed)` (`src/hooks/use-list-params.ts`) keeps search, filters, sort, page and page size in the URL (`router.replace`, no scroll, defaults omitted). Changing anything but the page resets to page 1. Values outside `allowed` fall back to the default.
- Paginated lists use `ListMetaBar` and `Pagination` (`src/components/data/pagination.tsx`) with `keepPreviousData` and a dimmed `aria-busy` body while the next page loads.

## Permissions

- Check permission strings with `hasPermission(membership, PERMISSIONS.x)` (`src/features/auth/permissions.ts`), never role names (D1). Hiding or disabling UI is usability only; the API authorises every request.
- Read-only settings sections wrap their fields in a disabled `<fieldset>` and say who can change them.

## Forms

- React Hook Form + `zodResolver`. The schema lives in the feature's `schemas.ts`.
- Every input has a visible `<label>`; errors appear under the field, are linked with `aria-describedby` and set `aria-invalid`.
- Client validation is for usability; the backend validates again.
- Read watched values with `useWatch`, not `form.watch` (the React Compiler lint rule flags it).
- PATCH bodies send `null` to clear an optional field and leave out fields that are not edited.
- Money inputs are text in rupees (`MoneyField`); convert with `rupeesToPaise` in the schema and show existing values with `paiseToRupeesInput`. Never multiply floats by 100.
- Editable entities with `version` (products) send it on PATCH and handle 409 `conflict` with a reload, never by overwriting.
- Fields that a scanner fills (barcode) prevent Enter from submitting the form.

## Client state (Zustand)

- Only small, non-sensitive client state (saved PIN code, the cart, UI preferences). Never server data, never tokens. The cart keeps price estimates for display only; payable totals always come from the server.
- Use a store factory + context provider (`src/stores/location-store.tsx` is the reference). Persisted stores: `skipHydration: true`, rehydrate in the provider, validate persisted values with Zod in `merge`, and read hydration through `useSyncExternalStore` rather than store state.

## Accessibility

- Semantic landmarks (`header`, `nav` with `aria-label`, `main#main-content`), the skip link in the root layout, `aria-current="page"` on active links.
- Visible focus on every interactive element (`--ring`).
- Status is never colour alone: always an icon and text.
- Navigation targets are at least 40 px and primary customer actions 44 px (button `default` is 40 px, `lg` 44 px, `xl` 48 px). POS will use larger targets still.
- Respect `prefers-reduced-motion` (global rule in `globals.css`).

## Testing

- Vitest + Testing Library + jsdom. Tests live next to the code (`*.test.ts(x)`).
- Mock the network by stubbing `fetch` (`vi.stubGlobal`); helpers are in `src/test/render.tsx` (`renderWithQueryClient`, `jsonResponse`) and `src/test/auth-fixtures.tsx` (`stubApi` routes by "METHOD /path", user/session/membership fixtures, `renderWithAppProviders`).
- Components that use `next/navigation` mock it with `vi.mock("next/navigation", () => import("@/test/next-navigation"))`. Set `navigationState.pathname`, `.search` and `.params` (for `useParams`); `router.push` and `router.replace` update them. `notFound` throws.
- Shop fixtures (`makeShop`, `makeShopSummary`, `pageMeta`, `SHOP_ID`) are in `src/test/shop-fixtures.ts`; catalogue fixtures (`makeProduct`, `makeCategory`, `makeMovement`, `makeSummary`, owner and employee permission sets) in `src/test/catalog-fixtures.ts`. `ResizeObserver` is stubbed in `src/test/setup.ts` for Radix Switch and Tabs.
- Reset auth module state between tests: `resetSessionStore()`, `resetSessionModule()`, `resetAuthBridge()`.
- Test logic, hooks and critical components; query by role and label, as users do.
- End-to-end tests (Playwright) are added with the first core journey.

## Formatting and lint

- Prettier (100 columns, Tailwind class sorting). ESLint with zero warnings allowed.
- `npm run check` before pushing; CI runs the same steps plus the build.
