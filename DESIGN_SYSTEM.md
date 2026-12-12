# Design System: CompletePoolApp

Status: Complete

Source of truth for web tokens: `tailwind.config.ts` and `src/app/globals.css`. Do not hard-code hex values in components; use the tokens.

## Tone and brand
Clean, professional and high-contrast. The app is read on a phone in direct sun, so every text level must pass contrast. Brand colors are royal blue and cyan-teal, with gold as a minor warm highlight. No stock photos inside the app; icons are simple line icons.

Flat and solid, not decorative. The app bar and the sign-in panel are a single solid `navy-900` with a teal rule marking the current page. Don't add gradients, glow blobs, blur/glass panels, background colour washes, two-tone headings, or staggered entrance animations. Group related numbers in one panel split by hairlines (a ledger), not a row of identical floating stat cards.

## Color tokens
Light theme only. Dark theme is deferred; when added, define it as a second token set rather than per-component overrides.

| Token | Value | Use |
|---|---|---|
| `navy-900` / `navy-700` / `navy-500` | #0b2a63 / #1a56db / #3f74e3 | Deep accents, nav and links, hovers |
| `navy-800` / `teal-850` | #0c3a63 / #0a5566 | Legacy gradient stops; no longer used by the shell |
| `chrome-400` / `chrome-100` | #8fb2f5 / #e9f1ff | Light blue tints, subtle panels |
| `teal-700` | #0e7490 | Primary CTA (white text 5.36:1), focus ring |
| `teal-800` / `teal-900` | #0a5f77 / #06414a | CTA hover, text on bright teal |
| `teal-500` / `400` / `300` | #14b8c9 / #3dd0de / #8fe3ec | Accents on dark surfaces only; never as text on white |
| `gold-600/500/400` | #de911d / #f0b429 / #f7c948 | Minor warm highlights |
| `night` | #0f1622 | Dark feature sections |
| `surface` | #f4f7fc | App background |
| `ink` | #1a2333 | Body text (15.76:1) |
| `muted` | #5b6784 | Secondary text (5.65:1) |
| `faint` | #63708c | Tertiary text, placeholders (4.97:1) |
| `line` / `field` | #dbe3ee / #7a8cae | Decorative borders / input borders (3.39:1) |
| `warn` | #b45309 | Needs attention (low stock) |
| `pending` | #475569 | Not yet done |
| `aqua` | #0e7490 | In progress |
| `danger` | #b91c1c | Errors, destructive |
| `good` | #166534 | Success |

Shadows: `--shadow-card` (a 1px lift; the card's `line` border does the work) and `--shadow-lift` (popovers and menus only), in `globals.css`.

Calendar job fills are the `--status-*` variables in `globals.css`, set from these tokens with `theme()`. Use tokens rather than raw hex values in components and CSS. White text on a coloured fill stays at full opacity; build hierarchy with weight, not transparency.

## Typography scale
Inter via `next/font` (`--font-inter`), fallback `system-ui, sans-serif`. Use Tailwind's size scale: `text-xs` (12), `text-sm` (14), `text-base` (16, body), `text-lg` (18), `text-xl` (20), `text-2xl` (24), `text-3xl` (30) for page titles. Weights: 400 body, 500 labels, 600 headings. Body text never goes below 14px on mobile, and no text goes below 12px (`text-xs`), including table headers, chips and calendar event lines.

## Spacing and radius scale
Tailwind's 4px spacing scale (`1`=4px, `2`=8px, `3`=12px, `4`=16px, `6`=24px, `8`=32px). Radius: `rounded-lg` (8px) for inputs, buttons, cards and panels; `rounded-md` for segments inside a segmented control; `rounded-full` only for status chips, avatars and round icon buttons. Don't use `rounded-2xl`/`3xl`. Minimum touch target 44x44px.

## Core components
App bar (`src/components/AppShell.tsx`: solid `navy-900`, one row from `xl`, nav in its own horizontally scrolling row below that). Page titles come from `PageHeader` in one colour (`navy-900`). Buttons (`styles.ts`: solid teal primary, solid blue, white secondary with `field` border, destructive `danger`; no gradients). Segmented controls (white `rounded-lg` tray, active segment `navy-900`). Inputs with `field` border, cards with a `line` border and `--shadow-card`, status chips (`pending`, `aqua`, `good`, `warn`, `danger`), calendar (FullCalendar themed under `.calendar-shell`), tables, modals, toasts/notifications, PDF documents (invoice, receipt, estimate), and the Leaflet map on mobile. Build new UI from these before creating new variants.

## Responsive breakpoints
Mobile-first with Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. The office views are designed for `md` and up; worker views must work at 360px width with no horizontal scroll.

## Accessibility target
WCAG 2.2 AA. Text 4.5:1, UI component boundaries 3:1, visible `:focus-visible` outline (teal 2px; inputs show a 2px teal edge from border plus `ring-1`), full keyboard operation with Escape closing any popover and returning focus to its trigger, a "Skip to content" link in the app shell, semantic HTML and labelled inputs. Never rely on color alone for status; pair it with text or an icon.

## Languages / i18n
English only. Keep user-facing strings in plain components for now; if a second language is added, extract strings first. Dates and times render in the business timezone (see `src/lib/timezone.ts`).

## Icons and imagery
Simple line icons only. No stock photography in the app UI. Task photos are user content, shown via signed URLs.
