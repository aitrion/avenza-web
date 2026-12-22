# AVENZA web: architecture

## One app, three areas

| Area             | Route                                                                                                                          | Layout                                                                                     | Guard                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Public           | `src/app/(customer)` → `/`, `/shops`, `/about`, `/contact`                                                                     | `SiteHeader` + `SiteFooter`. Mobile-first; sheet menu on phones                            | none                                                                            |
| Auth pages       | `src/app/(customer)/(auth)` → `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/invite/[token]` | Centred `AuthCard` inside the public layout                                                | `GuestOnly` on login, register and verify-email (signed-in users are sent home) |
| Customer account | `src/app/(customer)/account`                                                                                                   | `DashboardShell` (sidebar from `lg`, bottom bar below)                                     | `RequireAuth requirement="signed-in"`                                           |
| Business         | `src/app/business` → `/business`                                                                                               | `DashboardShell` with the active-shop slot. Nav: `business/_components/nav-items.ts`       | `RequireAuth requirement="shop-member"`                                         |
| Platform admin   | `src/app/platform-admin` → `/platform-admin`                                                                                   | `DashboardShell` labelled "Platform admin". Nav: `platform-admin/_components/nav-items.ts` | `RequireAuth requirement="super-admin"`                                         |

- Each area has its own `layout.tsx`, `loading.tsx`, `error.tsx` and metadata title template. Business, platform admin, account and invitation pages are `noindex`.
- Nav items are typed (`src/components/layout/types.ts`) and grouped (`NavGroup`). `available` items link to a built page; `planned` items show a "Soon" chip and are not links. They become links as their milestone lands. Reports became a link in M5; Orders stays planned until M6.
- Business nav (`getBusinessNav(shopId, membership)`): Dashboard, Your shops; Sell (New bill, Bills, Customers, Khata); Stock (Products, Inventory); Online (Orders); Your shop (Employees, Reports, Shop settings). Each item names the permissions that show it (for example Employees needs `staff.view`, Shop settings `shop.view`, Reports `report.view`); items and empty groups the membership can't use are hidden. Usability only: the API authorises. Without an active shop only "Your shops" is shown.
- Admin nav: Dashboard; Manage (Shops, Customers); Platform (Settings, Audit log).
- Area shells are client components because nav items contain icon components, which cannot be passed from a server component as props.

### Business routes and the active shop

Shop-scoped screens live under **`/business/[shopId]/…`**, mirroring the API's `/shops/{shopId}/…`.

- The active shop is explicit in every URL: deep links work, refresh keeps context, and two tabs can work on two different shops without leaking state.
- `/business` is the shop picker: it lists `GET /me/memberships` with each shop's status.
- `/business/[shopId]` is the shop dashboard: the owner dashboard for `report.view`, otherwise the employee dashboard (M5, see "Dashboards and reports"). It validates the ID format and shows a permission-denied state when the shop is not in the user's memberships. The backend decides access.
- Reports (M5): `/business/[shopId]/reports`, `report.view` only.
- `/business/[shopId]/settings` (tabs Profile, GST & tax, Invoice, Marketplace, and Payments for `shop.settings.payment`) and `/business/[shopId]/employees` (+ `/[membershipId]`). There is no single-employee endpoint, so the detail page reads the shop's employee list.
- Catalogue and stock (M3): `/business/[shopId]/products` (list), `/products/new`, `/products/[productId]` (detail with stock and recent movements), `/products/[productId]/edit`, `/products/categories`, `/business/[shopId]/inventory` (summary, low-stock alerts, stock table) and `/inventory/movements`. See "Catalogue and inventory" below.
- Selling (M4): `/business/[shopId]/bills/new` (POS), `/bills` (list), `/bills/[billId]` (view, invoice, payment, cancel), `/customers`, `/customers/[customerId]`, `/khata` and `/khata/[customerId]`. See "Selling" below. The top bar shows a "New bill" button for `bill.create` everywhere except the POS itself; the Bills nav item excludes `/bills/new` (`AvailableNavItem.exclude`) so only "New bill" is highlighted there.
- Inactive shops: the shell shows `ShopAccessBanner` above every business page when the membership is suspended, pending setup or outside its validity (`shopValid: false`). `useShopAccessWatcher` subscribes to the query and mutation caches; a `shop_inactive` or `shop_expired` error refetches memberships (at most every 10 s), so the banner appears without a reload. `QueryState` renders those codes as "This shop is not active".
- The top bar's `ActiveShopSlot` shows the active shop's name and a "Switch" link when the user has several shops.

