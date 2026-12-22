# AVENZA web: design system

Source: decision D18 in `avenza/V1_BUILD_SPEC.md`. AVENZA uses the colour system and visual patterns of the internal UI reference (rounded-2xl cards, gradient hero dashboards, toned KPI tiles), under the AVENZA brand. D18 replaces the blueprint's navy palette.

Tokens are CSS variables in `src/app/globals.css`, exposed to Tailwind through `@theme inline` and mapped onto the shadcn/ui variables, so shadcn components pick them up unchanged.

**Light mode only** for now. shadcn's `dark:` utilities only apply under a `.dark` class, which is never set.

## Colour tokens

| Token (Tailwind name)             | Value                 | Source       | Use                                                   |
| --------------------------------- | --------------------- | ------------ | ----------------------------------------------------- |
| `background`                      | `#F8FAFC`             | D18          | Page background                                       |
| `foreground`, `card-foreground`   | `#1E293B`             | D18          | Body text and headings                                |
| `card`, `popover`                 | `#FFFFFF`             |              | Cards, popovers                                       |
| `surface-2`, `secondary`, `muted` | `#F1F5F9`             | chosen       | Hover rows, tab tracks, neutral buttons               |
| `primary`                         | `#0A7BBF`             | D18          | Buttons, fills, active nav, focus ring                |
| `primary-dark`                    | `#0868A3`             | D18          | Hover, gradient end, **small text links**             |
| `brand-secondary`                 | `#0E9EC4`             | D18          | Gradients and decoration only (never text background) |
| `accent` / `accent-foreground`    | `#F0F9FF` / `#0868A3` | chosen       | Active nav item, tinted chips                         |
| `muted-foreground`                | `#475569`             | D18          | Secondary text                                        |
| `success` / `success-strong`      | `#22C55E` / `#15803D` | D18 / chosen | Icons and fills / text and badges                     |
| `warning` / `warning-strong`      | `#F59E0B` / `#B45309` | D18 / chosen | Icons and fills / text and badges                     |
| `error` / `destructive`           | `#EF4444` / `#DC2626` | D18 / chosen | Decoration / text and destructive buttons             |
| `border`                          | `#E2E8F0`             | D18          | Dividers, card outlines                               |
| `input`                           | `#7C8BA1`             | chosen       | Form control borders                                  |
| `ring`                            | `#0A7BBF`             |              | Focus ring                                            |

shadcn's `secondary` stays a neutral surface so shadcn components keep their meaning. The D18 "secondary" cyan is exposed as `brand-secondary`.

## Contrast (WCAG 2.2)

Several D18 colours fail AA for normal text, so each has a stronger companion for text. The D18 value stays for fills, icons and decoration.

