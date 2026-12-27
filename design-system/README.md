# KrishiHaat — The Harvest Ledger

A complete, self-contained visual design system for **KrishiHaat**, Bangladesh's farm-to-home harvest pre-order marketplace. The identity treats the product like a grower's field ledger: ruled cream paper, dotted leader rows, harvest dockets, honest tabular figures, ripe-mango orange for action, and fired-clay terracotta for emphasis.

- **Showcase:** open [`index.html`](index.html) directly, or run `python3 -m http.server 4173` from the repository root and visit `http://127.0.0.1:4173/design-system/`.
- **Written specification:** [`../DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md)
- **Machine-readable tokens:** [`tokens.json`](tokens.json) (canonical source remains [`styles/tokens.css`](styles/tokens.css))
- **No build step, no framework, no external CDN requests.** Fonts, images, CSS, SVG sprite and JavaScript are all local.

---

## 1. What is in the showcase

| Section | What it demonstrates |
| --- | --- |
| Cover | Identity statement, season seal, harvest docket motif |
| Foundations | Core palette, supporting neutrals, semantic tokens, type scale and specimens, spacing, radius, elevation, motion, motifs, icons |
| Component kit | Buttons, fields, checks, payment marks, status badges, alerts, steps, toasts, progress meters, pagination, empty state, card edge states |
| 01 Public navigation | Sticky desktop navbar and mobile sheet; guest/logged-in states; account dropdown |
| 02 Hero | Headline, CTAs, trust cues, mango photograph, floating harvest docket, season seal |
| 03 Harvest batches | Category filter chips, 3-up batch card grid, sold-out and harvest-passed edge states |
| 04 Batch details | 16:10 media, price block, trust notes, stock meter, sticky order panel |
| 05 Pre-order form | Read-only identity, phone, 64-district select, address, quantity stepper, live summary card, SSLCommerz payment option |
| 06 Footer | Logo + Bangla signature, quick links, crop categories, contact, X/Facebook/Instagram icons, legal row |
| 07 User dashboard | Buyer shell: stats, active pre-orders, upcoming harvests, quick links, order ledger |
| 08 Operator dashboard | Grower shell: verification pending banner, stats, open batches, featured batch, incoming pre-orders |
| 09 Admin dashboard | Admin shell: platform stats, revenue by category, payments table, verification queue, operations ledger |
| Handoff | Breakpoint table, implementation rules, do & don't, file map, asset credits |

The three dashboards are live shells inside a browser frame with **Desktop / Tablet / Mobile** preview toggles driven by container queries.

---

## 2. Files

```text
design-system/
├── index.html                 # Complete specimen book + SVG icon sprite
├── tokens.json                # Machine-readable token export
├── README.md                  # This file
├── assets/
│   ├── fonts/                 # Self-hosted WOFF2 (Fraunces, Inter, Hind Siliguri)
│   └── images/                # Local WebP harvest photography
├── scripts/
│   └── app.js                 # Showcase interactions only (vanilla JS)
├── styles/
│   ├── tokens.css             # Design tokens — single source of truth
│   ├── base.css               # @font-face, reset, type primitives, layout, motion
│   ├── components.css         # Public primitives + public page sections
│   ├── dashboard.css          # Browser frame, app shell, role dashboards
│   └── showcase.css           # Specimen-book layout only — do not ship
└── review/                    # Curated browser screenshots from QA
```

### Shipping to the client repo

1. Copy `assets/fonts/`, `assets/images/` (replace with KrishiHaat's own photography before launch), `styles/tokens.css`, `styles/base.css`, `styles/components.css` and `styles/dashboard.css`.
2. Do **not** copy `styles/showcase.css` or `scripts/app.js` — they are the specimen book's chrome and demo behaviour. Re-implement the data hooks listed in §6 in the real client (React, Vue or plain JS).
3. Load the stylesheets in this order: `tokens.css` → `base.css` → `components.css` (→ `dashboard.css` for authenticated areas).
4. Reuse the SVG sprite definitions from the top of `index.html` (mark, navigation icons, status icons) in the app shell.
5. Bind status text to the mapping in §4 through one `StatusBadge` component — never hand-pick badge colours per screen.

---

## 3. Foundations

### 3.1 Core palette (documented brand colours)

| Token | Hex | Name | Use |
| --- | --- | --- | --- |
| `--color-rice` | `#FAF6EE` | Rice | Page canvas, light text on forest |
| `--color-forest` | `#1F4D2E` | Forest | Brand green, hero, primary surfaces, headings on light |
| `--color-mango` | `#E39A2B` | Saffron / Mango | Primary actions, sun motif, progress; **ink or forest-deep text on it** |
| `--color-clay` | `#C4552D` | Terracotta / Clay | Rules, accents, fills and large text; darken to `--color-clay-deep` under small light text |
| `--color-ink` | `#1C2A22` | Ink | Primary text |

### 3.2 AA-safe companions

| Token | Hex | Notes |
| --- | --- | --- |
| `--color-cotton` | `#FFFDF8` | Raised cards, forms, dockets |
| `--color-husk` | `#F2ECDF` | Sunken fills, inset rows |
| `--color-chaff` | `#DED4C0` | Strong borders / labels |
| `--color-chaff-soft` | `#EBE3D4` | Quiet dividers |
| `--color-ink-soft` | `#4F6157` | Secondary text — 6.13:1 on rice |
| `--color-ink-faint` | `#5D6E64` | Fine print — 5.02:1 on rice |
| `--color-forest-deep` | `#0E2E1D` | Footer, sidebar, dark bands, display headings |
| `--color-forest-mid` | `#2A6442` | Hover/secondary green |
| `--color-mango-bright` | `#F4B25C` | Saffron text/icons on dark — 5.27:1 on forest |
| `--color-mango-ink` | `#A84E0A` | Orange text on light — 5.18:1 on rice |
| `--color-clay-deep` | `#B84C26` | Clay fill under small light text — 4.75:1 with rice |
| `--color-clay-ink` | `#8C3A1F` | Terracotta text — 7.11:1 on rice |

Support tints (`--color-forest-soft`, `--color-forest-wash`, `--color-mango-wash`, `--color-clay-wash`) exist for subtle fills only.

> Never place small white text directly on `--color-mango` or `--color-clay`; both fail AA at body sizes. Use ink/forest-deep text on mango, or `--color-clay-deep`/`--color-clay-ink` with light text.

### 3.3 Typography

- **Display — Fraunces** (variable, Latin): heroes, section titles, money totals, batch names, numerals in tables. Optical size 100–144 and `SOFT`/`WONK` axes are used in the specimen book; fallbacks are Iowan Old Style / Palatino / Georgia.
- **Interface — Inter** (variable, Latin): body copy, controls, tables, labels.
- **Brand signature — Hind Siliguri** (500/600): the Bangla wordmark কৃষিহাট only.
- Scale: `--text-display` 46→78px, `--text-display-sm` 36→56px, `--text-h1` 32→44px, `--text-h2` 26→34px, h3 24px, h4 20px, lead 17→20px, body 16px, small 14px, xs 12px.
- Display sizes use tight tracking (`-0.032em` to `-0.02em`) and `0.98–1.1` line-height; body copy is `1.6`.
- Money uses Fraunces with tabular lining figures (`৳1,260`); quantities use Inter tabular figures (`420 kg`).

### 3.4 Space, shape, depth, motion

- **Space:** 4px base grid (`--space-1` = 4px … `--space-28` = 112px). Section rhythm `clamp(4rem, 8vw, 7.5rem)`, container max 78rem (1248px), gutter `clamp(1.25rem, 4vw, 2rem)`, grid gap 24px, navbar 72px.
- **Radius:** 6 / 10 / 12 / 16 / 20 / 28px + pill. Cards use 16px, panels 20px, large media 28px. Avoid pill-shaped containers except chips, badges and small buttons.
- **Depth:** Five restrained shadows (`xs`, `sm`, `card`, `float`, `dialog`) plus 1px `chaff` borders. Most surfaces are flat paper on paper.
- **Motion:** `--duration-fast` 140ms, `--duration-base` 220ms, `--duration-slow` 420ms, `--duration-reveal` 720ms; easing `cubic-bezier(0.22, 1, 0.36, 1)`. All transforms, reveal transitions and smooth scrolling are disabled under `prefers-reduced-motion: reduce`.
- **Focus:** 2px `--color-mango-ink` outline, 3px offset; 5px halo on inputs (`--focus-halo`).

### 3.5 Motifs

- **Ruled paper** — faint horizontal rules on the forest hero and showcase cover.
- **Harvest docket** — compact paper slip with dashed rules and tabular figures (hero card, cover preview).
- **Dotted leader rows** — label ······· value, used in batch facts, summaries and specs.
- **Season seal** — circular stamp (`Season 2026–27`) in clay/mango; never a faux rubber stamp texture.
- Avoid burlap, wheat sheaves, tractor clip art, purple/blue SaaS gradients, glassmorphism, neon glows, pill cards, looping carousels or confetti.

---

## 4. StatusBadge — one source of truth

Statuses are rendered as `<span class="status status--{tone}">Label</span>` (dot + text; use `.status--plain` for payment transaction IDs where a plainer capsule is wanted). Colour is never the only signal — every badge carries a written label and a dot.

| Domain | API value | Label | Class / tone |
| --- | --- | --- | --- |
| Order | `pending` | Pending | `.status--neutral` |
| Order | `confirmed` | Confirmed | `.status--info` |
| Order | `dispatched` | Dispatched | `.status--warn` |
| Order | `delivered` | Delivered | `.status--success` |
| Order | `failed` | Failed | `.status--danger` |
| Order | `cancelled` | Cancelled | `.status--rose` |
| Payment | `unpaid` | Unpaid | `.status--neutral` |
| Payment | `paid` | Paid | `.status--success` |
| Payment | `refund_pending` | Refund pending | `.status--refund` |
| SSLCommerz | `VALID` | Valid | `.status--success` |
| SSLCommerz | `FAILED` | Failed | `.status--danger` |
| SSLCommerz | `CANCELLED` | Cancelled | `.status--rose` |
| Batch | `open` | Open / Booking open | `.status--open` |
| Batch | `dispatched` | Dispatched | `.status--info` |
| Batch | `delivered` | Delivered | `.status--success` |
| Batch | `cancelled` | Cancelled | `.status--rose` |
| Derived | sold out (stock = 0) | Sold out | `.status--neutral` overlay on media |
| Derived | harvest date passed | Harvest passed | `.status--rose` |

All status fg/bg pairs exceed 6:1 contrast; see `tokens.json → color.status`.

---

## 5. Component and class map

### Public primitives (`components.css`)

| Pattern | Classes / attributes |
| --- | --- |
| Brand lockup | `.brand`, `.brand--light`, `.brand__mark`, `.brand__text`, `.brand__name`, `.brand__bn`; no `aria-label` on the anchor so both scripts are read |
| Buttons & links | `.btn` + `.btn--primary` (mango), `--forest`, `--secondary`, `--outline`, `--ghost`, `--destructive`, `--light`, `--outline-light`; sizes `--sm`, `--lg`, `--block`; `.btn__count` for inline counters; `.icon-btn`, `.icon-btn--bordered`; `.text-link`, `.text-link--light`; `.eyebrow`; `.breadcrumb` |
| Status | `.status`, `.status--open/info/warn/refund/success/danger/rose/neutral`, `.status--plain` (no dot), `.status--lg` |
| Forms | `.field`, `.field__label`, `.field__hint`, `.field__error`, `.field--error`, `.input`, `.select`, `.textarea`, `.input[readonly]`, `.input-wrap`, `.select-wrap`; `.form-grid`, `.field--full`, `.form-card`, `.form-product`, `.form-step`, `.form-step__head/no/title/hint`; `.field-note` |
| Quantity | `.qty`, `.qty__btn`, `.qty__input`, `.qty__unit`, `.qty.is-invalid`; `.qty-preset`, `.qty-presets`, `.qty-meta`, `.qty-row` |
| Checks & choices | `.check` (custom checkbox), `.choice` (payment radio card with `:has(input:checked)`), `.choice__body/title/desc`; `.paymarks[role="group"]`, `.paymark` |
| Chips & tags | `.chip` with `aria-pressed`; `.chip__count`; `.tag`; `.filter-row`, `.chips`, `.filter-row__count` |
| Alerts & toasts | `.alert` (default info), `.alert--warn/success/danger/refund/neutral`, `.alert__title`, `.alert__body`; `.toast`, `.toast--danger`, `.toast__icon/body/title/desc/close`; `.demo-toast-region` |
| Progress | `.progress`, `.progress__bar` (`style="--value:78%"`), `.progress--mango/warn/rose/thin`, `.stock-line`, `.stock-line .low` |
| Steps | `.steps`, `.steps--two`, `.steps--compact`, `.step`, `.step__head/num/line/title/desc` |
| Lists & empty | `.empty-state`, `.empty-state__icon/title/desc`; `.list-empty`; `.mini-empty`, `.mini-title` |
| Avatars | `.avatar`, `.avatar--lg`, `.avatar--xl`, `.avatar--mango`, `.avatar--clay`, `.avatar--ghost` |
| Tables | `.data-table`, `.table-wrap` (scrollable wrapper), `.table-status` (stacked order + payment badges), `.num`, `.table-prod`, `.txn-id`, `.amount`; specimen-only `.pagination`, `.page-btn`, `.page-gap` |

### Public sections (`components.css` + `index.html`)

| Section | Root and key classes |
| --- | --- |
| Navbar | `.kh-nav[data-auth]`, `.kh-nav--sticky`, `.kh-nav__inner`, `.kh-nav__links`, `.kh-nav__link`, `.kh-nav__actions`, `.nav-auth--guest/user`, `.nav-user`, `.nav-account`, `.nav-dropdown` (`__head/item/item--danger/sep`), `.kh-nav__toggle`, `.kh-nav__mobile` (`__links`, `__link`, `__mobile-auth`, `.kh-mobile-guest`, `.kh-mobile-user`) |
| Hero | `.kh-hero`, `.kh-hero__grid`, `.kh-hero__copy`, `.kh-hero__context`, `.kh-hero__title`, `.kh-hero__lead`, `.kh-hero__actions`, `.kh-hero__proof`, `.kh-hero__visual`, `.kh-hero__sun`, `.kh-hero__photo`, `.kh-seal`, `.kh-hero__docket`, `.docket__head`, `.leader-row` |
| Batch cards | `.kh-harvests` (full-bleed section with inner `.container`), `.sec-head`, `.batch-grid`, `.batch-card[data-category]`, `.batch-card__media/status/cat/body/origin/title/desc/meta/stock/foot`, `.price`, `.price__amount`, `.price__unit`; edge states `.batch-card--soldout`, `.batch-card--passed` |
| Batch details | `.detail-page`, `.breadcrumb`, `.detail-grid`, `.detail-main`, `.detail-hero`, `.detail-hero__stamp`, `.detail-head` (`__meta/__origin`), `.detail-facts`, `.fact`, `.detail-body`, `.detail-story`, `.field-note`, `.detail-grower`, `.order-panel` (`.order-panel__top/label/price/min/save/stock/rows/cta/buyer/fine/trust`) |
| Pre-order | `.preorder`, `.preorder__grid`, `.form-card`, `.form-product`, `.form-step`, `.form-grid`, `.qty-row`, `.qty-presets`, `.qty-preset`, `.qty-meta`, `.choice`, `.form-choice`, `.form-terms`, `.form-submit`; `.summary-card` (`__head/title/no/product/rows/total/note/steps`); totals driven by `data-price`, `data-delivery`, `data-min`, `data-available` |
| Footer | `.kh-footer`, `.kh-footer__grid`, `.kh-footer__brand`, `.kh-footer__tagline`, `.kh-footer__socials`, `.footer-col`, `.footer-col__title`, `.footer-contact`, `.kh-footer__bottom` |

### Dashboards (`dashboard.css`)

| Pattern | Classes / attributes |
| --- | --- |
| Preview frame | `.browser`, `.browser__bar`, `.browser__dots`, `.browser__url`, `.browser__tag`, `.dash-viewport[data-device="desktop|tablet|mobile"]`; `container-type: inline-size; container-name: dash` |
| Device toolbar | `.dash-toolbar`, `.segmented`, `.segmented__btn` (`aria-pressed`), `.dash-toolbar-group` |
| App shell | `.kh-app` (grid: sidebar + main), `.kh-app.is-collapsed`, `.kh-app.is-menu-open`, `.kh-app[data-verified="false"]`; `.kh-side`, `.kh-side__brand`, `.kh-side__collapse`, `.kh-side__context/context-text`, `.dash-role-tag`, `.kh-side__nav`, `.side-link` (`.is-active`, `.side-link__label`, `.side-link__badge`), `.kh-side__foot`, `.side-note`, `.side-user`, `.dash-scrim` |
| Topbar | `.kh-main`, `.kh-topbar`, `.kh-topbar__menu`, `.kh-topbar__heading`, `.kh-topbar__eyebrow`, `.kh-topbar__title`, `.kh-topbar__spacer`, `.top-home`, `.kh-topbar__bell`, `.kh-topbar__user`, `.kh-topbar__user-meta` |
| Content | `.kh-content`, `.page-head` (`__title/__sub/__actions`), `.stat-grid`, `.stat-card` (`__top/label/icon/meta/value/unit`), `.dash-grid`, `.dash-stack`, `.dash-card` (`__head/__head--bordered/body/foot/title/sub`) |
| Lists & rows | `.order-list`, `.order-item` (`__thumb/body/title/meta/badges/side/amount/sub`), `.batch-row` (`__top/name/thumb/meta/body/bar/nums`), `.ledger-list`, `.next-card`, `.next-list`, `.next-item`, `.quick-links`, `.quick-link`, `.role-strip` |
| Operator | `.verify-banner` (visible only when `data-verified="false"`), `.verify-actions`, `.verify-checks`, `.verify-profile`, `.verify-foot`, `.needs-verify` (dimmed + pointer-events none), `.feature-card` (`__kicker/top/metrics/metric/meta/progress/visual`) |
| Admin | `.bar-list`, `.bar-row` (`__label/track/fill/val`), `.bar-row__fill--mango/mid/wheat/clay/info`, `.chart__summary/total/caption`, `.verify-*` queue card, `.ledger-list` |
| Container breakpoints | `@container dash (max-width: 960px)` icon rail; `@container dash (max-width: 620px)` off-canvas sheet; `@container dash (max-width: 360px)` compact stat cards |

### Icons

The inline `<svg>` sprite at the top of `index.html` defines 47 symbols: brand marks `#i-mark` / `#i-mark-inverse`, arrows/chevrons, navigation, dashboard, status, payment and UI icons plus X/Facebook/Instagram. Reference with `<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>`. Icons are 24×24, 1.75px stroke, round caps. The full ID list is in `../DESIGN_SYSTEM.md §4.1`.

---

## 6. Showcase interaction hooks (`scripts/app.js`)

These attributes exist **only in the showcase**; use them as a behavioural specification when building the real client.

| Feature | Hook |
| --- | --- |
| Scroll reveal | `.reveal` → `.is-visible` via IntersectionObserver (skipped under reduced motion) |
| Demo toast region | `#demo-toasts`; buttons with `data-demo-toast="Message"` and optional `data-toast-title`; dismiss via `.toast__close`; max 3 visible, auto-dismiss after 5.2s |
| Navbar auth demo | `#nav-demo[data-auth="guest|user"]`; buttons `[data-nav-state="guest|user"]`; logout `[data-logout-nav]` |
| Account dropdown | `[data-account-toggle]` toggles `.nav-user.is-open` + `aria-expanded`; Escape / outside click / item click closes |
| Mobile navbar | `[data-nav-toggle]` toggles `.kh-nav.is-open` + `aria-expanded`; links / Escape / outside click close |
| Batch filter | `[data-filter="all|fruit|vegetable|rice|honey"]` chips in `#ch-03`; cards `#batch-grid .batch-card[data-category]`; count `#batch-count`; `[data-filter-jump]` |
| Pre-order calculator | `#preorder-form`, `#pre-qty`, `[data-qty-step="-1|1"]`, `[data-qty-preset]`, `#qty-msg`, `#pre-submit`, `.summary-card[data-price][data-delivery][data-min][data-available]`, output slots `[data-summary="qty|subtotal|delivery|total"]`; validates whole kg within range, disables submit on error, updates preset/stepper states |
| Save toggle | `[data-save-toggle]` toggles `aria-pressed` and fires a toast |
| Table regions | `.table-wrap` receives `role="region"`, a named label and `tabindex="0"` only while horizontally scrollable |
| Dashboard panel | `[data-dashboard]` containing `.kh-app` and `.dash-viewport` |
| Device preview | `[data-device-toggle] [data-set-device="desktop|tablet|mobile"]` → `.dash-viewport[data-device]`, `aria-pressed` |
| Sidebar collapse | `[data-sidebar-collapse]` toggles `.kh-app.is-collapsed` + `aria-expanded` (desktop/wide container only) |
| Mobile dashboard sheet | `[data-dashboard-menu]` toggles `.kh-app.is-menu-open`; `[data-dashboard-close-scrim]`, side-link click, Escape close |
| Verification demo | `[data-verified-toggle] [data-set-verified="true|false"]` → `#operator-app[data-verified]`; when pending, `.needs-verify` controls get `tabindex="-1"` + `aria-disabled="true"` |
| Guide bar | `.spec-bar__nav` scroll fade; `[data-spy]` links track sections via scroll position |

Demo totals: Mango default **10 kg × ৳120 + ৳60 delivery = ৳1,260**; Honey example **2 kg × ৳420 + ৳80 = ৳920**. The form is `novalidate` and uses `form.reportValidity()` on submit so native required-field messages still work; no real payment is started.

---

## 7. Responsive behaviour

Public pages use viewport media queries; dashboards use named container queries so they adapt inside the preview frame and in split panes.

| Viewport | Public pages | Dashboard container |
| --- | --- | --- |
| `< 520px` | 1-col cards, 20px gutter, stacked checkout, hero media below copy, footer 1-col at ≤520px | ≤620px: off-canvas sidebar, 2-up stat cards; ≤360px: 1-up stat cards |
| `520–767px` | Hamburger navbar at ≤767px; 1-col batch grid ≤767px; footer 2-col at 521–900px (brand spans both); in-card forms 1-col at ≤540px | Same off-canvas sheet |
| `768–1023px` | 2-col batch grid; hero and batch detail stack at ≤1023px; checkout stacks at ≤900px; detail facts 4→2 at ≤640px | ≤960px: 70px icon rail, single-column dashboard content |
| `1024–1279px` | 1248px container, 3-col batch grid, 2-col detail with sticky order panel, 2-col checkout | Expanded 244px sidebar, 4-up stat cards, 2-col content grid |
| `≥ 1280px` | Same grid at full 1248px max width; display type reaches 78px | Same shell; collapsed rail optional |

Public CSS uses desktop-first `max-width` queries at 1120, 1023, 900, 767, 640, 560, 540 and 520px. The showcase guide bar becomes horizontally scrollable on narrow phones with an edge fade; the design system itself has been checked from 360px to 1440px with no horizontal overflow.

---

## 8. Accessibility

- **Contrast:** all body/UI text pairs meet WCAG 2.1 AA (≥ 4.5:1); status badges meet ≥ 6:1; large display text and fills meet ≥ 3:1. See `tokens.json`.
- **Not colour-only:** statuses always include a dot and label; sold-out / harvest-passed cards retain text labels and disabled actions.
- **Keyboard:** visible `:focus-visible` outlines on every interactive element; account menu, mobile nav and dashboard sheet close on Escape; horizontally scrollable table regions become keyboard-focusable only while they overflow.
- **Labels & semantics:** icon-only controls carry `aria-label`; `aria-expanded` / `aria-pressed` / `aria-controls` track state; decorative SVGs and images use `aria-hidden` or empty `alt`; meaningful photos have descriptive `alt`; step sequences are ordered lists; the Bangla wordmark is real text.
- **Reduced motion:** reveals, transforms, smooth scrolling and cover animations are removed under `prefers-reduced-motion: reduce`.
- **Automated review:** `axe-core` 4.x (WCAG 2.0/2.1 A/AA + best practices) reports **0 violations** at 1440px and 390px viewports after the final pass. Playwright checks cover keyboard toggles, filters, calculator validation, dashboard devices and the mobile off-canvas sheet.

---

## 9. Asset credits & licences

### Typefaces (SIL Open Font License 1.1)

| Family | Designer / source | Files |
| --- | --- | --- |
| **Fraunces** | Undercase Type (Phaedra Charles & Flavia Zimbardi) — [Google Fonts](https://fonts.google.com/specimen/Fraunces) | `fraunces-normal-latin.woff2`, `fraunces-italic-latin.woff2` |
| **Inter** | Rasmus Andersson / The Inter Project Authors — [Google Fonts](https://fonts.google.com/specimen/Inter) | `inter-latin.woff2` |
| **Hind Siliguri** | Indian Type Foundry — [Google Fonts](https://fonts.google.com/specimen/Hind+Siliguri) | `hind-siliguri-bengali-500.woff2`, `hind-siliguri-bengali-600.woff2` |

OFL permits bundling and self-hosting; keep the licence notice with the font files when redistributing.

### Photography (local WebP derivatives)

| File | Subject | Source & credit | Licence |
| --- | --- | --- | --- |
| `assets/images/hero.webp` (1120×1400) | Ripe mangoes in a bowl | Unsplash — image CDN ID `photo-1519096845289-95806ee03a1a` ([source](https://images.unsplash.com/photo-1519096845289-95806ee03a1a)) | [Unsplash License](https://unsplash.com/license) |
| `assets/images/batch-mango.webp` (1200×750) | Ripe mangoes in a basket | **“Mangoes in a basket 01”** by Fiktube, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mangoes_in_a_basket_01.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `assets/images/batch-lychee.webp` (1200×750) | Lychees on the branch | **“Lychee Fruit”** by RuggyBearLA, [Flickr](https://www.flickr.com/photos/21874566@N07/2994559792) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `assets/images/batch-pineapple.webp` (1200×750) | Growers moving pineapples by bicycle | **“The pineapple pluckers of countryside”** by Hirakbabu, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_pineapple_pluckers_of_countryside.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `assets/images/batch-potato.webp` (1200×750) | New potatoes | Unsplash — image CDN ID `photo-1518977676601-b53f82aba655` ([source](https://images.unsplash.com/photo-1518977676601-b53f82aba655)) | [Unsplash License](https://unsplash.com/license) |
| `assets/images/batch-rice.webp` (1200×750) | Rice grains | Unsplash — image CDN ID `photo-1586201375761-83865001e31c` ([source](https://images.unsplash.com/photo-1586201375761-83865001e31c)) | [Unsplash License](https://unsplash.com/license) |
| `assets/images/batch-honey.webp` (1200×750) | Honey jar with dipper | Unsplash — image CDN ID `photo-1558642452-9d2a7deb7f62` ([source](https://images.unsplash.com/photo-1558642452-9d2a7deb7f62)) | [Unsplash License](https://unsplash.com/license) |

Images were resized, centre-cropped and converted to WebP for this prototype. The Wikimedia/Flickr derivatives remain under their share-alike/attribution terms (credit above, indicate changes: cropped/resized); replace all imagery with **KrishiHaat's own farm and harvest photography** before launch. Unsplash attribution is not required by its licence but is recorded here in good faith.

---

## 10. Review screenshots

Curated QA captures live in [`review/`](review/). The set is indexed in [`review/README.md`](review/README.md): desktop 1440px, tablet 768px and mobile 390px views plus key states (account dropdown, operator pending, mobile sheet), produced from the final build with Playwright (Chromium) and compressed to WebP. Regenerate any time by serving the repository root and capturing the sections you need.

---

## 11. Scope & limitations

- This is a **design system and interactive showcase**, not the production client. Authentication, API calls, real payment through SSLCommerz, image uploads and live data are out of scope.
- Bengali is used only for the wordmark signature; body content is English per the product documentation. Hind Siliguri 500/600 is included for future localisation.
- Sample figures, names, districts, batches and transactions are illustrative and match the documented seed data and page specs where specified.
- `tokens.json` mirrors `tokens.css`; if you change a token, update both (or generate the CSS from JSON in the client repo).