## Catalogue and inventory (`src/features/catalog`, `src/features/inventory`)

Built to the M3 contract in `avenza/V1_BUILD_SPEC.md`.

- **Access.** `catalogAccess(membership)` (`features/catalog/access.ts`) turns permissions into flags: `catalog.view` and `inventory.view` (employees, D2) see lists and details; `catalog.manage` adds and edits products and categories; `catalog.price.update` edits price and tax fields of an existing product (they render read-only and are never sent without it); `catalog.cost.view` shows purchase prices and stock value; `inventory.stock_in` and `inventory.adjust` show the stock dialogs. Usability only: the API authorises.
- **Money and tax.** Forms take rupees as text; `rupeesToPaise` (string-based, `lib/format/money.ts`) converts at the schema boundary, so no float reaches a payload. GST is chosen from `GST_RATE_PERCENTS` and sent as bps. Displayed prices are the server's.
- **Create and edit.** The product form schema (`productFormSchema(mode)`) outputs paise, bps and `null` for blanks. `toCreateProductBody` omits blank fields (a blank SKU is generated by the server). `toUpdateProductBody` diffs against the loaded product, sends only changed fields (`null` clears) plus `version`; a 409 `conflict` shows "changed by someone else" with a reload that refetches and remounts the form. `sku_taken` / `barcode_taken` land on their fields. The barcode field swallows Enter so a scanner never submits the form.
- **Stock.** Stock changes only through `stock-in` and `adjust`. A count sends `countedQuantity`; damage and expiry send a negative `delta`; "other" adds or removes with a note. The dialog blocks going below zero and shows `details.available` from `insufficient_stock`.
- **Cache.** Keys live under `["shops", shopId, "products" | "categories" | "inventory"]`. Every product or stock write stores the returned product in its detail query and invalidates product lists, categories (counts) and everything under `inventory` (summary, low stock, movements).
- **ProductSearchCombobox** (`features/catalog/components/product-search-combobox.tsx`): WAI-ARIA combobox with a debounced search of active products and, on Enter without a highlighted option, an exact barcode/SKU lookup (`GET …/products/lookup?code=`). It never submits a surrounding form and can clear itself after each pick. Built for the POS bill page (M4); the movements page uses it as a product filter.
- **No product images in V1** (founder decision): products show an initials tile toned by category (`ProductThumb`).

## Selling: customers, bills and khata (`src/features/customers`, `src/features/billing`, `src/features/khata`)

Built to the M4 contract in `avenza/V1_BUILD_SPEC.md`. Each feature has `schemas.ts` (Zod, types inferred), `api.ts`, `queries.ts` (key factory under `["shops", shopId, "customers" | "bills" | "khata"]`) and `hooks.ts` (mutations). Links live in `features/billing/links.ts`.