| Pair                                     | Ratio       | Consequence                                    |
| ---------------------------------------- | ----------- | ---------------------------------------------- |
| White on `primary`                       | 4.57        | OK for button text                             |
| White on `primary-dark`                  | 5.97        | OK                                             |
| `primary` on background                  | **4.36**    | Fails: small links use `text-primary-dark`     |
| `primary-dark` on background / on accent | 5.70 / 5.60 | Link and active-nav text                       |
| White on `brand-secondary`               | **3.13**    | Decoration and gradient stops only             |
| White on `success` (#22C55E)             | **2.28**    | Text uses `success-strong` (5.02 on white)     |
| `warning-strong` on white / amber-50     | 5.02 / 4.84 | Warning text                                   |
| White on `error` (#EF4444)               | **3.76**    | `destructive` is #DC2626 (4.83)                |
| `foreground` on background               | 13.98       | Body text                                      |
| `muted-foreground` on background / white | 7.24 / 7.58 | Secondary text                                 |
| `input` border on white                  | 3.46        | Non-text 3:1 (WCAG 1.4.11)                     |
| `border` on white                        | **1.23**    | Decorative dividers only, never a control edge |

## Typography

Inter via `next/font/google` (self-hosted at build time), used as `font-sans`. Headings are bold and `tracking-tight`. Fluid sizes are theme tokens: `text-hero`, `text-h1`, `text-h2`, `text-h3` (CSS `clamp`).

## Utilities (`globals.css`)

| Utility                                         | Purpose                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| `max-w-wrap`, `container-px`, `section-spacing` | Page width, gutters, vertical rhythm of public sections          |
| `hero-gradient`                                 | Soft sky gradient behind public heroes                           |
| `heading-underline` (+ `-center`, `-start`)     | Gradient bar under section headings                              |
| `card-surface`                                  | White rounded-2xl card with border and soft shadow               |
| `shadow-brand`, `shadow-hero`                   | Primary-tinted shadows for buttons and heroes                    |
| `dash-rise`                                     | Entrance animation for dashboard cards (respects reduced motion) |
| `nav-link`                                      | Public header link with animated underline                       |

## Status

Status is never conveyed by colour alone. Always pair colour with an icon **and** text. `StatusBadge` enforces this: every tone has a default icon and the label is always text.

## Components

shadcn/ui (`new-york`, Radix) in `src/components/ui`: button (variants `default` gradient, `destructive`, `outline`, `secondary`, `ghost`, `link`, `white`, `glass`; sizes up to `xl` 48 px), card, badge, skeleton, alert, separator, sheet, tooltip, input, label, field, dialog, alert-dialog, tabs, switch (44 × 24 px track), textarea. Dialogs use `rounded-2xl` on `bg-card`.

Reusable AVENZA components:

| Component                                                                          | Path                                                   | Notes                                                                                                      |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `DashboardHero`                                                                    | `src/components/dashboard/dashboard-hero.tsx`          | Gradient greeting card: eyebrow, title, subtitle, actions, aside                                           |
| `KpiTile`                                                                          | `src/components/dashboard/kpi-tile.tsx`                | Toned metric tile (`tone`: primary, cyan, success, warning, danger, slate)                                 |
| `DashCard`, `CardTitle`                                                            | `src/components/dashboard/dash-card.tsx`               | Section card and its heading row (hint, link, action)                                                      |
| `ShortcutTile`                                                                     | `src/components/dashboard/shortcut-tile.tsx`           | Quick action; no `href` renders a disabled "Soon" tile                                                     |
| `StatusBadge`                                                                      | `src/components/data/status-badge.tsx`                 | Icon + text badge                                                                                          |
| `Avatar`                                                                           | `src/components/data/avatar.tsx`                       | Initials avatar; `shape="square"` + `toneKey` for product placeholders (no product images in V1)           |
| `SearchBar`, `filterSelectClass`                                                   | `src/components/data/search-bar.tsx`                   | Labelled search with optional filter slot; class for native filter selects                                 |
| `MobileList`, `MobileCard`, `CardDetail`, `DesktopTable`                           | `src/components/data/mobile-list.tsx`                  | Cards on phones, table from `md`                                                                           |
| `EmptyState`, `ErrorState`, `LoadingState`, `PageSpinner`, `PermissionDeniedState` | `src/components/states`                                | Shared data-view states                                                                                    |
| `PageHeader`                                                                       | `src/components/layout/page-header.tsx`                | Title, description, optional icon tile and actions                                                         |
| `ComingSoon`                                                                       | `src/components/layout/coming-soon.tsx`                | Placeholder for pages planned in later milestones                                                          |
| `DashboardShell`, `IdentityCard`                                                   | `src/components/layout/dashboard-shell.tsx`            | Business, admin and account shell                                                                          |
| `SideNav`, `BottomNav`                                                             | `src/components/layout/side-nav.tsx`, `bottom-nav.tsx` | Grouped sidebar; phone bottom bar with raised action and "More" sheet                                      |
| `SiteHeader`, `SiteFooter`, `PublicPageHero`                                       | `src/components/site`                                  | Public pages                                                                                               |
| `BrandLogo`                                                                        | `src/components/brand/brand-logo.tsx`                  | Gradient "A" tile plus wordmark                                                                            |
| `TextField`, `PasswordField`, `FormAlert`, `SubmitButton`                          | `src/components/forms`                                 | Labelled fields with field-level errors, show/hide password, pending buttons                               |
| `ToastProvider`, `useToast`                                                        | `src/components/feedback/toast.tsx`                    | Polite live-region toasts                                                                                  |
| `ConfirmDialog`                                                                    | `src/components/feedback/confirm-dialog.tsx`           | Alert dialog for destructive or important actions; pending and error states, optional form body (`formId`) |
| `SelectField`, `TextareaField`, `SwitchField`                                      | `src/components/forms`                                 | Native select, textarea and labelled switch (with "On"/"Off" text) in the field shell                      |
| `Pagination`, `PaginationInfo`, `PageSizeSelector`, `ListMetaBar`                  | `src/components/data/pagination.tsx`                   | Page window with ellipses, "Showing 1–20 of 240", page size                                                |
| `FilterTabs`                                                                       | `src/components/data/filter-tabs.tsx`                  | Status filter pills (`aria-pressed` buttons)                                                               |
| `DetailList`, `DetailItem`                                                         | `src/components/data/detail-list.tsx`                  | Label/value grid; empty values read "Not set"                                                              |
| `QrCode`                                                                           | `src/components/data/qr-code.tsx`                      | SVG QR code (`role="img"` with a label), 4-module quiet zone                                               |
| `CopyButton`                                                                       | `src/components/data/copy-button.tsx`                  | Copies a value (UPI ID, account number, IFSC) with a toast; labelled "Copy {label}"                        |
| `BackLink`                                                                         | `src/components/layout/back-link.tsx`                  | "← All shops" link above detail pages                                                                      |
| `MoneyField`                                                                       | `src/components/forms/money-field.tsx`                 | Rupee input with "₹" prefix and decimal keypad; the value stays text until `rupeesToPaise`                 |
| `MonthYearInput`, `formatMonthYear`                                                | `src/components/forms/month-year-input.tsx`            | MM / YYYY selects (expiry dates), "YYYY-MM" value; use with a `Controller`                                 |

**QR codes:** `qrcode-generator` (MIT, no dependencies, bundled types) renders the shop's UPI QR in the browser when no image is uploaded, on invoices, at checkout and on the customer's order page (M6). It was chosen over `qrcode`, which pulls in `yargs` and `pngjs`.

**Toast:** built in-house (about 130 lines) instead of adding `sonner`. AVENZA only needs short success and info notices in one live region. The custom version has no dependency, uses the design tokens directly, and announces through `role="status"`.

## Layout patterns

- **Public pages** (`(customer)` group): `SiteHeader` (sticky, inline nav from `md`, sheet menu on phones) and `SiteFooter`.
- **Dashboards** (business, platform admin, account): `DashboardShell`. From `lg`: a sticky sidebar with an identity card and grouped navigation. Below `lg`: a bottom bar with up to four items (one may be `raised`, for example "New bill") and a "More" sheet listing every group. The body gets bottom padding so content clears the bar.
- Items planned for later milestones show a "Soon" chip and are not links.

## Responsive rules

- Customer screens are mobile-first.
- Do not shrink desktop tables onto phones: use `MobileList` cards below `md`.
- POS (M4) is optimised for desktop and tablet, keyboard-driven, with large touch targets (`size="xl"`).
- Respect safe areas (`env(safe-area-inset-*)`); the viewport uses `viewport-fit=cover`.
