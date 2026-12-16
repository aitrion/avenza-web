# AVENZA web: design system

Source: the product blueprint §9 ("clean, trustworthy retail SaaS"). Tokens are CSS variables in `src/app/globals.css`, exposed to Tailwind through `@theme inline` and used by shadcn/ui components.

**Light mode only** for now. shadcn's `dark:` utilities only apply under a `.dark` class, which is never set, so the OS dark-mode preference cannot half-apply dark styles.

## Colour tokens

| Token                  | Value     | Source         | Use                                     |
| ---------------------- | --------- | -------------- | --------------------------------------- |
| `--background`         | `#F7F9FC` | blueprint      | Page surface                            |
| `--foreground`         | `#263247` | blueprint      | Body text                               |
| `--card`, `--popover`  | `#FFFFFF` |                | Cards, popovers                         |
| `--navy`               | `#14213D` | blueprint      | Headings, strong text (`text-navy`)     |
| `--primary`            | `#2563EB` | blueprint      | Primary actions, links, active controls |
| `--primary-foreground` | `#FFFFFF` |                | Text on primary                         |
| `--success`            | `#16803C` | blueprint      | Completed, paid, available              |
| `--warning`            | `#B45309` | blueprint      | Pending, low stock, caution             |
| `--destructive`        | `#B91C1C` | chosen         | Destructive actions, failures           |
| `--muted-foreground`   | `#5B6B82` | chosen         | Secondary text                          |
| `--border`             | `#D9E1EC` | blueprint      | Dividers, tables                        |
| `--input`              | `#7C8BA1` | chosen         | Form control borders                    |
| `--ring`               | `#2563EB` |                | Focus ring                              |
| `--sidebar`            | `#14213D` | blueprint navy | Business and admin sidebar              |
| `--sidebar-foreground` | `#E6ECF5` |                | Sidebar text                            |
| `--sidebar-ring`       | `#93B4F5` | chosen         | Focus ring on navy                      |

## Contrast (WCAG 2.2)

| Pair                              | Ratio    | Requirement                 |
| --------------------------------- | -------- | --------------------------- |
| White on primary                  | 5.17     | AA text (4.5)               |
| Primary text on surface           | 4.90     | AA text                     |
| White on success / warning        | 5.02     | AA text                     |
| Success / warning text on surface | 4.76     | AA text                     |
| Body text on surface              | 12.22    | AA text                     |
| Navy on surface                   | 15.15    | AA text                     |
| Muted text on surface             | 5.14     | AA text                     |
| Destructive on white              | 6.47     | AA text                     |
| Focus ring (`#93B4F5`) on navy    | 7.67     | Non-text (3.0)              |
| `--input` border on white         | 3.46     | Non-text (3.0)              |
| `--border` (`#D9E1EC`) on white   | **1.32** | Too low for control borders |

The blueprint border `#D9E1EC` stays for dividers and table lines, which are decorative. Input borders identify a control, so WCAG 1.4.11 requires 3:1. That is why `--input` is the darker `#7C8BA1`.

## Typography

Inter via `next/font/google` (downloaded at build time and self-hosted; no runtime request to Google), exposed as `--font-inter` and used as `font-sans`. Headings `h1`–`h3` use navy.

## Status

Status is never conveyed by colour alone. Always pair colour with an icon **and** text (for example, the API status card: a check icon + "Operational", an alert icon + "Degraded", a cross icon + "Unreachable").

## Components

shadcn/ui (`new-york` style, Radix primitives) in `src/components/ui`: button, card, badge, skeleton, alert, separator, sheet, sidebar, tooltip, input, label, field. Shared states live in `src/components/states`. Layout primitives live in `src/components/layout`.

## Responsive rules

- Customer screens are mobile-first: bottom tabs below `md`, inline header navigation from `md`.
- Business and platform admin: full sidebar on desktop, collapsible icon rail, slide-in sheet on phones (`md` breakpoint, 768 px).
- Do not shrink desktop tables onto phones: give phones a list or card layout instead.
- POS (later) is optimised for desktop and tablet, keyboard-driven, with large touch targets. Note: the sidebar's Ctrl/Cmd+B toggle shortcut must be reviewed against POS shortcuts.
- Respect safe areas (`env(safe-area-inset-*)`) on phones; the viewport uses `viewport-fit=cover`.