- **Permissions.** `bill.create` opens the POS; `bill.discount` unlocks line price edits and the bill discount; `bill.view_all` shows every bill, the bill-date field and (with `staff.view`) the employee filter, otherwise the list is titled "Your bills"; `bill.cancel` cancels; `customer.create` quick-adds, `customer.manage` edits; `khata.manage` records payments, adds credit and reverses entries (employees read khata only). Usability only: the API authorises.
- **POS draft** (`features/billing/pos-draft.ts`). A reducer holds lines, customer (none, shop customer or walk-in), discount, payment, date and notes. Adding a product already on the bill bumps its quantity, so repeat barcode scans count up. `inputProblems` blocks the preview on bad input; `saveProblems` adds the save-only rules (due needs a shop customer, the preview must be current).
- **Server preview.** `useBillPreview` debounces the request body (300 ms) and runs `POST …/bills/preview` through TanStack Query with `keepPreviousData`; changing the key aborts the stale request through the consumed `signal`. The totals panel shows only server figures. Before the first preview it shows a running sum clearly labelled as an estimate; that sum is never sent anywhere. Previews always send `payment.paidPaise: 0`, because the paid amount depends on the total being previewed. "Full" then sends the current preview's `grandTotalPaise` at save.
- **Save and idempotency.** `POST …/bills` sends an `Idempotency-Key`. A retry of the same body reuses the key, so a timeout can't create a second bill. A changed body, an `idempotency_key_reused` error or a success starts a new key. `insufficient_stock` (object or array `details`) marks the affected lines with the available quantity, `customer_required_for_due` points at the customer picker, and `validation` maps fields. On success the bill is stored in its detail query, inventory, products, customers, khata and bill lists are invalidated, and the page navigates to the bill view.
- **Keyboard.** `/` or F2 focuses product search (ignored while typing elsewhere), Ctrl/⌘+Enter saves, and Enter in the search runs the exact barcode lookup.
- **Invoice.** `BillInvoice` renders an A4 tax invoice from the bill's seller and customer snapshots, the server's lines, tax breakdown and totals, and `amountInWords` (`lib/format/amount-in-words.ts`, Indian numbering). UPI and bank details come from the shop's current settings. Printing uses `window.print()`; `globals.css` hides everything except `[data-print-area]` and sets `@page A4`. **PDF**: `createInvoicePdf` (`features/billing/invoice-pdf.tsx`) lazy-loads `html-to-image` and `jspdf` on first click, renders the invoice off-screen at A4 width, and slices pages between table rows. **WhatsApp**: a `wa.me` link with a text summary (`features/billing/share.ts`). It sends the customer's number when one is known and otherwise opens the contact picker.
- **Khata.** The overview lists accounts with a pending balance (or all) and a shop summary. The account page shows the balance summary and the ledger (newest first). Reversed entries are marked. A bill's due cannot be reversed from khata, so the bill must be cancelled instead. Payments can target one unpaid bill, capped at that bill's due, or the general balance.

## Dashboards and reports (`src/features/dashboard`, `src/features/reports`)

Built to the M5 contract in `avenza/V1_BUILD_SPEC.md`, including its "M5 clarifications". Sales count completed bills by bill date in Asia/Kolkata; every figure is the server's (paise until `formatPaise`). The only client arithmetic is display: the trend chip's percentage and chart bar heights.

- **Which dashboard.** `ShopDashboard` (route-private) renders `OwnerDashboard` for `report.view` and `EmployeeDashboard` otherwise. The owner dashboard calls only `GET …/dashboard`; the employee dashboard calls only `GET …/dashboard/me`, and nothing at all without `bill.create`. Usability only: the API authorises both.
- **Owner dashboard** (jai-mata-di AdminDashboard layout): hero with today's sales vs yesterday; KPI tiles for bills and collected today, yesterday, this week, this month vs last month to date, all-time, customers and pending khata; a 30-day sales chart (an empty state with "Create the first bill" for a new shop); recent bills; stock health with the low-stock list; top products and customers this month; and an orders card. While the order counts are zero and `recentOrders` is empty it says "Online orders arrive in a later update"; with data it shows the counts and the latest orders, ready for M6.
- **Employee dashboard**: the member's own today and month figures, a 14-day chart, own recent bills and a large "New bill" action.
- **Charts** (`components/charts/bar-chart.tsx`): a CSS column chart, no chart library. A single series in the brand primary, with the current period darker and its axis label bold ("Today"). Columns are capped at 24 px and rounded at the data end, with 2 px gaps. Up to 62 columns are focusable, each with an accessible name ("Mon, 21 Dec: ₹1,250.00, 4 bills") and a tooltip on hover and focus. "Show as table" lists every value; the sales report turns it off because its full table sits right below.
- **Reports page.** Tabs for Sales (day/month), Products, Employees, Payments, GST/Tax, Inventory and Khata. Only the open tab's report is fetched. The tab, range preset, custom `from`/`to` and `groupBy` are kept in the URL through `useListParams`. Each report shows server totals as tiles and a `ReportTable`: on desktop a table with caption, column headers, row headers and a totals footer, on phones one card per row plus a totals card. Null cost, profit and stock value show "—".
- **Range** (`features/reports/range.ts`): today, yesterday, this week (Monday start), this month (the default), last month and custom, all in the Indian calendar. A custom range must be real dates with from ≤ to and cover at most 366 days, counting both ends. Otherwise the fields show errors and no request is sent (the API validates again). Khata ignores the range: the page says so, and its query key and request leave the dates out.
- **CSV.** "Download CSV" calls `downloadReportCsv` (`?format=csv`) through `apiRequestFile`, so the Bearer token goes in the header and a 401 gets one refresh-and-retry. It never goes in a URL. The blob is saved with `saveBlob` (`lib/files/save-blob.ts`) under the `Content-Disposition` filename, falling back to the contract's `avenza-{report}-{from}-to-{to}.csv`. The web app never parses the CSV. Success and failure show a toast.
- **Cache.** Keys `["shops", shopId, "dashboard", "shop" | "me"]` and `["shops", shopId, "reports", kind, params]`. Saving or cancelling a bill and every khata write refetch both.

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

