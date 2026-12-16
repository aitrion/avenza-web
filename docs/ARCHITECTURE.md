# AVENZA web: architecture

## One app, three areas

| Area           | Route                                        | Layout                                                                                                                                       | Navigation                                |
| -------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Customer       | `src/app/(customer)` → `/`                   | Mobile-first: sticky top header; inline nav from `md`; bottom tab bar on phones (safe-area aware)                                            | `(customer)/_components/nav-items.ts`     |
| Business       | `src/app/business` → `/business`             | `SidebarShell`: navy sidebar (full on desktop, icon rail when collapsed, slide-in sheet on phones), sticky top bar with the active-shop slot | `business/_components/nav-items.ts`       |
| Platform admin | `src/app/platform-admin` → `/platform-admin` | Same `SidebarShell`, labelled "Platform admin" so it is never confused with a shop                                                           | `platform-admin/_components/nav-items.ts` |

- Each area has its own `layout.tsx`, `loading.tsx`, `error.tsx` and metadata title template. Business and platform admin are `noindex`.
- Nav items are typed (`src/components/layout/types.ts`): `available` items link to a built page; `planned` items are shown but not interactive, with a visible "Planned" label. They become links as their phase lands.
- Area shells that pass nav items are client components (`business-shell.tsx`, `platform-admin-shell.tsx`) because nav items contain icon components, which cannot be passed from a server component as props.
- Auth guards per area arrive with the identity phase. Until then the areas are open placeholders with no data.

### Business routes and the active shop

Shop-scoped screens live under **`/business/[shopId]/…`**, mirroring the API's `/shops/{shopId}/…`.

- The active shop is explicit in every URL: deep links work, refresh keeps context, and two tabs can work on two different shops without leaking state.
- `/business` is the shop picker. Once sign-in exists it lists memberships (`GET /me/memberships`).
- `/business/[shopId]` exists as a placeholder to fix the route shape. It validates the ID format only; the backend decides access.
- The top bar's `ActiveShopSlot` always shows the active shop ("None selected" today).

## API proxy

The browser only calls **same-origin `/api/v1`**. `next.config.ts` rewrites `/api/v1/:path*` to `${API_ORIGIN}/api/v1/:path*`.

Why: the backend's auth design keeps the refresh token in an httpOnly cookie scoped to `/api/v1/auth`. That cookie only works reliably when the browser sees the API as same-site. A Netlify web origin calling a Render API origin would be cross-site and break it. The proxy makes the cookie first-party and removes CORS preflights.

Trade-offs and follow-ups:

- The rewrite destination is fixed at build time; changing `API_ORIGIN` in production needs a rebuild. If runtime configuration, header allowlisting or custom upstream errors are needed later, replace the rewrite with a catch-all route handler (`app/api/v1/[...path]/route.ts`). The client does not change.
- When the API is unreachable, the proxy answers with a plain-text 500. The API client normalises that into `service_unavailable`.
- Behind the proxy the Go API sees the web server's IP. Per-IP rate limits in the auth phase need the backend to trust `X-Forwarded-For` from the proxy only.
- On Netlify, external rewrites become proxied requests; a sleeping free-tier backend may exceed the proxy timeout. Revisit at deployment.

## API client (`src/lib/api`)

The single HTTP client. ESLint forbids `fetch` anywhere else.

| File             | Role                                                                                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client.ts`      | `apiRequest(path, schema, options)` and `apiRequestPage(path, itemSchema, options)`. Base path `/api/v1`, JSON headers, `X-Request-ID`, optional `Idempotency-Key`, bearer token from the auth bridge, timeout, envelope parsing with Zod, error normalisation, single 401 refresh-and-retry. |
| `envelope.ts`    | Zod schemas for `{ data }`, `{ data, meta }`, `{ error }`, `FieldError`, `PageMeta`. Unknown fields are stripped, as the API conventions require.                                                                                                                                             |
| `errors.ts`      | `ApiError` (`status`, `code`, `message`, `details`, `requestId`, `fieldErrors`), `getFieldErrors()` for React Hook Form, fallback codes and user-safe messages.                                                                                                                               |
| `request-id.ts`  | UUID v4 request IDs, with a fallback for non-secure contexts (tablets on a LAN IP).                                                                                                                                                                                                           |
| `auth-bridge.ts` | The seam for the auth phase: `configureAuth({ getAccessToken, refresh })`. Concurrent 401s share one in-flight refresh. Nothing is registered yet.                                                                                                                                            |

Errors:

- The backend error envelope becomes an `ApiError` with the server's `code`, `message`, `details` and `requestId`. Unknown domain codes are kept as strings.
- Non-envelope errors are mapped by status (5xx → `service_unavailable`).
- Client-only codes: `network_error` (no response), `timeout`, `invalid_response` (schema mismatch). The server never sends them.
- Caller aborts (TanStack Query cancellation) are re-thrown unchanged.
- `acceptStatuses` handles the one known non-2xx success: `GET /health` answers 503 with `{ data }` when the database is down.

Server-side calls (for example, rendering public marketplace pages on the server) will use a separate server-only client that calls `API_ORIGIN` directly. Not built yet.

## State

| Kind               | Where                          | Rule                                                                                                                                                          |
| ------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server data        | TanStack Query                 | Never copied into Zustand. Query keys follow `docs/CONVENTIONS.md`.                                                                                           |
| Small client state | Zustand stores in `src/stores` | Store factory + context provider (one store per tab, nothing shared between server requests). Persisted stores use `skipHydration` and rehydrate after mount. |
| Form state         | React Hook Form + Zod          | Schemas live with the feature; backend field errors map onto form fields.                                                                                     |
| Tokens             | Memory only (auth phase)       | Never in localStorage or Zustand persistence.                                                                                                                 |

QueryClient defaults (`src/lib/query/query-client.ts`): `staleTime` 30 s; queries retry up to 2 times only for `network_error`, `timeout`, 429 and 5xx; mutations never retry automatically.

## Security

- The frontend never enforces security. Hiding UI by permission is for usability; the backend is authoritative and every data view has a permission-denied state for 403s.
- No secrets in the client: there are no `NEXT_PUBLIC_*` variables. `API_ORIGIN` is validated at startup.
- Prices, taxes and totals are never computed on the client. `formatPaise` only formats server values.
- Response headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` with `frame-ancestors 'none'`, a restrictive `Permissions-Policy`, no `X-Powered-By`. A full Content-Security-Policy with nonces is a later task. If camera-based barcode scanning is ever added to POS, `Permissions-Policy` must allow `camera=(self)`.

## Known behaviour

- `notFound()` inside a segment with a `loading.tsx` boundary renders the not-found page with `noindex`, but the HTTP status is 200 because the response has already started streaming. This affects `/business/[invalid-id]`. Business pages are `noindex`, so it is acceptable for now.