| File             | Role                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `client.ts`      | `apiRequest(path, schema, options)`, `apiRequestPage(path, itemSchema, options)`, `apiRequestBlob(path, options)` (binary responses such as the shop's UPI QR image) and `apiRequestFile(path, options)` (downloads such as report CSVs: blob plus the `Content-Disposition` filename). Base path `/api/v1`, JSON headers, `X-Request-ID`, optional `Idempotency-Key`, bearer token from the auth bridge, timeout, envelope parsing with Zod, error normalisation, single 401 refresh-and-retry. |
| `messages.ts`    | `describeApiError(error, overrides)`: the user-facing message for a code; `isShopAccessError` for `shop_inactive` / `shop_expired`.                                                                                                                                                                                                                                                                                                                                                              |
| `envelope.ts`    | Zod schemas for `{ data }`, `{ data, meta }`, `{ error }`, `FieldError`, `PageMeta`. Unknown fields are stripped, as the API conventions require.                                                                                                                                                                                                                                                                                                                                                |
| `errors.ts`      | `ApiError` (`status`, `code`, `message`, `details`, `requestId`, `fieldErrors`), `getFieldErrors()` for React Hook Form, fallback codes and user-safe messages.                                                                                                                                                                                                                                                                                                                                  |
| `request-id.ts`  | UUID v4 request IDs, with a fallback for non-secure contexts (tablets on a LAN IP).                                                                                                                                                                                                                                                                                                                                                                                                              |
| `auth-bridge.ts` | The seam to the auth feature: `configureAuth({ getAccessToken, refresh })`, registered by `src/features/auth/session.ts`. Concurrent 401s share one in-flight refresh.                                                                                                                                                                                                                                                                                                                           |

Errors:

- The backend error envelope becomes an `ApiError` with the server's `code`, `message`, `details` and `requestId`. Unknown domain codes are kept as strings.
- Non-envelope errors are mapped by status (5xx → `service_unavailable`).
- Client-only codes: `network_error` (no response), `timeout`, `invalid_response` (schema mismatch). The server never sends them.
- Caller aborts (TanStack Query cancellation) are re-thrown unchanged.
- `Retry-After` (delta-seconds or HTTP date) is parsed onto `ApiError.retryAfterSeconds`.
- A 401 triggers refresh-and-retry only for session codes (`unauthorized`, `token_expired`, `token_invalid`) or a non-envelope body. Domain 401s such as `invalid_credentials` are final.
- A 2xx with an empty body (202 from `resend-otp` and `forgot-password`) is treated like 204.
- Every request sends `X-Client: web`.
- `acceptStatuses` handles the one known non-2xx success: `GET /health` answers 503 with `{ data }` when the database is down.

Server-side calls (for example, rendering public marketplace pages on the server) will use a separate server-only client that calls `API_ORIGIN` directly. Not built yet.

## Auth session (`src/features/auth`)

Built to the M1 auth contract in `avenza/V1_BUILD_SPEC.md`.

- **Tokens.** The access token (15 min JWT) lives only in memory, in a vanilla Zustand store (`session-store.ts`) that the API client reads through the auth bridge. The refresh token is the httpOnly `avenza_rt` cookie scoped to `/api/v1/auth`; JavaScript never sees it, and `authSessionSchema` strips `refreshToken` if it ever appears in a body. Nothing auth-related touches localStorage or sessionStorage.
- **Restore on load.** `AuthProvider` (in `src/app/providers.tsx`) installs the bridge and calls `restoreSession()`, which sends `POST /auth/refresh` with `X-Requested-With: avenza-web` and `X-Client: web` and no body. Status moves from `restoring` to `authenticated` (user seeded into the `me` query), `anonymous` (401 or other definitive 4xx) or `unavailable` (network failure, 5xx, 408, 429: guards show "We couldn't check your session" with a retry, and nobody is signed out because of a blip).
- **Refresh on 401.** The API client asks the bridge to refresh; concurrent 401s share one in-flight refresh, then each request retries exactly once. If the refresh fails definitively, the session is cleared, cached user data is dropped, and the guard redirects to `/login?from=…`.
- **Across tabs.** Refresh tokens rotate and the backend revokes the whole session family if a rotated token is reused. Refreshes are therefore serialised across tabs with the Web Locks API (`navigator.locks`); a second tab waits and then sends the cookie the first one received. Browsers without Web Locks fall back to per-tab single-flight.
- **Late results.** A generation counter is bumped on every sign-in and sign-out; a refresh result that arrives after either is ignored.
- **Sign-in.** Login, verify-email and accept-invitation all return an `AuthSession`; `useCompleteSignIn` stores it, loads memberships and navigates with `getPostLoginPath`: a safe, permitted `?from=` wins; otherwise super admin → `/platform-admin`, one membership → `/business/{shopId}`, several → `/business`, else `/account`.
- **Sign-out.** `POST /auth/logout` (and `logout-all` for "everywhere"), best effort, then the session is cleared, the query cache emptied and the page reloaded with `window.location.replace`, so no in-memory state or bfcache page survives.
- **Guards.** `decideAccess` in `guard.ts` is a pure function used by `RequireAuth`. It renders the shared loading, error and permission-denied states. Guards are for usability; the backend authorises every request.
- **Errors.** `getAuthError(error, context)` maps contract codes to friendly copy, including `rate_limited` and `otp_resend_cooldown` with the `Retry-After` wait. Backend `validation_failed` field errors go onto the matching form fields.

## State

| Kind               | Where                                          | Rule                                                                                                                                                          |
| ------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server data        | TanStack Query                                 | Never copied into Zustand. Query keys follow `docs/CONVENTIONS.md`.                                                                                           |
| Small client state | Zustand stores in `src/stores`                 | Store factory + context provider (one store per tab, nothing shared between server requests). Persisted stores use `skipHydration` and rehydrate after mount. |
| Form state         | React Hook Form + Zod                          | Schemas live with the feature; backend field errors map onto form fields.                                                                                     |
| Tokens             | Memory only (`features/auth/session-store.ts`) | Access token in memory; refresh token in the httpOnly cookie. Never in localStorage or Zustand persistence.                                                   |

QueryClient defaults (`src/lib/query/query-client.ts`): `staleTime` 30 s; queries retry up to 2 times only for `network_error`, `timeout`, 429 and 5xx; mutations never retry automatically.

## Security

- The frontend never enforces security. Hiding UI by permission is for usability; the backend is authoritative and every data view has a permission-denied state for 403s.
- No secrets in the client: there are no `NEXT_PUBLIC_*` variables. `API_ORIGIN` is validated at startup.
- Prices, taxes and totals are never computed on the client. `formatPaise` only formats server values.
- Response headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` with `frame-ancestors 'none'`, a restrictive `Permissions-Policy` (`camera=()`, `microphone=()` and so on, but `geolocation=(self)` so shop forms can offer "Use my location"; the browser asks only when the button is pressed), no `X-Powered-By`. A full Content-Security-Policy with nonces is a later task. If camera-based barcode scanning is ever added to POS, `Permissions-Policy` must allow `camera=(self)`.

## Known behaviour

- `notFound()` inside a segment with a `loading.tsx` boundary renders the not-found page with `noindex`, but the HTTP status is 200 because the response has already started streaming. This affects `/business/[invalid-id]`. Business pages are `noindex`, so it is acceptable for now.
