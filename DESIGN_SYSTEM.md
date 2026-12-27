# KrishiHaat Design System — The Harvest Ledger

**Version 1.0 · December 2026 · Status: approved for client implementation**

KrishiHaat is Bangladesh's farm-to-home harvest pre-order marketplace. Buyers reserve a share of a specific grower's crop in whole kilograms before it is harvested; the grower harvests to demand, packs on picking day and ships it to the buyer's door. This design system makes that promise feel **honest, agricultural and premium** — a field ledger you can trust, not a generic e-commerce template.

> **Reference implementation:** [`design-system/index.html`](design-system/index.html) — a self-contained interactive specimen book with a reusable CSS token/component library, local fonts and imagery, and vanilla-JS prototypes of every key interaction. Asset credits and class map live in [`design-system/README.md`](design-system/README.md); machine-readable tokens live in [`design-system/tokens.json`](design-system/tokens.json).

---

## 1. Creative direction

### 1.1 The idea — “Harvest Ledger”

A grower's ledger is ruled, dated and accountable. Every entry names the crop, the district, the harvest window, the kilograms and the price. KrishiHaat borrows that clarity:

- **Ruled paper** — cream sheets, fine dividers, dotted leader rows connecting labels to values.
- **Harvest docket** — a paper slip summarising one batch: crop, grower, district, harvest date, price, kilograms left.
- **Season seal** — a circular season stamp (`Season 2026–27`) — saffron on the hero, fired-clay on the cover — plus a larger saffron “sun” disc behind hero photography.
- **Ruled forest bands** — deep forest fields with faint horizontal ledger rules and a large architectural circle, used for the home hero and the showcase cover.
- **Editorial typography** — expressive Fraunces headings (with italic for emphasis), calm Inter body, tabular figures for money and weight.

### 1.2 What it is not

No burlap or jute texture, wheat sheaves, tractor clip art, faux rubber-stamp grunge, purple/blue SaaS gradients, glassmorphism, neon glows, pill-shaped cards, everything-rounded bubbles, looping carousels, parallax, bouncing icons or confetti. No copied layouts from Chaldal, Khaas Food or any other marketplace.

### 1.3 Design principles

1. **Provenance first.** Every harvest leads with crop, district, grower, harvest date and kilograms. Price and availability are never detached from those facts.
2. **Cream and forest carry the page; colour is a signal.** Saffron marks the single primary action and seasonal energy. Terracotta marks warmth, scarcity and emphasis. Neither becomes wallpaper.
3. **Honest numbers.** Whole kilograms, exact taka, flat delivery shown before checkout. Totals are tabular and never rounded away. The server recomputes `kg × pricePerKg + deliveryCharge`.
4. **One shell, three roles.** Every dashboard shares the forest sidebar, paper topbar and card grammar; only navigation, headline figures and actions change.
5. **Calm motion.** One entrance/reveal and one 4px card lift. Reduced-motion users get a static, complete page.
6. **Accessible by construction.** Documented brand hexes are used, with AA-safe derived tokens for text and small UI. Status is never colour-only.

---

## 2. Brand & identity

### 2.1 Logo

- **Mark:** a rounded-square tile containing a two-leaf sprout rising from a soil rule. `#i-mark` is the forest tile (saffron soil line, rice stem and upper leaf, saffron lower leaf); `#i-mark-inverse` is the rice tile used on dark surfaces (forest sprout, clay soil line, saffron lower leaf). Both are 40×40 symbols with an 11px corner radius.
- **Lockup:** mark + `KrishiHaat` in Fraunces 600 with slight tracking + optional Bangla signature `কৃষিহাট` in Hind Siliguri 500/600 (`lang="bn"`), set beside or beneath the Latin name (`.brand__text`, `.brand__name`, `.brand__bn`). The public navbar leads with the two-line lockup; footer and dashboard sidebars carry the same stacked lockup in light-on-forest (`.brand--light`).
- **On dark surfaces** (footer, hero, dashboard sidebar) use `#i-mark-inverse` with rice text. Never place the forest tile on a dark forest background without the inverse variant.
- **Clear space:** at least one mark-tile width on all sides; never stretch, rotate or recolour outside the palette.
- **Accessibility:** let the visible brand text be the accessible name — do not add an `aria-label` that overrides or omits the Bangla wordmark; mark the SVG itself `aria-hidden="true"`.

### 2.2 Wordmark typography

- Latin name: `.brand__name` — Fraunces 620, tracking `-0.028em`, line-height 0.95 (2.35rem mark, 1.42rem name in the navbar; sidebar shrinks to 2rem/1.22rem).
- Bangla signature: `.brand__bn` — Hind Siliguri 500 at 0.72rem, `lang="bn"`, muted to `--text-secondary` on light and `--text-on-dark-soft` on dark.

### 2.3 Signature devices

| Device | Form | Where |
| --- | --- | --- |
| Ruled paper | 1px `--border-subtle` rules / repeating 3.4rem ledger lines at 5% rice on forest | Hero, cover, details |
| Dotted leaders | `label ······· value` flex row with dotted bottom border | Batch facts, summaries, order totals |
| Harvest docket | Slip with dashed rules, dotted-leader rows and tabular values — a produce photo strip plus ledger rows on the cover, pure rows on the hero; tilted −1.6° | Hero, cover |
| Season seal | Circular stamp with tracked uppercase micro-copy and `Season 2026–27` | Hero, cover, campaign moments |
| Eyebrow | Short clay/mango rule + uppercase tracked label (`.eyebrow`) | Section headers |
| Chapter numerals | Oversized Fraunces italic/roman numerals `01`–`09` with micro label | Specimen book and editorial section breaks |

Use at most **one** signature device per section. When a screen starts to feel generic, add a ledger element — not another colour.

### 2.4 Voice & tone

- Plain, warm, specific. “Himsagar Mango · Rajshahi · Harvest 10 Jun 2027”, not “Fresh mangoes available now!”.
- Verbs are concrete: reserve, harvest, pack, pay securely, dispatch.
- Never promise instant delivery. The product is a **pre-order against a future harvest**; copy always names the harvest date and dispatch-after-harvest expectation.
- Sentence case for headings and buttons; uppercase only for tracked micro-labels/eyebrows.
- No exclamation-mark hype, no invented certification badges. Trust is carried by facts and SSLCommerz.

---

## 3. Design tokens

Canonical source: [`design-system/styles/tokens.css`](design-system/styles/tokens.css). Mirror: [`design-system/tokens.json`](design-system/tokens.json). Components consume tokens only — **never hard-code brand hexes**.

### 3.1 Documented core palette

| Token | Hex | Name | Contrast notes |
| --- | --- | --- | --- |
| `--color-rice` | `#FAF6EE` | Rice (cream) | Page canvas. Rice on forest 9.02:1; on forest-deep 13.65:1 |
| `--color-forest` | `#1F4D2E` | Forest green | Primary brand surface. Forest on rice 9.02:1 |
| `--color-mango` | `#E39A2B` | Saffron / mango | Fills, rules, large text. **Ink text on mango 6.36:1**; do not use white small text |
| `--color-clay` | `#C4552D` | Terracotta / clay | Rules, fills, large text. Rice text on it is only 4.16:1 → use `--color-clay-deep` |
| `--color-ink` | `#1C2A22` | Ink | Primary text. Ink on rice 13.88:1 |

### 3.2 Supporting palette (derived, AA-safe)

| Token | Hex | Usage | Contrast |
| --- | --- | --- | --- |
| `--color-cotton` | `#FFFDF8` | Raised cards, forms, dockets | Ink 14.72:1 |
| `--color-husk` | `#F2ECDF` | Sunken fills, inset rows, table headers | Ink-soft 5.61:1 |
| `--color-chaff` | `#DED4C0` | Strong rules, input/chip borders | Ink 10.18:1 |
| `--color-chaff-soft` | `#EBE3D4` | Quiet dividers | decorative |
| `--color-ink-soft` | `#4F6157` | Secondary text | 6.13:1 on rice; 5.61:1 on husk |
| `--color-ink-faint` | `#5D6E64` | Fine print/tertiary text | 5.02:1 on rice; 4.60:1 on husk |
| `--color-forest-deep` | `#0E2E1D` | Footer, sidebar, display headings on light, dark bands | Rice 13.65:1 |
| `--color-forest-mid` | `#2A6442` | Hover/secondary green | Rice 6.49:1 |
| `--color-forest-soft` | `#DCEBDD` | Green wash / info fills | Forest 7.86:1 |
| `--color-forest-wash` | `#EBF3EC` | Lightest green tint | Forest 8.60:1 |
| `--color-mango-bright` | `#F4B25C` | Saffron text/icons on dark, primary hover | 5.27:1 on forest; 7.97:1 on forest-deep |
| `--color-mango-ink` | `#A84E0A` | Orange accent text on light, focus ring | 5.18:1 on rice; 5.50:1 on cotton |
| `--color-mango-wash` | `#FBEAD1` | Soft orange fill | Mango-ink 4.73:1 |
| `--color-clay-deep` | `#B84C26` | Clay fill under small light text (seal) | Rice 4.75:1 |
| `--color-clay-ink` | `#8C3A1F` | Terracotta text, clay active states | 7.11:1 on rice |
| `--color-clay-wash` | `#F6E2D8` | Soft clay fill | Clay-ink 6.13:1 |

**Semantic aliases:** `--surface-canvas: rice`, `--surface-raised: cotton`, `--surface-sunken: husk`, `--surface-inverse: forest-deep`, `--surface-brand: forest`; `--text-primary: ink`, `--text-secondary: ink-soft`, `--text-tertiary: ink-faint`, `--text-on-dark: rice`, `--text-on-dark-soft: rgba(246, 240, 226, 0.76)`; `--border-subtle: chaff-soft`, `--border-strong: chaff`, `--border-brand: forest`; `--accent-primary: mango`, `--accent-text: mango-ink`.

### 3.3 Status colour system

Single source of truth for the shared **StatusBadge**. Each tone defines `fg`, `bg` and `dot`; body text on badge backgrounds is ≥ 6:1.

| Tone | Foreground | Background | Dot | Contrast |
| --- | --- | --- | --- | --- |
| `open` | `#1D5B3D` | `#DFF0E4` | `#1D5B3D` | 6.77:1 |
| `info` | `#1D5568` | `#E1EFF2` | `#1D5568` | 6.99:1 |
| `warn` | `#7C4E08` | `#F8EDCD` | `#A46810` | 6.10:1 |
| `refund` | `#8A3D1C` | `#F7E1D4` | `#B95532` | 6.03:1 |
| `success` | `#175538` | `#DCEFE2` | `#1F6B47` | 7.31:1 |
| `danger` | `#9B2C25` | `#F8E4E1` | `#B23A32` | 6.18:1 |
| `rose` | `#853A4E` | `#F4E3E8` | `#9C4A60` | 6.27:1 |
| `neutral` | `#4B5B63` | `#E9EEEC` | `#6F7F86` | 6.02:1 |

Class names: `.status--open`, `.status--info`, `.status--warn`, `.status--refund`, `.status--success`, `.status--danger`, `.status--rose`, `.status--neutral`. Modifiers: `.status--plain` (no dot — for transaction capsules), `.status--lg` (13px). Default badge is 12px/650 weight with a 6px dot, pill radius, auto width.

**Domain mapping (authoritative — mirrors `ARCHITECTURE §4.4`):**

| Domain | Raw value | Human label | Tone class |
| --- | --- | --- | --- |
| Order status | `pending` | Pending | `--neutral` |
| Order status | `confirmed` | Confirmed | `--info` |
| Order status | `dispatched` | Dispatched | `--warn` |
| Order status | `delivered` | Delivered | `--success` |
| Order status | `failed` | Failed | `--danger` |
| Order status | `cancelled` | Cancelled | `--rose` |
| Payment status | `unpaid` | Unpaid | `--neutral` |
| Payment status | `paid` | Paid | `--success` |
| Payment status | `refund_pending` | Refund pending | `--refund` |
| SSLCommerz status | `VALID` | Valid | `--success` |
| SSLCommerz status | `FAILED` | Failed | `--danger` |
| SSLCommerz status | `CANCELLED` | Cancelled | `--rose` |
| Batch status | `open` | Open / Booking open | `--open` |
| Batch status | `dispatched` | Dispatched | `--info` |
| Batch status | `delivered` | Delivered | `--success` |
| Batch status | `cancelled` | Cancelled | `--rose` |
| Derived | availableKg = 0 | Sold out | `--neutral` overlay on media |
| Derived | harvest date passed while open | Harvest passed | `--rose` overlay on media |

**Rules:** render everything through one `StatusBadge` component. “Confirmed” (order) and “Dispatched” (batch) deliberately share blue `info`; “Open” and “Delivered” use distinct greens; “Refund pending” has its own clay `refund` tone; “Sold out” is a *derived* neutral badge, never stored as a batch status. Always pair the colour with its text label and dot.

### 3.4 Typography tokens

| Role | Family | Weight | Size | Line-height | Notes |
| --- | --- | --- | --- | --- | --- |
| Display | Fraunces | 520 (`.display` / `.t-display`) | `clamp(2.9rem, 1.55rem + 4.7vw, 4.85rem)` (46→78px) | 0.98 | tracking `-0.032em`, `opsz 120`; italic `.em-italic` in mango-bright on dark |
| Display small | Fraunces | 520 (`.display--small` / `.t-display-sm`) | `clamp(2.25rem, 1.5rem + 2.7vw, 3.5rem)` (36→56px) | 1.02 | section headers, `opsz 100` |
| H1 | Fraunces | 500 base (`.t-h1`), components tune up to 530 | `clamp(2rem, 1.5rem + 1.8vw, 2.75rem)` (32→44px) | 1.05 | page titles |
| H2 | Fraunces | 500–550 | `clamp(1.65rem, 1.3rem + 1.2vw, 2.125rem)` (26→34px) | 1.1–1.12 | section/panel titles |
| H3 | Fraunces | 550–560 | 24px | 1.2 | card titles |
| H4 | Fraunces | 550–560 | 20px | 1.3 | compact titles |
| Lead | Inter | 400 | `clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)` (17→20px) | 1.62 | hero/deck copy |
| Body | Inter | 400–500 | 16px | 1.6 | default |
| Small | Inter | 400–600 | 14px (0.875rem) | 1.55 | meta, helper text |
| XS / micro | Inter | 550–700 | 12px (0.75rem) | 1.45 | badges, table headers, tracked uppercase labels (0.035–0.1em) |
| Money | Fraunces | 560–620 (`.t-money`, `.price__amount`) | context: 1.72rem card price, 2.15–2.45rem totals | 1.0–1.1 | lining tabular numerals, `৳` raised via `.currency` / `.t-money__currency` |
| Bangla signature | Hind Siliguri | 500/600 | 0.72rem in lockups | 1.0–1.3 | only for কৃষিহাট and optional Bangla accents |

- Fonts are self-hosted WOFF2 with `font-display: swap`: Fraunces variable (normal + italic), Inter variable, Hind Siliguri 500/600 Bengali subset.
- Heading tracking `-0.032em` display, `-0.02em` h2/h3. Never letter-space lowercase headings except tracked uppercase micro-labels.
- Money uses Fraunces with `font-variant-numeric: lining-nums tabular-nums`; body quantities use Inter `tabular-nums`.
- Line length: body 60–72 characters (`max-width: 38–42rem`); hero lead 33rem.
- Minimum text size 12px; long-form body never below 14px.

### 3.5 Spacing, layout & breakpoints

- **Scale:** 4px base — `--space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-7` 28, `-8` 32, `-10` 40, `-12` 48, `-14` 56, `-16` 64, `-20` 80, `-24` 96, `-28` 112px.
- **Section rhythm:** `--section-space: clamp(4rem, 8vw, 7.5rem)` (64→120px). Use tighter `2.5–4rem` between related subsections, `5rem` before footers/CTA bands.
- **Container:** max 78rem (1248px); narrow prose 44rem; gutter `clamp(1.25rem, 4vw, 2rem)` (20→32px); grid gap 24px (cards), 16px (compact).
- **Navbar height:** 72px; page anchors use `scroll-padding-top` ≈ 5.5rem to clear the sticky bar.
- **Grid:** 12-column conceptual grid in the kit/showcase; public batches grid `repeat(3, minmax(0,1fr))` → 2 columns at ≤1023px → 1 column at ≤767px. Footer 4 columns → 2 columns at ≤900px (brand spans both) → 1 column at ≤520px. Batch details `1.52fr / 0.88fr` → single column at ≤1023px. Checkout `1.35fr / 0.78fr` → single column at ≤900px. Dashboard content: 2-col split (`1.4fr / 0.85fr`) with sticky/aside panels.

| Range | Name | Key public behaviour | Dashboard container (`dash`) |
| --- | --- | --- | --- |
| `< 480px` | xs | 1-col cards, 20px gutters, stacked forms/checkout, hero media below copy, footer 1-col ≤520px | container ≤620px: off-canvas sidebar, 2-up stats; ≤360px: 1-up stats |
| `480–767px` | sm | Navbar collapses to hamburger at ≤767px; 1-col batch grid ≤767px; footer 2 columns at 521–900px; in-card forms stack ≤540px; hero stacks ≤1023px | off-canvas sheet |
| `768–1023px` | md | Batch grid 2-up; hero and batch detail stack at ≤1023px; checkout stacks ≤900px; footer 2-up ≤900px | container ≤960px: 70px icon rail, single-column content |
| `1024–1279px` | lg | 1248px container, 3-up batch grid, sticky order panel, 2-col checkout | expanded 244px sidebar, 4-up stats, 2-col content |
| `1280–1535px` | xl | Full container; display type extends toward 78px | same; optional collapsed rail (73px) |
| `≥ 1536px` | 2xl | Same 1248px container centred with generous margins | same |

Dashboard container queries use `container-type: inline-size; container-name: dash` on `.dash-viewport` with thresholds **960px, 620px, 360px**. Public breakpoints used in CSS (desktop-first `max-width` queries): 1120, 1023, 900, 767, 640, 560, 540, 520px. (600/720/980 are showcase-only.)

### 3.6 Radius, border, elevation, z-index

| Token | Value | Use |
| --- | --- | --- |
| `--radius-xs` | 6px | tags, micro chips, tiny stamps |
| `--radius-sm` | 10px | buttons, inputs, selects, textareas |
| `--radius-md` | 12px | compact controls, thumbnails, small panels (architecture baseline 0.75rem) |
| `--radius-lg` | 16px | batch cards, small panels, alerts |
| `--radius-xl` | 20px | large panels, dialogs, dark feature/next cards (`.dash-card` and `.stat-card` step down to 16px/14px) |
| `--radius-2xl` | 28px | hero media / large sheets |
| `--radius-pill` | 999px | status badges, chips, avatars only |

Borders: 1px default, 1.5px for emphasis/selected. Shadows: `--shadow-xs` `0 1px 2px rgba(23,39,31,.06)`; `--shadow-sm` `0 2px 10px rgba(23,39,31,.06)`; `--shadow-card` `0 18px 40px -26px rgba(12,43,30,.42)`; `--shadow-float` `0 28px 70px -28px rgba(8,30,21,.55)`; `--shadow-dialog` `0 40px 100px -30px rgba(6,22,15,.6)`. Z-index: base 1, sticky 40, drawer 60, dialog 80, toast 100.

### 3.7 Motion & focus tokens

- Easing: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; `--ease-standard: cubic-bezier(0.4, 0, 0.2, 1)`.
- Durations: fast 140ms (hover/press), base 220ms (menus, toggles, chips), slow 420ms (panels), reveal 720ms (scroll entrance).
- Focus: `2px solid var(--color-mango-ink)` with 3px offset; inputs use a 5px mango halo `0 0 0 5px rgba(233, 144, 40, 0.26)`. Never remove focus outlines.
- `prefers-reduced-motion: reduce`: disables reveals, transforms, cover/docket animations and `scroll-behavior: smooth`; content renders immediately.

---

## 4. Iconography & imagery

### 4.1 Icons

- Inline SVG sprite at the top of `design-system/index.html`; reference via `<svg class="icon" aria-hidden="true"><use href="#i-name"></use></svg>`.
- Style: 24×24 viewBox (brand marks 40×40), ~1.75px stroke, round caps/joins, no fills except brand mark and social glyphs. Inline sizes 14–22px; icon buttons 40×40px (`.icon-btn`) with optional `.icon-btn--bordered`.
- Sprite IDs in `index.html`: `i-alert`, `i-arrow-right`, `i-arrow-up-right`, `i-basket`, `i-bell`, `i-calendar`, `i-card`, `i-chart`, `i-check`, `i-check-circle`, `i-chevron-down`, `i-chevron-left`, `i-chevron-right`, `i-clock`, `i-close`, `i-desktop`, `i-facebook`, `i-globe`, `i-heart`, `i-home`, `i-info`, `i-instagram`, `i-layers`, `i-layout`, `i-leaf`, `i-lock`, `i-log-out`, `i-mail`, `i-mark`, `i-mark-inverse`, `i-menu`, `i-minus`, `i-mobile`, `i-package`, `i-phone`, `i-pin`, `i-plus`, `i-search`, `i-share`, `i-shield`, `i-sparkle`, `i-tablet`, `i-truck`, `i-user`, `i-users`, `i-x-circle`, `i-x-social`.
- Social: current **X logo** (`#i-x-social`), Facebook, Instagram — always exposed with a visible label or `aria-label`.
- Icon-only controls need `aria-label`; decorative icons are `aria-hidden="true"`.

### 4.2 Photography art direction

- Real produce and people, natural daylight, honest texture, no heavy filters, no stock-smiling handshakes. Prefer Bangladesh-specific crops/contexts where available.
- Crop 16:10 for batch cards and details (1200×750 WebP ≈ 80–220KB), 4:5 portrait for hero (1120×1400). Always specify `width`, `height`, `loading="lazy"` (except hero), and descriptive `alt`.
- Keep safe space for overlay badges (top-left status, top-right category tag) and the bottom-left cotton detail stamp; avoid placing text over busy areas of the photo.
- Sold-out media: `grayscale(.9)` + `opacity .68`; harvest-passed: warm desaturation `sepia(.35) saturate(.6)` + `opacity .72`. Overlay badges remain full contrast.
- The showcase uses licensed stand-in imagery (Unsplash, Wikimedia Commons CC BY-SA 4.0, Flickr CC BY 2.0) — replace with KrishiHaat's own photography before launch. Credits in §14 and `design-system/README.md`.

---

## 5. Components

All reusable primitives live in `styles/components.css` (public) and `styles/dashboard.css` (dashboards). Sizes below are CSS values from the reference implementation; the client repo maps them to its component library.

### 5.1 Button

- Base `.btn`: inline-flex, centred, gap 0.55rem, min-height 44px (2.75rem), padding 12px 19px, radius 10px, Inter 600 15px, `white-space: nowrap`, 140ms transitions. Small `.btn--sm`: 36px min-height, 13px, radius 9px. Large `.btn--lg`: 52px, 16px (hero actions, checkout submit). Block `.btn--block`: full width (mobile CTAs).
- Variants:
  - **Primary** `.btn--primary` — mango fill, ink text, inset 2px bottom shade. One per view. Hover mango-bright + shadow.
  - **Forest** `.btn--forest` — forest fill, rice text; dashboard affirmative actions and contexts where saffron is already used.
  - **Secondary** `.btn--secondary` — cotton fill, chaff border, ink text; neutral card actions.
  - **Outline** `.btn--outline` — transparent, chaff border, forest text; secondary actions on cream (“View all orders”, “View Details” on cards).
  - **Ghost** `.btn--ghost` — text-only forest; tertiary “Login”, icon-less dismissals.
  - **Destructive** `.btn--destructive` — `--status-danger-fg` (#9B2C25) fill, `#FFFAF3` text; cancel/delete confirmations only.
  - **On-dark** `.btn--light` (rice fill, forest-deep text) and `.btn--outline-light` (transparent, rice text, translucent rice border).
- Disabled: `opacity .52`, `cursor: not-allowed`, `box-shadow: none`, `pointer-events: none` — the label itself carries the reason (“Sold out”, “Booking closed”, “Only buyers can place orders.”). Never rely on a tooltip for a disabled reason.
- Loading: `.btn.is-loading` keeps the label width stable and sets `pointer-events: none`; add a spinner icon and disable double-submit.
- Counts: `.btn__count` pill inside buttons (used on dashboard quick actions and “Create batch”).
- Focus-visible uses the global outline. Icons inside buttons: 17–18px; `.icon--arrow` nudges 3px on hover.
- Text links (`.text-link`, `.text-link--light`) are single-line arrow links with an underline on hover; never let them wrap mid-label in tight rows (`flex: none; white-space: nowrap`).

### 5.2 StatusBadge

HTML: `<span class="status status--info">Confirmed</span>`. Optional `.status--plain` (dot hidden) for transaction-ID capsules and `.status--lg`. Use the mapping in §3.3; phrase labels in sentence case except SSLCommerz raw states if reproducing exact API values (use human labels Valid/Failed/Cancelled in UI). Never place a badge on a same-hue background.

### 5.3 Form controls

- **Field wrapper** `.field`: label 13px/600 ink above control; hint 12–13px `--text-secondary`; error text + red border + `aria-invalid="true"` + `aria-describedby`. Gap 6–8px.
- **Input / select / textarea:** min-height 46px (2.875rem), padding 11px 14px, cotton background, 1px chaff border, radius 10px, 15px Inter; placeholder `--ink-faint`; hover border darkens; focus forest border + 5px halo. Read-only: husk fill, ink-soft text, no edit affordance; still labelled. Textarea min-height 84px, vertical resize.
- **Select:** native select with custom chevron; 64 districts ordered alphabetically in production.
- **Form grid:** `.form-grid` is 2 columns on desktop (`.field--full` spans both, gap 14px), 1 column ≤540px.
- **Checks / radios:** `.check` rows pair a custom 18px check box (`input` inside `.check`, 1.5px chaff border, forest fill + rice tick) with 13px label text; keep the whole row tappable (min 44px touch height). A radio choice card uses `.choice`: cotton card, chaff border, radius 12px, CSS `:has(input:checked)` gives a forest border, forest-wash fill and inner 1px ring; shows `.choice__title` + `.choice__desc` + `.paymarks`.
- **Payment marks:** `.paymarks[role="group"]` holds `.paymark` chips (bKash, Nagad, Rocket, VISA, Mastercard, Internet banking) describing the gateway's supported methods; they are labels, not clickable logos.
- **Quantity stepper:** `.qty` 46px composer — minus button 40px (`.qty__btn`), numeric input 52px (`.qty__input`, `type="number"`, `inputmode="numeric"`, `min`, `max`, `step="1"`, `aria-describedby`), unit suffix `.qty__unit` (`kg`). Invalid state `.qty.is-invalid`: danger border and danger halo. Preset buttons (`.qty-preset`, `5 kg`, `10 kg`, `20 kg`, `50 kg`) carry `.is-active` and `type="button"`; they are shortcuts, not radio inputs.
- **Buttons in forms:** `.form-submit` wraps a flexible `.btn` (min 14rem) and a `.form-submit__note`; it stacks on narrow screens. The submit is primary and states the next step (“Continue to secure payment”); above it the summary card restates the total. A terms `.check` row sits between payment and submit.

### 5.4 Chips, tags & filters

- `.chip`: 36px min-height pill, chaff border, transparent fill, 13px/550 ink-soft; hover forest border/text; active (`aria-pressed="true"`) forest fill + rice text; optional `.chip__count` tabular count. Use for category quick filters and presets.
- `.tag`: small 6px-radius cotton label with forest text — used over media for category labels (“Fruit”, “Vegetable”) and crop categories.
- Filter toolbar on `/batches`: search input (icon + clear), Category select, District select, Sort select, optional active-filter chips with × removal and a “Clear all” ghost button. Every control has a visible `<label>` or `aria-label`; changes apply immediately and push URL params (no Apply button). The showcase demonstrates the chip row (`All harvests 6`, `Fruit 3`, `Vegetable 1`, `Rice & grain 1`, `Honey 1`) with a live count line (“Showing 3 of 6 open harvests”).

### 5.5 Alerts & toasts

- **Inline alert** `.alert`: radius 12px, tinted status background and text, optional `.alert__title` + body + inline underlined action; default tone is `info`; modifiers `.alert--warn`, `.alert--success`, `.alert--danger`, `.alert--refund`, `.alert--neutral`. Persistent banner (operator verification) uses `.alert.alert--warn.verify-banner` inside the dashboard content, full width, with the exact pending copy and a “See what admins review” link.
- **Toast**: `.toast` forest-deep card (22rem max, radius 12px, `--shadow-float`, rice text), icon tile (mango check or danger alert), `.toast__title` 650 + optional `.toast__desc` in `--text-on-dark-soft`, close `.toast__close`; rises in 220ms (`kh-rise`). Demo region `#demo-toasts` stacks max 3, auto-dismisses after 5.2s and pauses on hover (timer resumes with a 2.2s grace period). In production use `sonner` styled to these tokens and extend the hover pause to keyboard focus. **Never use `alert()` or `confirm()`**; destructive actions use an `AlertDialog` with explicit confirm/cancel copy.
- **Progress/meter:** `.progress` 8px track on husk, forest bar driven by `--value` (e.g. `style="--value:78%"`); `.progress--mango`, `.progress--warn` (clay), `.progress--rose`, `.progress--thin` variants. `.stock-line` above: “420 kg left of 500 kg” + “84%” (use `.low` at ≤20% remaining). Mark the meter with `role="img"` + `aria-label` or use `<progress>`.
- **Steps:** ordered list `.steps` / `.step` — `.step__head` holds the `.step__num` circle (forest fill, rice Fraunces numeral) and a dashed `.step__line` connector; below sit `.step__title` (Fraunces 1.15rem) and `.step__desc`. Four steps for “How KrishiHaat Works”; `.steps--two` is a compact 2×2 variant for cards, collapsing to one column on small screens.
- **Pagination** (specimen-only styles in `showcase.css`: `.pagination`, `.page-btn`, `.page-gap`): 30px square buttons, active forest fill + rice text, disabled chevrons at 35% opacity, ellipsis gap; 9 batches per page. Recreate with the same tokens in the client.
- **Empty state:** `.empty-state` dashed chaff panel, 48px husk `.empty-state__icon` circle, Fraunces `.empty-state__title`, `.empty-state__desc`, optional primary/secondary action. A compact `.list-empty` variant is used inside filtered card grids.
- **Skeleton loading (spec):** husk blocks with a subtle pulse (no shimmer sweep) matching final layout — batch cards 16:10 image block + title + two meta lines + price row; table rows; stat cards. Under reduced motion keep blocks static.

### 5.6 Tables & data display

- `.table-wrap` handles horizontal overflow in narrow dashboards and gets `role="region"`, `aria-label="<title> — scroll horizontally to see every column"`, and `tabindex="0"` **only while it actually overflows** (checked on load, resize, font load and device toggle).
- `.data-table`: headers 11px/650 uppercase tracked 0.035em in `--text-tertiary`, 1px chaff bottom border; cells 13px, padding 10px 12px (first cell flush left, last cell flush right and right-aligned), 1px `--border-subtle` row dividers, secondary text with `<strong>` in ink. Numeric cells add `.num` (tabular, no wrap); amounts use `.amount` (Fraunces 590); transaction IDs use `.txn-id` (monospace 11px); product cells use `.table-prod` (thumbnail 34px + two-line name/meta).
- There is no zebra striping or row hover fill — the rule lines carry the structure. On narrow dashboards, tables scroll horizontally rather than crushing columns; on public mobile pages, order history is presented as `.order-list` cards instead.
- Order rows/cards always show product thumbnail, title, meta line, both status badges (order + payment), quantity and total.

### 5.7 BatchCard

Anatomy: 16:10 `.batch-card__media` (rounded top 16px) with status overlay `.batch-card__status` top-left (`Booking open` → `.status--open`; edge states `.status--neutral` “Sold out” / `.status--rose` “Harvest passed”) and category label `.batch-card__cat` top-right; `.batch-card__body` is a flex column: `.batch-card__origin` (pin icon + district · grower), `.batch-card__title` (Fraunces 1.35–1.5rem, linked on orderable cards), `.batch-card__desc` (2-line clamp), `.batch-card__meta` (dashed top rule + dotted-leader rows for Harvest and Minimum order), `.batch-card__stock` (`.stock-line` “420 kg of 500 kg left” + “84%”, then `.progress` with `--value`; `.low` turns the number clay-ink at ≤20%), and `.batch-card__foot` (`.price` with Fraunces `.price__amount` + `.price__unit`, and an outline `.btn.btn--sm` “View details” with arrow). Edge cards (`batch-card--soldout`, `batch-card--passed`) desaturate the photo, drop hover lift, and replace the CTA with a disabled button whose label carries the reason (“Sold out”, “Booking closed”). Cards share equal height via flex; the lift is `translateY(-4px)` with `--shadow-card`; filtered-out cards use the `hidden` attribute.

### 5.8 Order panel (batch details)

Cotton panel (`.order-panel`), radius 20px, border `--border-subtle`, `--shadow-card`, padding 24px, sticky on desktop at `top: 6rem` (inside the ≥1024px two-column `.detail-grid`; static ≤1023px). Contents: `.order-panel__label` eyebrow “Reserve from this harvest”; `.order-panel__price` (Fraunces 2.45rem `৳120` + `/ kg`) and `.order-panel__min` “Minimum order · 5 kg”; circular `.order-panel__save` heart button with `aria-pressed` (toggles clay-wash fill + clay-ink icon, fires toast); `.order-panel__stock` on husk with `.stock-line` + progress; `.order-panel__rows` dotted leaders (Harvest day, Dispatch window, Delivery charge, Payment); `.order-panel__cta` with the primary button and `.order-panel__buyer` avatar note; `.order-panel__fine`; `.order-panel__trust` bullets with check icons. State copy is specified in §6.4.

### 5.9 Navigation components

- **Public navbar** (`.kh-nav`, add `.kh-nav--sticky` for production): 72px bar (`--navbar-height`), `rgba(250,246,238,.95)` rice glass with 1px `--border-subtle` bottom rule (sticky adds `backdrop-filter: blur(16px)`), aligned to the 1248px `.container`. Brand left; centre links Home, Harvest Batches, AI Assistant, About (`.kh-nav__link`, 14.4px/500, 8px rounded hover on husk, active `aria-current="page"` forest-deep/600 with a 16×2px mango dash underneath); right `.kh-nav__actions`: guest → ghost “Login” + primary “Register”; logged in → `.nav-account` avatar pill (initials avatar + first name + role + chevron; `aria-expanded`, `aria-controls`). The all-pages public navbar is always the rice-glass bar; the hero supplies its own dark band immediately below it.
- **Account dropdown:** `.nav-dropdown` 240px cotton card, radius 16px, 1px chaff border, `--shadow-float`; `.nav-dropdown__head` with avatar, name and email; items `.nav-dropdown__item` Dashboard (layout icon), Profile (user icon); separator; `.nav-dropdown__item--danger` “Log out” (log-out icon). Opens by toggling `.nav-user.is-open`; closes on Escape, outside click, item click or logout; focus stays on the trigger.
- **Mobile navbar (≤767px):** `.kh-nav__toggle` 42px bordered cotton button swaps menu/close icons and toggles `.kh-nav.is-open` + `aria-expanded` + `aria-label`. `.kh-nav__mobile` drops below the bar (rice, chaff bottom rule, `--shadow-float`), links in Fraunces 1.35rem with chevrons and 1px rules (active in mango-ink), then `.kh-nav__mobile-auth`: guest → outline Login + primary Register stacked; logged-in → user row + forest “Go to dashboard” + outline “Profile” + ghost “Log out”. Closes on Escape, outside click, or following a link.
- **Footer** (`.kh-footer` on `forest-deep` with ruled-paper lines): 4-column `.kh-footer__grid` — brand lockup + `.kh-footer__tagline` + X/Facebook/Instagram icon links; Explore links; Crop categories (Fruit, Vegetable, Rice & Grain, Fish, Honey & Dairy, Spice); Talk to us (email, phone, address, hours with icons). Bottom row `.kh-footer__bottom` carries “© 2026 KrishiHaat. All rights reserved. Grown in Bangladesh, booked in Bangladesh.” and a shield icon + “Secure payments validated by SSLCommerz”. Grid: 4 cols → 2 cols ≤900px (brand spans both) → 1 col ≤520px. Social links are 36px circles with translucent rice borders and `aria-label`s. Column titles use mango-bright; hover links show a saffron underline. Contact details are illustrative placeholders — confirm before launch.

### 5.10 Dashboard shell components

- **Browser frame** (showcase only): 44px chrome bar with clay/mango/forest window dots, centred address pill with lock icon (e.g. `krishihaat.com/dashboard`), right role tag. The product itself ships without the frame.
- **App shell `.kh-app`:** named container, `grid-template-columns: 15.25rem minmax(0,1fr)` (244px sidebar + fluid main). Collapsed `.is-collapsed`: `4.55rem` (73px) rail, brand stacks, link labels visually hidden (still read by screen readers), JS adds `title` tooltips, context/badges/note/user-meta hidden. At container ≤960px: 4.375rem (70px) icon rail, collapse control hidden, labels hidden; single-column content. At container ≤620px: one column, `.kh-side` becomes an off-canvas sheet (`translateX(-100%)`; `.is-menu-open` brings it in) with `.dash-scrim` and the topbar hamburger `.kh-topbar__menu`; closes on link click, scrim, Escape and device change. Widths animate with `--duration-base`.
- **Sidebar `.kh-side`:** `forest-deep`, rice text, 0.95rem × 0.8rem padding; `.kh-side__brand` (light lockup + 1.85rem bordered collapse button) with translucent rice bottom rule; `.kh-side__context` (avatar tile + account/workspace name + secondary line + `.dash-role-tag` mango-tinted pill); `.kh-side__nav` links `.side-link` 13px/500 with 17px icons, 9px radius, hover rice/7%, active rice/11% + 600 weight + ~5px mango-bright dot at the right edge; `.side-link__badge` mango count pill; `.kh-side__foot` holds a role-specific `.side-note` (`.side-note__title` + short paragraph + optional `.text-link`, e.g. “Harvest reminder”, “Payout note”, “Review queue”) and `.side-user` mini-card with mango avatar, name and secondary line. On collapse the active dot is hidden and links centre.
- **Topbar `.kh-topbar`:** 58px minimum (`3.65rem`) rice-glass row with bottom rule; mobile hamburger (`.kh-topbar__menu`), `.kh-topbar__heading` (eyebrow 10.5px + Fraunces 1.16rem title, truncated), spacer, `.top-home` link with globe (label text hides at mobile container), `.kh-topbar__bell` icon button with clay notification dot (CSS `::after`), bordered user divider + avatar and name/role. At mobile container, eyebrow and role text hide and padding tightens.
- **Content `.kh-content`:** grid with `gap: 1.05rem`, padding `clamp(1rem, 2.3cqw, 1.7rem)`. `.page-head`: Fraunces title `clamp(1.55rem, 1.2rem+1cqw, 2rem)` + `.page-head__sub` + `.page-head__actions` (dashboard buttons step down to ~2.35rem min-height / 0.78rem type; actions go full-width at mobile container). `.stat-grid`: 4 cols → 2 at ≤960px (stays 2 at ≤620px) → 1 at ≤360px; `.stat-card`: cotton, radius 14px (`0.9rem`), 1px `--border-subtle`, ~14px padding, 11.5px label, Fraunces value `clamp(1.5rem … 1.95rem)` + unit, 11px meta with success/warn emphasis, 28px tinted `.stat-card__icon` (forest default; `--mango/--clay/--info` variants) top-right.
- **Cards `.dash-card`:** cotton, radius 16px, 1px `--border-subtle`; `.dash-card__head` (title Fraunces 1.2rem + `.dash-card__sub` + optional action; add `--bordered` for a rule and 13px bottom padding), `.dash-card__body`, optional `.dash-card__foot` on husk. Dashboards use `.dash-grid` (1.4fr / 0.85fr → 1 column ≤960px) and `.dash-stack` for secondary columns.
- **Overlays:** dialogs, sheets and alert dialogs follow shared tokens — cotton, radius 20px, `--shadow-dialog`, scrim `rgba(14,46,29,.5)`; title Fraunces 1.5rem; body Inter 14px; footer right-aligned Cancel (outline) + Confirm (primary or destructive). Use the native `<dialog>` element or Radix/shadcn equivalents; do not ship bespoke modals without focus trapping.

---

## 6. Public page specifications

Every public route shares the page shell: `.kh-nav.kh-nav--sticky` → `<main id="main">` → `.kh-footer`, with a skip link as the first focusable element and `scroll-padding-top: 5.5rem` so anchor targets clear the navbar. Content sits in `.container` (max 1248px + gutters). The showcase chapters 01–06 implement these templates; routes not drawn as specimens (auth, payment results, assistant, profile, errors) follow the blueprints in §6.7.

### 6.1 Public navigation (`.kh-nav`, every public page)

| Element | Specification |
| --- | --- |
| Bar | 72px (`--navbar-height`), `rgba(250,246,238,.95)` rice glass, 1px `--border-subtle` rule, 16px blur when `.kh-nav--sticky`. Aligned to the 1248px container with at least 20px gutters. |
| Brand | `#i-mark` + stacked `KrishiHaat` / কৃষিহাট lockup, links to `/`. |
| Links | Home `/`, Harvest Batches `/batches`, AI Assistant `/assistant`, About `/about`; 14.4px/500 `--text-secondary`, 8px-radius hover on husk, active route (`aria-current="page"`) forest-deep/600 with a 16×2px mango dash underneath. 1120px and below tightens gaps and type. |
| Guest actions | `.btn--ghost` “Login” → `/login`, `.btn--primary` “Register” → `/register`. |
| Logged-in actions | `.nav-account` pill: initials/photo `.avatar` (32px), first name 13px/600, role label 11px (`User` / `Operator` / `Admin`), chevron rotating on open. Opens the account dropdown. |
| Account dropdown | 240px cotton card (radius 16px, chaff border, `--shadow-float`, 8px offset): identity header (name + email), “Dashboard” → role dashboard (`/dashboard`), “Profile” → `/dashboard/profile`, divider, danger “Log out” (clears session, `toast("Signed out", …)`, redirects `/`). `aria-expanded` + `aria-controls`; closes on Escape, outside click or choosing an item. |
| Mobile (≤767px) | Links and guest/user actions collapse into `.kh-nav__toggle` (42px, bordered cotton, menu/close icon swap, `aria-expanded`). The sheet `.kh-nav__mobile` drops below the bar: Fraunces 1.35rem links with chevrons and 1px rules, then stacked auth — guest: outline “Login” + primary “Register”; user: avatar/name/email row, forest “Go to dashboard”, outline “Profile”, ghost “Log out”. Closes on link click, Escape or outside click. |

Behaviour rules: the same navbar renders on every public page; never swap the active indicator for a colour-only state. On navigation, move focus to `<main>` (client-side route changes). The logged-in role comes from the session (`GET /api/users/me`), not from client storage.

### 6.2 Home page (`/`)

**6.2.1 Hero — dark forest band**

- **Surface:** `--color-forest` with faint horizontal ledger rules (repeating 3.4rem spacing, 5.5% rice) confined to the left side, plus one oversized ruled circle on the right as an architectural field mark. Padding ~`clamp(2.5rem, 6vw, 5rem)` top/bottom.
- **Left column (`.kh-hero__copy`, max 39rem):**
  - Context line with mango-bright dot: “Booking open · Harvest season 2026–27”.
  - H1 `.kh-hero__title`: “Pre-order This Season's Harvest, *Straight From the Farmer*” — Fraunces 520, `--text-display`, italic emphasis in `--mango-bright`.
  - Lead: “Reserve your share in kilograms before the crop is picked. The grower harvests to demand, packs on picking day and sends it straight to your door — no middlemen, no guesswork.”
  - Actions: primary lg “Browse Harvests” → `/batches` (arrow icon) + outline-light lg “Sell Your Harvest” → `/register`.
  - Proof row `.kh-hero__proof`: check-circle icons in mango-bright + “Harvest-dated batches”, “Farm-gate pricing”, “SSLCommerz-secured checkout”.
- **Right column (`.kh-hero__visual`):** 4:5 portrait mango photograph (`hero.webp`, radius 28px), with a saffron sun disc peeking behind its top-left, a saffron `.kh-seal` rotated +8° at top-right, and a cotton `.kh-hero__docket` tilted −1.6° overlapping the lower-left. Docket content: header “Harvest docket / № 014”, Fraunces “Himsagar Mango”, “Barind Mango Growers · Rajshahi”, dotted rows Harvest `10 Jun 2027`, From `৳120 / kg`, Available `420 of 500 kg`.
- **Response:** ≤1023px stacks copy above the visual (visual max 31rem, centered, photo becomes 5:4); ≤560px buttons go full width, sun/seal shrink, docket width ≤92%. Nothing floats or loops; entrance is a single fade/rise under Motion in production (`opacity/y`), disabled under reduced motion.

**6.2.2 Sections below the hero (composition blueprint)**

Order the page so a first-time buyer understands the pre-order model before seeing prices:

| # | Section | Content and components |
| --- | --- | --- |
| 1 | Open harvests (`.kh-harvests`) | Full-bleed band with its content in an inner `.container`. `.sec-head` (eyebrow “Open harvests”, Fraunces `.sec-head__title` “This season's open harvests”, right-aligned note + “View all batches” `.text-link`) over a 3×2 `.batch-grid` of the six newest `open`, in-stock batches (`GET /api/batches?inStock=true&sort=newest&limit=6`). Cards follow §5.7. |
| 2 | How KrishiHaat Works | Four `.steps` on rice: **Choose a Harvest** (browse harvest-dated batches and the grower behind each one) → **Pre-order in kg** (reserve whole kilograms above the minimum; the grower harvests to demand) → **Pay Securely** (SSLCommerz validates the payment before stock is reserved) → **Get It Delivered After Harvest** (packed on picking day and dispatched within three days of harvest). 2×2 ≤900px, 1 column ≤560px. |
| 3 | In Season Now + Why Buy From the Farm | Two-column band on husk: crop highlight cards from `/api/crops` (image, name, category, season, link to filtered `/batches?category=…`) beside 3–4 trust points with icons (pre-order, not speculation; farm-gate pricing; flat delivery shown up front; verified growers). |
| 4 | Harvest Assistant prompt | Split band (forest-deep or husk): sample prompt chips (“Find me 10 kg of mango in Dhaka”, “What is harvested next week?”), short explanation that answers come only from live open batches, primary link “Ask the Harvest Assistant” → `/assistant`. |
| 5 | Grower call-to-action | Dark forest ruled band: “Sell before you harvest.” with `.btn--light` “Register as a grower” → `/register` and outline-light “How it works” → `/about`. |
| 6 | Footer | §6.6. |

Use at most one dark band per two light sections; alternate rice and husk for rhythm; never stack two full-bleed dark sections back to back except footer after CTA (rule the CTA with a ledger line).

### 6.3 Harvest Batches page (`/batches`)

- **Header:** `.sec-head` — eyebrow “Harvests”, title “This season's open harvests”, note; optional breadcrumb on sub-views.
- **Filter toolbar (Challenge 1):** search input (`.input-wrap` with search icon; matches batch title or crop name), Category select, District select (64 districts), Sort select (`Newest`, `Price: low to high`, `Price: high to low`, `Harvest date: soonest`); optional active-filter chips with × and a “Clear all” ghost button. Controls apply immediately and push URL search params (`search, category, district, sort, page`); reloading reproduces the exact state. Reset page to 1 on any filter/search/sort change. Inputs carry visible labels or `aria-label`; result count is announced with `aria-live="polite"`.
- **Category quick chips (showcase):** `.chips` with `.chip` (`aria-pressed`) + `.chip__count`: All harvests 6, Fruit 3, Vegetable 1, Rice & grain 1, Honey 1. In production they mirror the Category select and URL param.
- **Grid:** `.batch-grid` — 3 columns ≥1024px, 2 columns 768–1023px, 1 column ≤767px, 24px gap; equal-height cards built with the §5.7 anatomy. 9 batches per page (3×3).
- **Edge states:** sold-out (`availableKg === 0`) shows the neutral “Sold out” overlay + `.batch-card--soldout` desaturation and a disabled “Sold out” button; harvest-date-passed or closed shows `--passed` treatment with disabled “Booking closed”/reason. Cards with disabled CTAs are not linked anywhere else.
- **Pagination:** page numbers with Previous/Next (`.pagination` pattern), 9 per page, ellipsis beyond 7 pages; server returns `page, limit, total, totalPages`. Changing filter resets to page 1 and updates the URL.
- **Loading state:** `loading.tsx`/Suspense skeleton — filter row placeholder, 6 card skeletons (16:10 husk block, two text bars, price/button row) with restrained pulse; static under reduced motion.
- **Empty state:** `.empty-state` (basket icon, “No harvests match these filters”, one-line suggestion, “Clear filters” button) when the API returns zero results; inline `.list-empty` for client-side category empties.
- **Error state:** inline alert `.alert--danger` with “Try again” button; keep the filter values intact.

### 6.4 Batch Details page (`/batches/[id]`)

- **Layout:** `.detail-page` → `.container` → `.breadcrumb` (Harvests / {Category} / {Batch title}) → `.detail-grid` (`minmax(0,1.52fr) minmax(18rem,0.88fr)`, 48px gap). ≤1023px stacks; the order panel becomes static and capped at 34rem.
- **Left column (`.detail-main`):**
  1. `.detail-hero`: 16:9 photograph (radius 20px, `--shadow-card`) with a cotton `.detail-hero__stamp` caption bottom-left (“Picked before dawn · 10 Jun 2027”); 4:3 and radius 16px ≤640px. Overlaid status badge top-left when the batch is closed/sold out.
  2. `.detail-head`: status badge + category + “Batch № 014” + “80 kg reserved by 7 households” (dot separators), H1 Fraunces `clamp(2.15rem…3.25rem)`, origin line with pin/calendar/truck icons (district · grower; harvest date; dispatch window).
  3. `.detail-facts`: four `.fact` columns separated by chaff rules — Harvest window, Minimum order, Delivery charge, Available (e.g. “420 kg of 500 kg total”). 4→2 columns ≤640px.
  4. `.detail-body`: “About this harvest” story (2 short paragraphs, 38–42rem measure), optional `.field-note` pull quote with grower attribution, and `.detail-grower` card (avatar initials, farm name, “Rajshahi · Mango, lychee and mustard · 7 open batches this season”, “Verified grower” status `info`/`open` style). For sold-out/cancelled batches, replace story CTA with a `.alert` explaining the state.
- **Right column — `.order-panel`:** anatomy in §5.8, always sticky at ≥1024px (`top: 6rem`). It states price, minimum, stock meter, harvest day, dispatch window, flat delivery, payment method, then the single action.
- **State matrix (authoritative copy):**

| Viewer / batch state | Primary action | Supporting copy | Notes |
| --- | --- | --- | --- |
| Logged-out visitor, batch `open`, in stock | `.btn--primary.btn--lg.btn--block` “Pre-order Now” → `/login?redirect=/batches/[id]` | Buyer note hidden; fine print “You'll sign in first and come straight back here.” | After login the buyer returns to the same batch and opens the form. |
| Logged-in `user` (buyer) | “Pre-order Now” opens the inline form / checkout (§6.5) | `.order-panel__buyer`: avatar + “Buying as {name} · phone and address are editable at checkout.” | Form opens as inline section below on mobile, scroll/section anchor or dialog on desktop. |
| Logged-in `operator` or `admin` | Disabled button “Pre-order Now” (opacity .52) + note **“Only buyer accounts can place orders.”** | Buyer line hidden | Never hide the price/stock; only the action is blocked. |
| `availableKg === 0` | Disabled “Sold out” | Fine print “This harvest sold out. Browse other open harvests.” | Neutral “Sold out” badge; photo desaturated. |
| `status === "open"` but harvest date passed | Disabled “Harvest date has passed” | Fine print “The harvest window closed on {date}.” | Rose “Harvest passed” badge on media. |
| `status` is `dispatched` / `delivered` / `cancelled` | Disabled “Booking closed” (state-specific reason) | Fine print names the batch status | Still shows stock/price for reference. |
| Saved state | `.order-panel__save[aria-pressed="true"]` | Toast “Saved to your harvests” | Heart button is independent of ordering; toggles clay-wash fill. |

- **Meta & SEO:** `generateMetadata` uses batch title, district, harvest date and price; 404 uses the shared not-found template.
- **Loading:** skeleton mirrors image 16:9 block, title bars, four fact placeholders, story lines and panel card.

### 6.5 Pre-order form (`/batches/[id]` inline section or dialog)

The showcase renders it as a full-width husk band (`.preorder`) with `.preorder__grid` (`minmax(0,1.35fr) minmax(17.5rem,0.78fr)`) — form card left, dark summary card right (sticky at ≥901px, static below). On mobile the summary follows the form; in production the fields must also work inside a Dialog using the same markup, with the summary repeated above the submit on narrow screens.

- **Form card `.form-card`:** top `.form-product` (40px thumbnail, batch name, “Barind Mango Growers · Rajshahi · Harvest 10 Jun 2027”, “Details” `.text-link` back) then three numbered `.form-step` sections separated by rules:
  1. **Build your basket** — `৳120 / kg · min. 5 kg`; `.qty` stepper + unit `kg`; presets `5 kg`, `10 kg`, `20 kg`, `50 kg`; hint `#qty-msg` with `aria-live="polite"`; contextual note (“5 kg makes about 25–30 glasses of mango lassi. Sharing a crate? Choose 20 kg or more.”). Default `10 kg`.
  2. **Delivery details** — `.form-grid` two columns (1 column ≤540px): Full name (read-only, from session), Email (read-only, from session), Phone (required, `tel`, `autocomplete="tel"`), Delivery district (select with the 64 districts, alphabetical; Dhaka default in demo), Delivery address (textarea `.field--full`, required, `autocomplete="street-address"`). Read-only fields use `.input[readonly]` (husk fill, no border).
  3. **Payment** — one selectable `.choice` card for SSLCommerz (checked by default): title “Pay securely with SSLCommerz” + “Recommended” tag, description “After you continue, SSLCommerz validates the payment first. Only then is your stock reserved and your order confirmed.”, `.paymarks` (bKash, Nagad, Rocket, VISA, Mastercard, Internet banking). Below: pre-order acknowledgement checkbox (“I understand this is a pre-order for an upcoming harvest, delivered after 10 Jun 2027.”) and terms checkbox (“I agree to the pre-order terms.” with link). Both required.
  4. **Submit `.form-submit`:** `.btn--primary.btn--lg` “Continue to secure payment” with arrow + note “No card details ever touch KrishiHaat. The server recomputes kg × price + delivery before opening checkout.” Pending state disables the button with spinner; `POST /api/orders` response `gatewayUrl` redirects to SSLCommerz. API/network errors show an inline `.alert--danger` and/or danger toast, never `alert()`.
- **Summary card `.summary-card` (forest-deep, rice text, ledger rules, radius 20px):** header “Order summary” + “Draft · № 014”; product row; `.summary-card__rows` dotted leaders — Weight subtotal `৳1,200`, Delivery (flat) `৳60`; `.summary-card__total` — “Total payable” + Fraunces 2.15rem mango-bright `৳1,260`; `.summary-card__note` “Harvest 10 Jun 2027. Stock is reserved only after SSLCommerz validates your payment.”; `.summary-card__steps` mini sequence Harvest → Pay → Delivered.

**Quantity validation (client mirrors server `z.number().int()` rules):**

| Input | State | Message (`.qty-meta`) |
| --- | --- | --- |
| Whole kg within `[minOrderKg, availableKg]` | valid | Default hint “Whole kilograms, 5 to 420 kg.”; subtotal = `qty × pricePerKg`, total = subtotal + flat delivery |
| Empty / non-numeric | invalid | “Enter a quantity in whole kilograms.” |
| Fraction (e.g. 5.5) | invalid | “Whole kilograms only — no fractions.” |
| Below minimum | invalid | “Minimum order is 5 kg for this harvest.” |
| Above available | invalid | “Only 420 kg are still available in this batch.” |

On invalid input: add `.is-invalid` to `.qty`, `aria-invalid="true"` on the input, switch the hint to `.is-error` (danger text), disable submit, **keep the last valid summary totals visible**, disable − at minimum and + at maximum, clear preset active states. The −/+ steppers clamp to `[min, max]`; preset buttons set the quantity directly; both are `type="button"`. Example totals: 5 kg → `৳660`; 20 kg → `৳2,460`; 21 kg → `৳2,580`; 50 kg → `৳6,060`. Server always recalculates and rejects tampered totals.

### 6.6 Footer (`.kh-footer`, every public page)

Covered structurally in §5.9. Additional rules:

- Deep forest with the same ruled-paper motif as the hero, but quieter; top padding `clamp(2.75rem, 5.5vw, 4.25rem)`.
- Four columns: brand (lockup, Fraunces tagline “Farm-fresh harvests, reserved before they leave the field.”, social circles) · Explore (Home, Harvest Batches, AI Harvest Assistant, About KrishiHaat) · Crop categories (Fruit, Vegetable, Rice & Grain, Fish, Honey & Dairy, Spice — link to `/batches?category=…`) · Talk to us (mail, phone, pin, clock icons; illustrative placeholder contact data).
- Column titles `.footer-col__title`: 11px uppercase tracked in mango-bright. Links are rice/76% with a saffron underline on hover/focus, so colour is never the only hover cue.
- Explore links read Home, Harvest Batches, AI Harvest Assistant, About KrishiHaat. Contact rows are `hello@krishihaat.com.bd`, `+880 1712-345678`, “House 12, Road 5, Dhanmondi, Dhaka 1205, Bangladesh” and “Saturday–Thursday · 9am–6pm” — illustrative placeholders to confirm before launch.
- Bottom `.kh-footer__bottom` is a two-item row: “© 2026 KrishiHaat. All rights reserved. Grown in Bangladesh, booked in Bangladesh.” and a shield icon + “Secure payments validated by SSLCommerz”. It wraps to two lines on mobile.

### 6.7 Blueprints for remaining documented routes

These routes are required by `PROJECT_SPEC.md`, not drawn as separate showcase chapters; build them with the same primitives.

| Route | Layout blueprint | Key states / copy |
| --- | --- | --- |
| `/login`, `/register` | Centred narrow card (`44rem` max, cotton on rice with one ruled-forest side panel carrying the brand lockup and a rotating harvest docket on desktop ≥900px; single column on mobile). Login: email, password, primary “Login”, “Continue with Google” (`.btn--secondary` with Google glyph), link to register. Register: full name, email, password, phone, district select, account type choice (User (Buyer) / Operator (Farmer group)), conditional required “Farm / Group Name” when Operator, primary “Create account”. | Field errors inline `.field__error`; password rules stated as hint; pending buttons; success/danger toasts; redirect param honoured only for safe internal paths. |
| `/payment/success`, `/payment/fail`, `/payment/cancel` | Narrow centred ledger card on rice: icon/seal header (success: mango check seal; fail/cancel: clay alert), Fraunces title, order summary rows (batch title + thumbnail, kg, total, transaction ID `.txn-id`, order + payment badges), actions “My Orders” + “Browse Harvests” (or “Back to batch” on fail/cancel). | Success confirmed: “Your harvest is reserved.”; refund pending: `.alert--warn` “This batch sold out before payment completed. Your order is cancelled and the payment is marked Refund pending.”; fail: “Payment failed — you were not charged.”; cancel: “Payment cancelled — you were not charged.” Re-fetch the order; trust `orderId` only. |
| `/assistant` (Harvest Assistant) | Two-column workspace inside the public shell: forest intro panel (title, 3 sample prompts, buyer-only notice) + cotton chat card; message bubbles (buyer on forest-wash, assistant on cotton with 1px rule), recommended-batch mini cards (image, title, farm, district, price, available kg, harvest date, link), composer with textarea + primary send; typing indicator row. | Buyer signed in: live chat via `POST /api/ai/chat`. Other roles / guests: friendly notice “The Harvest Assistant is available for buyer accounts. Sign in as a buyer to ask about open harvests.” 503/quota: inline `.alert--warn` with retry; error bubble keeps the conversation. Never render invented batches. |
| `/about` | Editorial page: forest hero band with title “How KrishiHaat works”, 4 `.steps`, split story + produce photo, grower/verification explainer, FAQ accordion (native `<details>` styled with rules), closing CTA. | Static; no AI calls. |
| `/dashboard/profile` | Dashboard shell (§7.1) + `.form-card`: photo preview + photo URL, name, phone, district, address, farm name (operators only), read-only email + role; Save primary, Cancel outline. | Validate `https://` photo URLs; toast on save; session refreshes so navbar/topbar update immediately. |
| Forbidden (403) | Centred card inside the dashboard or public shell: lock icon tile, Fraunces “You don't have access to this page.”, role-appropriate action “Go to my dashboard”. | Used when a signed-in user opens another role's dashboard route; never leak whether records exist. |
| Not found (404) | Centred editorial composition on rice with a small farm/ledger illustration (line art, no clip-art tractor), “This field hasn't been planted yet.”, “Back to Home” primary + “Browse harvests” outline. | Serves unknown routes and missing/invalid batch IDs. |
| Loading (`loading.tsx`) | Skeletons using husk blocks at 12–18% pulse opacity: hero text lines + 4:5 block; card grids; detail layout; dashboard cards/tables. | No spinners on full pages; inline button spinners only for mutations. |

## 7. Role dashboards

The dashboards are working ledgers, not marketing pages. All three share the shell described in §5.10; this section specifies what goes inside it for each role and how the showcase demonstrates the responsive behaviour.

### 7.1 Shared dashboard contract

- **Routes and role:** `/dashboard` for `user` (labelled **Buyer** in the sidebar context and browser tag), `/operator/dashboard` for `operator`, `/admin/dashboard` for `admin`. A signed-in user who opens another role's route gets the 403 blueprint (§6.7); guests are redirected to `/login?redirect=…`. The sidebar, heading and actions are derived from the session role, never from client-side toggles.
- **Document structure:** skip link → `.kh-app` grid → `.kh-side` (`<aside>` with a labelled nav and contextual links) → `.kh-main` → `.kh-topbar` → `<main>` `.kh-content` (`<h1>` is the `.page-head__title`; the topbar title is a supporting overline, not a second h1 in production). In the showcase the decorative browser frame sits outside `.kh-app`; the frame is not part of the shipped shell.
- **Same shell, different density:** dashboards use the same palette and Fraunces/Inter pairing as public pages, but at product density — body 13–14px, `.dash-card` radius 16px, card padding 14–18px, stat values Fraunces ~1.9–2.15rem. Public marketing display sizes never appear inside `.kh-content`.
- **Container-based responsiveness:** `.dash-viewport` declares `container-type: inline-size; container-name: dash`; every shell adjustment keys off `@container dash (max-width: …)` at **960px**, **620px** and **360px** (§5.10, §8). Viewport media queries are only used by the showroom around the frame.
- **Showcase preview controls:** above each chapter, `.dash-toolbar` holds a `.device-toggle` (`role="group"`, buttons with `aria-pressed`) that sets `data-device` on the paired `.dash-viewport` to `desktop` (fluid), `tablet` (`max-width: 51.25rem` = 820px, rounded, shadow) or `mobile` (`max-width: 24.375rem` = 390px, rounded, shadow). The operator chapter adds a second group, **Verification state** (`Verified` / `Pending`), which sets `data-verified` on the operator `.kh-app`. Changing device or collapsing the sidebar closes any open off-canvas sheet.
- **Sample data is calculated, not captured:** every figure in the showcase is traceable to the six sample batches and seven sample households — orders 8, active 2, reserved 42kg, paid ৳6,850 for the buyer; 6 batches, 3 open, 380kg sold, ৳48,200 revenue for the operator; 7 users, 3 operators (1 pending), 12 batches (3 open), ৳48,250 valid revenue for the admin. In production the API returns these aggregates; never fake a zero with a dash or let a cancelled order count toward revenue. Revenue includes `VALID` payments only.

| Role | Sidebar navigation (active route first) | Context block | Side note |
| --- | --- | --- | --- |
| Buyer | Overview · My orders (8) · Saved harvests · Profile | RU avatar (mango), “Rahim Uddin”, “Buyer” | **Harvest reminder** — next pick Honey, 18 Jan 2027, 22 days away |
| Operator | Overview · My batches (6) · Create batch (`.needs-verify`) · Orders · Payouts | BM avatar (mango), “Barind Mango Growers”, “Operator” | **Payout note** — valid payments settle weekly to bKash or bank |
| Admin | Overview · Users (7) · Operators (1) · Batches (12) · Payments · Reports | AD avatar (clay), “KrishiHaat Admin”, “Admin” | **Review queue** — 1 operator application waiting |

In production, routes are real links (`/dashboard/orders`, `/operator/batches/new`, `/admin/users`, …) and counts come from the API; the showcase uses in-page anchors and `data-demo-toast` hooks instead. Sidebar `.side-link` entries that are unavailable in the showcase render as `<button type="button">` with identical styling.

### 7.2 Buyer dashboard — `/dashboard` (showcase chapter 07)

**Purpose:** answer three questions in order — what is coming, when will it be picked, and what have I paid?

1. **Page head:** `.page-head__title` “Assalamu alaikum, Rahim”; sub “Your harvest ledger at a glance · স্বাগতম to the 2026–27 season.”; actions — primary **Browse harvests** (basket icon) and outline **View all orders** (demo toast).
2. **Stat row (4):** **Total orders** `8` (“2 active · 6 completed”); **Active pre-orders** `2` (“Next pick 18 Jan 2027”, `info` icon); **Reserved this season** `42 kg` (“Across 8 harvest batches”, mango icon); **Total paid** `৳6,850` (“100% validated via SSLCommerz”, clay icon). Numbers in Fraunces tabular figures; currency symbol raised via `.currency`.
3. **Left stack (`.dash-grid` primary column):**
   - **Active pre-orders** card with `.order-list`: each `.order-item` = 48px produce thumbnail, title, meta line (“10 kg · Harvest 10 Jun 2027 · ৳120/kg”), order + payment `.status` badges (`Confirmed` info, `Paid` success), right-aligned amount (`৳1,260`) and sub (`#KH-2041 · 10 kg`). Header text-link “View all”. Footer strip: “2 of 8 orders in progress” / “Next dispatch after 18 Jan 2027”. Example rows: Himsagar Mango 10kg ৳1,260 and Sundarbans Mustard Honey 2kg ৳920.
   - **Order ledger** card (table) with `.tag` “Last 12 months”: columns Harvest (`.table-prod` 34px thumb + name + harvest date), Order (`#KH-…` `.txn-id`), Qty (`.num`), Total (`.amount`) and **Order / payment** — a single right-aligned `.table-status` cell stacking the order badge above the payment badge so the half-width ledger fits all five columns at desktop without scrolling. Rows show Delivered/Paid (rice 5kg ৳535; potato 10kg ৳430) and Cancelled/Refund pending (pineapple 4kg ৳430) so the badge pairing is taught; narrower containers let `.table-wrap` scroll horizontally. Footer: “6 delivered · 1 cancelled with refund in progress” / “Total ৳6,850”.
4. **Right stack (`.dash-stack`):**
   - **Coming up next** dark `.next-card` (forest-deep, ledger rules, radius 20px): header + “2 HARVESTS” count in mango-bright; `.next-item` rows pair a 42px `.next-date` tile (day in Fraunces mango-bright, month uppercase) with title and meta (“2 kg reserved · ৳920 paid · Khulna”; “10 kg reserved · ৳1,260 paid · Rajshahi”). Footer: “We email you two days before dispatch.” + light text-link “Harvest details”. One of the few dark panels permitted inside content; it marks time-sensitive information.
   - **Quick links** card: 2-column `.quick-link` tiles (icon in mango-ink + label) for Browse harvests, Saved harvests, Edit profile, Help & contact. Hover swaps to forest border + forest-wash.
5. **Empty/loading states (spec):** a new buyer sees the same stats with zeros and `.empty-state` inside Active pre-orders (“No harvests reserved yet.” + Browse harvests), the ledger replaced by a compact empty panel, and `.next-card` with a single message “Your first harvest will appear here once you pre-order.” Skeleton blocks follow card silhouettes.

### 7.3 Operator dashboard — `/operator/dashboard` (showcase chapter 08)

**Purpose:** help a grower sell before harvest, watch stock drain honestly, and see which orders need dispatch.

1. **Verification banner (conditional):** when `data-verified="false"` on `.kh-app`, `.verify-banner` (`.alert.alert--warn`, `role="status"`) appears directly under `.page-head`, spanning the content width. Copy is exact: title **“Verification pending”**, body “Your account is waiting for admin verification. You can create batches after you are verified.”, followed by the `.text-link` “See what admins review”. The same state adds `.needs-verify` to **Create batch** (page head and quick links) and to the sidebar link: they stay in the layout at 45% opacity with `pointer-events: none`, `tabindex="-1"` and `aria-disabled="true"` so they cannot be focused or triggered while pending (use the native `disabled` attribute with an equivalent style in production). Never hide the action — showing what unlocks keeps the rule legible.
2. **Page head:** title “Operator overview”; sub “Barind Mango Growers · Rajshahi · Season 2026–27”; actions — primary **Create batch** (`+`, `.needs-verify`) and outline **View orders** (demo toast).
3. **Stat row (4):** **Total batches** `6` (“3 open · 3 closed”); **Open batches** `3` (“Next harvest 20 May 2027”, info); **Sold this season** `380 kg` (“of 1,860 kg listed”, mango icon); **Revenue** `৳48,200` (“Valid SSLCommerz payments”, clay icon).
4. **Left stack:**
   - **Your open batches** card + text-link “Manage all”: three `.batch-row` entries (44px thumb, name, status `.status--open` “Open”, meta “Harvest date · ৳price/kg · min. X kg”, stock `progress` + numbers) for Himsagar Mango 420/500, Bombai Lychee 180/300, Chinigura Aromatic Rice 620/800. Detailed stock is always visible; `.low` styling applies at ≤20% remaining. Footer: “3 open batches · 1,220 kg still available” / “Close a batch any time”.
   - **Incoming pre-orders** card (table): columns Buyer, Batch, Qty (`.num`), Total (`.amount`), Order status, Payment; shows buyer initials avatar + name, batch title, and paired status badges for every order (including cancelled / refund pending rows).
5. **Right stack:**
   - **Featured batch** dark `.feature-card` (forest-deep, ruled, radius 20px): kicker “Featured batch” in mango-bright; Fraunces batch name “Himsagar Mango”; meta “Harvest 10 Jun 2027 · Batch № 014”; top-right `.status.status--open.status--plain` “Open”; `.feature-card__metrics` — **7 orders**, **80 kg reserved** of 420 kg left, **৳9,660** value; stock bar on dark; visual image anchored bottom-right with a soft fade, hidden on narrow containers. It answers “which batch needs attention first?” before the tables.
   - **Quick links** card: Create batch, Orders, Payouts, Manage profile (same `.quick-link` tiles; Create batch carries `.needs-verify`).
6. **Payout/unverified data:** Payouts is a secondary link in the showcase; production shows weekly settlement batches tied to VALID payments only. Refund-pending orders appear in Orders with the refund badge; refunds never count in revenue.

### 7.4 Admin dashboard — `/admin/dashboard` (showcase chapter 09)

**Purpose:** give operations a single review surface for users, verifications, supply and money.

1. **Page head:** title “Platform overview”; sub “Every listing, operator and payment across KrishiHaat · Season 2026–27”; actions — primary **Review operators** (shield icon + count) and outline **Export report** (demo toast; CSV export in production).
2. **Stat row (4):** **Users** `7` (“6 buyers · 1 new this week”); **Operators** `3` (“1 pending verification” in `.warn-text`); **Batches** `12` (“3 open for booking”, mango icon); **Revenue** `৳48,250` (“Valid payments only”, clay icon).
3. **Left stack:**
   - **Revenue by category** chart card, sub “Lifetime, valid SSLCommerz payments only”. Horizontal `.bar-list`: each `.bar-row` has `.bar-row__label`, `.bar-row__track` + `.bar-row__fill` (`--w-…` / inline width) and `.bar-row__val` with amount + share (e.g. Fruit ৳24,000 · 49.7%; Vegetable ৳8,000 · 16.6%; Rice & Grain ৳6,200 · 12.8%; Fish ৳5,400 · 11.2%; Honey & Dairy ৳2,650 · 5.5%; Spice ৳2,000 · 4.1%). Fill variants `--mango`, `--mid`, `--wheat`, `--clay`, `--info` — mango leads only the top category; palette is categorical, not decorative. Footer: “Fruit drives half of platform revenue” / “Updated 10:42am”.
   - **Recent payments** table (`.table-wrap`; scrollable region semantics): columns Transaction (`.txn-id` such as `SSL-9F2K1A`), Buyer, Batch, Amount (`.amount`), Payment (`.status--plain` — `VALID` success, `FAILED` danger, `CANCELLED` rose). Five rows demonstrate every gateway outcome. Footer: “Failed and cancelled attempts reserve no stock” / “Reconciled daily”. In production this table is filtered by payment status and paginated server-side.
4. **Right stack:**
   - **Verification queue** card with `.status.status--warn` “1 pending”: `.verify-profile` (large mango avatar “SH”, **Sylhet Hills Growers**, “Moulvibazar, Sylhet · Applied 26 Dec 2026”); `.verify-checks` list — check icons for phone/email confirmed, trade licence and NID match; clock icon (`.icon--pending`) for “Payout bKash number awaiting check”; `.verify-actions` — forest **Approve operator** + outline **Reject** (destructive confirmation dialog in production, with reason required on reject); `.verify-foot` “Approving unlocks batch creation and the operator dashboard. Rejection requires a short reason.” Empty state when clear: “No applications waiting. New operator applications appear here within minutes.”
   - **Operations ledger** card: dotted `.leader-row` list — Pending operator reviews 1, Open harvest batches 3, Orders awaiting dispatch 4, Refund requests pending 1, Flagged payments 0.
5. **Permissions:** admin views are read-only except approval/rejection and refund handling; every destructive/financial action (refund, reject, close batch) requires the confirmation dialog pattern in §5.10 and produces an audit entry in production.

### 7.5 Dashboard interaction and state checklist

| Area | Behaviour |
| --- | --- |
| Sidebar collapse | Desktop button toggles `.is-collapsed` (244px → 73px): labels become visually hidden but remain read by assistive tech, `aria-expanded` and the accessible label update (“Collapse sidebar” / “Expand sidebar”), JS mirrors `.side-link__label` into `title` tooltips. Hidden at ≤960px container where the rail is automatic. |
| Off-canvas sheet | At ≤620px container, the topbar hamburger (`.kh-topbar__menu`, `aria-expanded`, `aria-controls`) opens `.is-menu-open`; `.dash-scrim` closes; Escape closes and returns focus to the hamburger; choosing a link, resizing the device preview or toggling verification closes the sheet. Scrim is removed from tab order when closed. |
| Device preview | Buttons in `.device-toggle` update `aria-pressed`, close any open off-canvas sheet, animate the frame width (`--duration-slow`) and re-run the overflow check for `.table-wrap` regions. Scrolling is left to the reader. |
| Verification toggle (showcase) | Operator toolbar group “Verification state” (`Verified` / `Pending`) updates `data-verified` and `aria-pressed`; the banner appears and `.needs-verify` controls gain `tabindex="-1"` + `aria-disabled="true"` (active focus inside a gated control is released) without layout shift. In production the state comes from `operatorProfile.isVerified` and refreshes after login or admin approval. |
| Demo toasts | Non-navigating buttons and links marked `data-demo-toast` show the specified toast copy and never submit or alter data. Toasts are announced politely via `aria-live`; see §5.5. |
| Tables on small containers | `.table-wrap` keeps column integrity and scrolls horizontally inside the card, adding `role="region"`, `tabindex="0"` and a descriptive label only while overflowing. No sticky first column is required. |
| Empty and error states | Each card has a compact `.list-empty` / `.mini-empty` state (“No open batches yet.”, “No payments yet.”). Failed loads replace the card body with `.alert.alert--danger` + Retry, keeping the page head and stats skeleton in place. |
| Loading | Skeleton placeholders mirror the stat row, two cards and right stack; no full-page spinner. Respect reduced motion. |
| Data freshness | Timestamps shown as “Updated 10:42am” reflect the query time; pulls use server components with revalidation on mutations (order status, payment validation, verification decision). |

---

## 8. Responsive behaviour

The public site is designed desktop-first in CSS (`max-width` queries) but verified upward from 360px; the dashboard shell is intrinsically responsive through container queries. No layout relies on JavaScript for sizing. The verified test matrix is 1440, 1280, 1024, 900, 768, 600, 480, 390 and 360px with zero horizontal overflow.

### 8.1 Breakpoints

| Range | Public pages (viewport) | Dashboard shell (`@container dash`) | Showcase-only |
| --- | --- | --- | --- |
| `< 360px` | Supported down to 360px; below that content reflows 1-col and hero type sits at its clamp floor | Stat cards go 1-up at ≤360px; topbar compacts | Guide bar scrolls horizontally with edge fade |
| `360–519px` | 20px gutters, 1-col cards, buttons often `.btn--block`, footer 1-col at ≤520px | Off-canvas sidebar ≤620px; 2-up stats above 360px; quick links 2-up | Specimen grids 1-up, chapter heads stack |
| `520–639px` | Footer returns to 2 columns from 521px; forms inside cards stack at ≤540px; navbar still hamburger | Off-canvas sheet | — |
| `640–767px` | Detail hero becomes 4:3 and facts 2-up at ≤640px; navbar hamburger and 1-col batch grid at ≤767px | Off-canvas sheet | — |
| `768–900px` | Batch grid 2-col; hero and batch detail stack ≤1023px; checkout stacks ≤900px; footer 2-col through 900px | Icon rail appears above 620px; content becomes one column ≤960px | — |
| `901–1023px` | Checkout returns to 2 columns; footer back to 4 columns; hero and detail remain stacked 2-col grid | 70px icon rail; cards single column | — |
| `1024–1120px` | 3-col batch grid, sticky order panel, 2-col detail and checkout; navbar gaps tighten ≤1120px | Collapsible 244px/73px sidebar; 4-up stats; 2-col content | Preview frames 820px / 390px live inside this viewport |
| `≥ 1121px` | Full 1248px container, 32px gutter, 24px batch gap; at ≥1280px display type reaches 78px | Same; collapse state may persist per user | Three-column specimen grids |

**CSS breakpoint inventory**

- `components.css`: `max-width` 1120px, 1023px, 900px, 767px, 640px, 560px, 540px, 520px.
- `base.css`: fluid type and spacing via `clamp()` only.
- `dashboard.css`: `@container dash` at 960px, 620px and 360px; no viewport queries for the shell.
- `showcase.css`: showroom-only queries (e.g. 1180, 1080, 980, 720px) that never affect shipped components. When porting to the client repo, do not copy `showcase.css`.

### 8.2 Rules of thumb

1. **One breakpoint, one reason.** 1023px = public two-column layouts end; 900px = checkout and footer grid; 767px = navbar hamburger and single-column cards; 640px = detail media/facts; 540px = in-card forms; 520px = footer single column. Do not add intermediate queries ad hoc.
2. **Gutters and vertical rhythm** come from `.container` (`padding-inline` clamp, 20px at mobile) and section padding clamps; cards never touch the viewport edge below 560px.
3. **Images keep aspect ratio** (16:10 batch cards, 16:9 detail hero ≥641px, 4:3 below; 4:5 hero turning 5:4 when stacked). Always include intrinsic `width`/`height`.
4. **Tables vs cards:** public order history uses stacked cards (`.order-list`/`.order-item`); dashboard tables scroll inside `.table-wrap`, abandoning column collapse. Never squash numeric columns or hide status badges.
5. **Touch targets** stay ≥44px for primary actions on mobile; compact dashboard controls (`.btn--sm`, icon buttons) remain ≥36px and gain padding at ≤620px container. The showcase is tested for both mouse and touch.
6. **No horizontal overflow:** long strings (emails, addresses, batch titles) use `overflow-wrap` or ellipsis inside fixed-track flex/grid children with `min-width: 0`. Decorative overflow (hero sun, ruled circles, docket tilt) is clipped by the section.
7. **Dashboard preview** widths match common devices: 820px tablet, 390px phone; inside these frames the container queries do the work, proving the shell can live in a split pane or embedded review tool as well as a full browser.

---

## 9. Accessibility

Target: **WCAG 2.2 Level AA**. The showcase is tested with axe-core at 1440px and 390px (0 violations; colour-contrast checks on gradient/overlay surfaces remain manual) plus keyboard walkthroughs. Accessibility is a build requirement for the client app, not an afterthought.

### 9.1 Colour and contrast

- The documented brand palette is used only in combinations that pass AA. Key pairings:

| Foreground / background | Ratio | Use |
| --- | --- | --- |
| `#1C2A22` ink on `#FAF6EE` rice / `#FFFDF8` cotton | 13.88:1 / 14.72:1 | Body text, headings on paper |
| `#4F6157` ink-soft on rice / cotton | 6.13:1 / 6.50:1 | Secondary text, meta |
| `#5D6E64` ink-faint on rice / cotton | 5.02:1 / 5.32:1 | Tertiary micro-labels (never lighter) |
| `#0E2E1D` forest-deep on `#FAF6EE` | 13.65:1 | Links, titles on light |
| `#1F4D2E` forest on rice / forest-wash / forest-soft | 9.02:1 / 8.60:1 / 7.86:1 | Active nav, tags, green fills |
| `#1C2A22` ink on `#E39A2B` mango | 6.36:1 | Primary button — never white text on mango |
| `#FAF6EE` rice on `#1F4D2E` forest / `#0E2E1D` forest-deep | 9.02:1 / 13.65:1 | Hero copy, footer, dark cards |
| `#F4B25C` mango-bright on forest / forest-deep | 5.27:1 / 7.97:1 | Italic display accents, eyebrow labels on dark |
| `#FAF6EE` rice on `#B84C26` clay-deep (`.btn--destructive`) | 4.75:1 | Clay fill under small light text |
| `#A84E0A` mango-ink on rice / mango-wash | 5.18:1 / 4.73:1 | Accent links/icons on light |
| `#8C3A1F` clay-ink on rice / clay-wash | 7.11:1 / 6.13:1 | Clay accent text, rose/clay states |
| Status pairs (fg on tint) | 6.02–7.31:1 | See §5.2; e.g. `.status--open` `#1D5B3D` on `#DFF0E4` = 6.77:1 |

- **Never** place white/rice text on saffron or clay fills at body sizes; the light text pair is clay-deep. Never use `--color-mango-bright` for text on light surfaces, nor ink-faint for essential copy.
- Status is never colour-only: every badge carries a dot **and** a written label. Links inside prose carry underlines; standalone links rely on context and arrow icons. Focus rings use the dual outline (`2px` surface + `2px` forest/mango ring) and are never removed.
- Charts and stock meters pair colour with numbers and text (`420 kg of 500 kg left` + `84%`); progress elements expose `role="img"` with an accessible label or use native `<progress>`.

### 9.2 Structure and semantics

- Landmarks: one `<header>` banner, `<nav aria-label="Primary">`, `<main id="main">`, `<footer>`; dashboards add `<aside aria-label="… navigation">` and `<main>`. Chapter specimens use sections/headings with unique titles; decorative SVGs and duplicate heading-like labels inside specimens are `aria-hidden` where needed.
- Heading hierarchy: `h1` once per page (hero title or dashboard page-head title); public sections step `h2 → h3`; dashboard card titles are `h2` inside the dashboard’s own outline in production. The showcase keeps each chapter as `h2` and headings within specimens demoted appropriately (`h3`/`h4`) so the bibliography reads cleanly.
- The skip link is the first focusable item (`.skip-link`, visible on focus) and targets `#main`. Route changes move focus to `<main>` or the page `h1`.
- Language: `<html lang="en-BD">` in production; Bangla snippets carry `lang="bn"`; numbers/currency use `Intl.NumberFormat('en-BD')` or `bn-BD` variant consistently (the showcase uses Western digits with `৳` prefix, matching API formatting).
- Lists are real lists, tables have `<th scope="col">` + captions or labelled wrapping cards, steps are `<ol>`, breadcrumbs are `<nav aria-label="Breadcrumb">` with separators `aria-hidden`.

### 9.3 Keyboard and focus

- Every control is reachable in DOM order; no positive `tabindex`. Dropdown, mobile nav, off-canvas sheet and any dialog trap focus only while open (native `<dialog>` or Radix equivalents) and restore focus to the trigger on close.
- Account dropdown: trigger `aria-expanded` + `aria-controls`; Escape closes and keeps focus on the trigger; outside click closes; choosing logout fires toast + redirect. Mobile sheet closes on Escape; focus returns to the hamburger.
- Sidebar links, quick links and filter chips are buttons/links with clear accessible names; collapsed sidebar keeps labels in the accessibility tree. Device/verification toggles are button groups with `aria-pressed`.
- CARDS: only the title link and action button are focusable; never nest interactive elements. Card hover lifts never hide focus styles.

### 9.4 Forms and live feedback

- Every field has a persistent visible `<label>` (never placeholder-only), optional hint via `aria-describedby`, and errors rendered inline with `.field__error` plus `aria-invalid="true"` and `aria-describedby` pointing to the message. The pre-order quantity stepper uses `aria-live="polite"` for helper/error text and never moves focus on each keystroke.
- Validation occurs on input/blur without jumping layout; the submit is disabled while invalid and its label explains why where applicable. Server errors appear in an `.alert--danger` at the top of the form and as a danger toast, with focus moved to the alert summary.
- Toasts use a polite live region for confirmations and assertive only for blocking errors; they do not steal focus, remain readable for ≥5s, and are dismissible. Nothing depends on hover alone.
- Loading buttons keep their width, show a spinner (`aria-hidden`) and set `aria-busy="true"` / disable to prevent double submission. Terms and pre-order acknowledgement checkboxes are real inputs with tappable labels (44px row).

### 9.5 Motion and media

- `prefers-reduced-motion: reduce` removes reveal transitions, hover lifts, smooth scrolling, toast slide and viewport width animation; content appears immediately and states still change.
- No flashing, autoplay video, parallax or scroll-jacking. Motion is limited to one entrance fade/rise, 4px card lift and short colour/shadow transitions (§10).
- Images: meaningful content images have concise descriptive `alt` (crop, state, context) and empty `alt=""` for decorative/redundant thumbnails (e.g. beside the product name). No text baked into images except the illustrative cover stamp, which is decorative and hidden from AT.

### 9.6 Test protocol

1. Keyboard-only pass: tab through navbar (guest and logged-in), hero, cards, detail panel, form (including stepper/presets/validation), footer, all three dashboards (collapse, off-canvas, toggles, table scroll regions, dropdown).
2. Screen-reader sanity: landmarks, headings, live regions, status labels, form errors and collapsed sidebar labels.
3. Zoom 200% and 320px CSS reflow (WCAG 1.4.10) at least on Home, Batch Details, Pre-order, Buyer dashboard.
4. Contrast spot checks for any new pairing; never introduce colours outside §3 tokens.
5. Run axe-core (A/AA + best practices) at desktop and mobile widths; resolve or document every node; automated checks do not replace manual keyboard tests.

---

## 10. Motion and interaction

Motion exists to explain where things came from and where they went — never to decorate an idle page. Everything is implemented in CSS transitions or the JSON-driven IntersectionObserver in `scripts/app.js`, with `prefers-reduced-motion` honoured globally.

### 10.1 Tokens and timing

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 140ms | Hover/press colour, border, icon nudge |
| `--duration-base` | 220ms | Dropdowns, toasts, sidebar width, card lift |
| `--duration-slow` | 420ms | Device preview resize, meter width changes |
| `--duration-reveal` | 720ms | Scroll-reveal entrance |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Default enter/settle |

### 10.2 Inventory

- **Scroll reveal:** elements marked `.reveal` start `opacity: 0; translateY(16px)` and settle over `--duration-reveal` (720ms) once they intersect (`rootMargin: 0 0 -36px 0`, threshold 0.01; average near the fold feels immediate). Elements already in view reveal on load; if IntersectionObserver is unavailable or reduced motion is requested everything is visible. There is no stagger loop. In the React client use `motion/react` (`whileInView` with `viewport={{ once: true }}`) with the same distance and duration.
- **Hero and section entrance:** one fade/rise on load for hero copy and visual; docket and seal are static (their slight tilt is composition, not animation).
- **Card hover:** `.batch-card` lifts `translateY(-4px)` with `--shadow-card` over 180ms; title link underline appears; arrow nudges 3px. Disabled/edge cards do not lift.
- **Buttons/links:** background/border 140ms; `.icon--arrow` `translateX(3px)`; ghost/outline hovers swap surface and text together. No scale bounces.
- **Filters:** cards hide/show instantly (the `hidden` attribute + optional 160ms fade-in); the count line updates `aria-live="polite"`; chip states change via `aria-pressed`.
- **Nav dropdown:** opens by toggling `.is-open`: opacity 0→1 + `translateY(-4px→0)` 160ms; chevron rotates 180°; closes immediately on Escape/outside click.
- **Mobile nav sheet:** drops in with fade/short slide (no full-screen takeover); body scroll is not locked for the public inline sheet; dashboard off-canvas sheet locks nothing but uses scrim and focuses the first link.
- **Toasts:** `kh-rise` (opacity + 18px rise) over `--duration-base` 220ms, bottom-right above the viewport edge; auto-dismiss after 5.2s, timer pauses on hover and resumes with a short 2.2s grace period; max three stacked (oldest removed first); close button and Escape dismiss immediately. In production, add the same hover pause for keyboard focus inside the toast and a 180ms exit fade.
- **Calculator:** totals swap synchronously via `Intl.NumberFormat`; invalid state shows the danger border/halo and `.is-error` helper text immediately; preset active states and −/+ state update without animation. Transitions on the quantity controls use the global 140ms base timing.
- **Progress/meters:** the bar width carries `transition: width var(--duration-slow)` so live quantity/stock updates ease; there is no load-time grow-in, and the textual kg + percentage is always present. Transitions are removed under reduced motion.
- **Dashboard shell:** sidebar width animates with `--duration-base` (220ms); device preview max-width animates with `--duration-slow` (420ms); off-canvas slide 220ms; verification banner appears without slide (state change).
- **Loading:** button spinners rotate 0.8s linear; skeleton pulse 1.6s ease-in-out (opacity 0.5→0.85), no shimmer sweep.
- **Scroll behaviour:** `scroll-behavior: smooth` for anchor links on the showcase, disabled under reduced motion; `scroll-padding-top: 5.5rem` keeps targets clear of the sticky navbar. Scrollspy underlines the active guide link.

### 10.3 Reduced motion

`@media (prefers-reduced-motion: reduce)` sets animation/transition durations near-zero, removes reveal offsets, card lifts, smooth scrolling and meter growth; the IntersectionObserver reveals targets immediately. Toasts still appear/disappear logically (status remains readable in the live region). Test by emulating reduced motion in DevTools for both desktop and mobile viewports.

### 10.4 Focus and pointer states

`:focus-visible` uses the double outline; `:focus:not(:focus-visible)` shows nothing extra. Active/pressed states shift buttons down 1px or darken fill; hover styles are duplicated under focus-visible so keyboard users see equivalent affordances. Cursor is `pointer` only on real controls; disabled controls show `not-allowed` and keep their reason text.

## 11. Content, copy and data formatting

KrishiHaat sounds like a careful grower who keeps a clean ledger: specific, calm and transparent. Copy explains how pre-ordering works rather than selling with adjectives. Every number is stated exactly, every date is tied to a harvest, and nothing is promised that the batch record does not contain.

### 11.1 Voice and tone

- **Plain and concrete:** name the crop, district, grower, harvest date and weight. “Fragrant, fibreless Himsagar picked at dawn from old Barind orchards.” — not “premium quality guaranteed”.
- **Pre-order honest:** say “reserved”, “harvested on demand”, “dispatched after harvest”, “stock is reserved only after payment validation”. Never imply immediate delivery or guaranteed stock before payment clears.
- **Respectful local context:** Bangladeshi districts, crops and seasonality are facts, not decoration. Bangla appears in the brand signature (`কৃষিহাট`) and sparingly in greeting copy (`স্বাগতম`), always wrapped with `lang="bn"`. English is the interface language, matching the product documentation.
- **Calm in errors:** state what happened, what it means for money or stock, and what to do next. No blame, no exclamation marks, no jokes about failed payments.
- **Consistent person:** address the buyer as “you”; refer to KrishiHaat as “we” only in reassurance lines (emails, helpers); refer to growers as “growers” in public copy and “operators” in admin/technical contexts according to role.

| Do | Don't |
| --- | --- |
| “Reserve your share in kilograms before the crop is picked.” | “Grab the freshest deals before they're gone!” |
| “Only buyer accounts can place orders.” | “Error 403: action forbidden.” |
| “Only 420 kg are still available in this batch.” | “Out of stock? Try again later.” |
| “This batch sold out before payment completed. Your order is cancelled and the payment is marked Refund pending.” | “Payment failed. Stock unavailable. Refund maybe.” |
| “Verification pending — your account is waiting for admin verification.” | “Account restricted.” |

### 11.2 Casing and labels

- **Headings, buttons, labels, chips, tabs:** sentence case — “Browse harvests”, “Continue to secure payment”, “Your open batches”, “Harvest Batches” only where it is a proper navigation name in the sitemap.
- **Eyebrows and section kickers:** written in sentence case in markup and set uppercase by CSS with 0.08–0.1em tracking; never type them in capitals manually, so screen readers and translations do not spell them out.
- **Status badges:** sentence case words (`Booking open`, `Sold out`, `Refund pending`, `Harvest passed`, `Confirmed`, `Delivered`), except gateway payment statuses which mirror the provider (`VALID`, `FAILED`, `CANCELLED`). One badge = one dot + one label; never shorten to colour alone.
- **Roles:** `User` in account menus and admin tables (matching the spec), explained as **Buyer** in dashboard context and feature copy; `Operator` (publicly “grower”); `Admin`. Keep these three nouns stable.
- **Seasons:** `2026–27` with an en dash. **Ranges:** use en dashes for time windows (`Saturday–Thursday · 9am–6pm`, `11–13 Jun 2027`) and hyphens only in compounds.

### 11.3 Numbers, money and units

- **Currency:** Bangladeshi taka with the `৳` prefix and a raised glyph span (`.currency`): `৳1,260`. Whole taka only; no decimals in UI (the API may return numeric decimals, formatted with `maximumFractionDigits: 0` only when exact, otherwise show `৳1,260.50`). Thousands separators follow `Intl.NumberFormat('en-BD')` / `'en-US'` grouping. Never abbreviate (`৳48.2k` is forbidden in UI; write `৳48,250`).
- **Money typography:** Fraunces tabular numerals for prices, line totals and stat values (`.price__amount`, `.amount`, `.summary-card__total`, `.stat-card__value`); `৳` is slightly smaller and raised via `.currency` or `.t-money__currency`. Discounts, if added later, never obscure the payable total.
- **Weights:** `kg` lower-case with a space after the number (`5 kg`, `420 kg`, `42 kg`), tabular figures in tables and meters. Ranges use en/em phrasing: “5 to 420 kg” in helper copy; “5–420 kg” in compact meta. Never mix “kg” and “kilos” in the same screen unless the sentence needs plain language (“Whole kilograms only — no fractions.”).
- **Prices per unit:** `৳120 / kg` with spaces in display blocks; compact forms `৳120/kg` inside metadata separators (`Harvest 10 Jun 2027 · ৳120/kg · min. 5 kg`).
- **Quantities and steppers:** whole integers only; presets are shortcuts (`5 kg`, `10 kg`, `20 kg`, `50 kg`) and do not replace the numeric field. Stock phrases lead with the remaining number: “420 kg of 500 kg left” or compact “420 kg / 500” beside compact meters; panel copy may say “420 kg left of 500 kg”.
- **Percentages:** whole integers with `%`, derived from `remainingKg / totalKg`; `84%` in the stock line, `49.7%` allowed for revenue shares.

### 11.4 Dates, times and identifiers

- **Dates:** `10 Jun 2027` (two-digit day, three-letter month, four-digit year; no comma) in all UI, including single-digit days (`02 Jun 2027`). Date tiles split into day (`18`) and uppercase month (`JAN`). Use `Asia/Dhaka` when computing “today”.
- **Relative time:** always paired with the absolute date — “18 Jan 2027 — 22 days away”. Relative labels are computed from the current date in Asia/Dhaka (`Asia/Dhaka` timezone) and never hard-coded in production.
- **Times:** lowercase `am`/`pm` with no space (`Updated 10:42am`); meeting windows use `9am–6pm`.
- **Harvest windows:** “Harvest 10 Jun 2027” on cards; detail panel labels “Harvest day”, “Dispatch window” (`11–13 Jun 2027`); checkout acknowledgement repeats the harvest date.
- **Identifiers:** batch label `Batch № 014` (numero sign, three-digit zero-padded display only); order display `#KH-2041`; gateway transaction IDs rendered raw in `.txn-id` (`SSL-9F2K1A`). Never invent client-side IDs; always display what the API returns.
- **Phone and email:** phone groups as `+880 1712-345678` (links use `tel:+8801712345678`); emails lowercase (`hello@krishihaat.com.bd`). Contact details in the showcase are placeholders and must be confirmed before launch.

### 11.5 Microcopy patterns

- **Buttons** start with a verb and name the next step, not a vague “Submit”: “Continue to secure payment”, “Pre-order Now”, “Browse harvests”, “View details”, “Create batch”, “Approve operator”, “Send message”. Disabled labels explain themselves: “Sold out”, “Booking closed”, “Pre-order Now” with note “Only buyer accounts can place orders.”
- **Helper text** states limits before the user hits them: “Whole kilograms, 5 to 420 kg.”; “Minimum order is 5 kg for this harvest.”
- **Errors** mirror the validation table in §6.5 word for word so client and server messages agree.
- **Success toasts** confirm outcome + consequence: “Ready for secure payment — 10 kg of Himsagar Mango · ৳1,260 would now redirect to SSLCommerz.”; “Signed out — You're back in the logged-out navbar state.”; “Saved to your harvests”.
- **Empty states** name the space and offer one path: “No harvests match these filters” + “Clear filters”; “No open batches yet.”; “Your first harvest will appear here once you pre-order.”
- **Trust copy** is factual and repeated where money is involved: “No card details ever touch KrishiHaat.”, “Stock is reserved only after SSLCommerz validates your payment.”, “Flat delivery charge shown before payment.”

---

## 12. Implementation mapping and handoff

The showcase is dependency-free HTML, CSS custom properties and vanilla JavaScript. The production client documented in `ARCHITECTURE.md` is **Next.js 16 App Router + React 19 + TypeScript + Tailwind CSS + shadcn/ui (Radix) + lucide-react + Motion + Recharts + sonner + react-hook-form + zod**. This section maps one to the other without changing the visual contract.

### 12.1 Porting order

1. **Tokens:** copy `styles/tokens.css` into the client (`src/styles/tokens.css`) and import once in the root layout; reference the same names from Tailwind. `tokens.json` is a machine-readable mirror for codegen or design tooling — keep tokens.css as the runtime source of truth or generate one from the other, never edit both by hand.
2. **Base:** port `base.css` (reset, font-face declarations or `next/font/local`, type primitives, `.leader-row`, focus, motion-reduction rules, `.container`) into `globals.css`.
3. **Components:** port `components.css` as shared component classes (or Tailwind `@layer components` equivalents) and `dashboard.css` with its `@container` blocks. **Leave `showcase.css` behind** — it styles the specimen book, guide bar and browser frames only. The `.pagination` pattern and `.table-wrap` scroll-region helper currently living in showcase JS/CSS should be recreated from tokens in the client.
4. **Assets:** reuse `assets/fonts` via `next/font/local` (Fraunces variable + italic, Inter, Hind Siliguri 500/600) and replace the demonstration photographs with KrishiHaat's own WebP/AVIF farm photography, preserving aspect ratios and `alt` standards.
5. **Components & routes:** build `StatusBadge`, `Button`, form controls, cards, navbar, footer and the dashboard shell against the class contracts in `README.md §5`; assemble pages using the specifications in §6–§7.

### 12.2 Suggested client structure

```text
krishihaat-client/src/
  styles/tokens.css              ← copy from design-system/styles/tokens.css
  styles/globals.css             ← base.css + Tailwind layers (no showcase.css)
  lib/status.ts                  ← STATUS_TONES map + toneFor(kind, value)
  lib/format.ts                  ← formatTaka, formatKg, formatDate, formatTxnId
  components/ui/                 ← shadcn primitives themed to the tokens
  components/brand/Logo.tsx      ← inline SVG #i-mark / #i-mark-inverse sprite
  components/shared/StatusBadge.tsx
  components/public/Navbar.tsx, Footer.tsx, BatchCard.tsx, OrderPanel.tsx …
  components/dashboard/AppShell.tsx, Sidebar.tsx, Topbar.tsx, StatCard.tsx …
  app/(public)/layout.tsx        ← Navbar + main#main + Footer + skip link
  app/(public)/page.tsx          ← Home (§6.2)
  app/(public)/batches/…         ← list + detail + pre-order (§6.3–6.5)
  app/(public)/login, register, assistant, about, payment/…  ← §6.7 blueprints
  app/(dashboard)/dashboard/…    ← Buyer (role "user")
  app/(operator)/operator/dashboard/…  ← Operator
  app/(admin)/admin/dashboard/…  ← Admin
```

### 12.3 StatusBadge contract

Keep a single tone map in TypeScript and render one component; never style order or payment badges inline.

```ts
// lib/status.ts — mirrors §5.2
export type Tone = 'open' | 'info' | 'warn' | 'refund' | 'success' | 'danger' | 'rose' | 'neutral';

export const ORDER_TONES: Record<string, { tone: Tone; label: string }> = {
  pending:   { tone: 'neutral', label: 'Pending' },
  confirmed: { tone: 'info',    label: 'Confirmed' },
  dispatched:{ tone: 'warn',    label: 'Dispatched' },
  delivered: { tone: 'success', label: 'Delivered' },
  failed:    { tone: 'danger',  label: 'Failed' },
  cancelled: { tone: 'rose',    label: 'Cancelled' },
};

export const PAYMENT_TONES = {
  unpaid:         { tone: 'neutral', label: 'Unpaid' },
  paid:           { tone: 'success', label: 'Paid' },
  refund_pending: { tone: 'refund',  label: 'Refund pending' },
  VALID:          { tone: 'success', label: 'VALID' },
  FAILED:         { tone: 'danger',  label: 'FAILED' },
  CANCELLED:      { tone: 'rose',    label: 'CANCELLED' },
} as const;
```

`<StatusBadge tone={…} label={…} plain? size? />` renders `<span className={cx('status', `status--${tone}`, plain && 'status--plain', size === 'lg' && 'status--lg')}>` with the dot supplied by CSS `::before`. Batch display states map to `.status--open` for `open`, `.status--info` for `dispatched`, `.status--success` for `delivered`, `.status--rose` for `cancelled`, `.status--neutral` for sold out, and `.status--rose` “Harvest passed” for a passed open batch. Style it identically to the showcase — do not let shadcn's default Badge introduce extra variants.

### 12.4 Tailwind / shadcn mapping

```css
/* globals.css (Tailwind v4) — keep CSS variables as the source of truth */
@import "tailwindcss";
@import "../styles/tokens.css";

@theme inline {
  --color-rice: var(--color-rice);
  --color-cotton: var(--color-cotton);
  --color-husk: var(--color-husk);
  --color-chaff: var(--color-chaff);
  --color-ink: var(--color-ink);
  --color-forest: var(--color-forest);
  --color-mango: var(--color-mango);
  --color-clay: var(--color-clay);
  --font-display: var(--font-display);
  --font-sans: var(--font-sans);
  --radius-card: 1.25rem;
}
```

| Showcase pattern | Production component |
| --- | --- |
| `.btn--primary / --forest / --secondary / --outline / --ghost / --destructive / --light / --outline-light` | shadcn `Button` variants `default / forest / secondary / outline / ghost / destructive / light / outlineLight` using the same padding, radius and focus tokens |
| `.status` + tones | `StatusBadge` above |
| `.chip` (`aria-pressed`) | Radix ToggleGroup or buttons with `aria-pressed`; category quick filters |
| `.choice` payment card | shadcn `RadioGroup` + `RadioGroupItem` styled as `.choice` (keep `:has([data-state=checked])` or `data-state`) |
| `.field`, `.input`, `.select`, `.textarea` | shadcn `Input`, `Textarea`, `Select`, `Label`, `FormMessage` using `.field__*` classes for spacing and errors |
| `.qty`, presets, `.summary-card` | React Hook Form + zod schema; `useWatch` drives totals; server recomputes |
| `.alert`, `.toast` | `.alert` divs (no shadcn alert needed) + `sonner` `<Toaster>` restyled to the forest-deep `.toast` shell |
| `.progress`, `.stock-line` | `Progress` or native progress/meter with `aria-valuetext` |
| `.data-table`, `.table-wrap` | shadcn `Table` primitives; wrapper measured with `ResizeObserver` for the scrollable-region attributes |
| `.nav-dropdown`, mobile sheet | Radix DropdownMenu / Sheet with the same visual states and focus restoration |
| Dialogs / AlertDialog | Radix Dialog/AlertDialog: cotton, radius 20px, `--shadow-dialog`; never `window.confirm` |
| `.steps`, `.empty-state`, `.pagination`, skeletons | Plain components using tokens; skeletons via shadcn `Skeleton` (no shimmer sweeps) |
| Motion | `motion/react` `motion.div` with `initial={{ opacity: 0, y: 14 }}` / `whileInView={{ opacity: 1, y: 0 }}` once; `useReducedMotion()` disables transforms |
| Charts | Recharts horizontal bars for **Revenue by category**, colouring with `var(--color-mango)`, `--forest-mid`, `--mango-bright`, `--clay`, etc., explicit labels + accessible table fallback |
| Icons | `lucide-react` at 1.75 stroke in place of the sprite; keep the two custom brand-mark SVGs (`mark`, `mark-inverse`) inline; X/Facebook/Instagram glyphs remain inline custom SVG |
| Routing | Internal anchors become `next/link`; nav active state via `usePathname()` with `aria-current="page"` |
| Images | `next/image` with imports/remote patterns only for KrishiHaat-owned assets; preserve `width`/`height` or `fill` + aspect wrappers |

### 12.5 Formatting and data rules

- Put `formatTaka(value)` (returns `৳` + `Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 })`), `formatKg`, `formatDate` (`d MMM yyyy`, timezone `Asia/Dhaka`) and `formatTxnId` in `lib/format.ts` so server and client render identical strings; pass preformatted strings from Server Components where hydration could otherwise shift day/month (node vs browser ICU). Fix the locale to `en-BD` (or `en-GB` + manual taka glyph) for deterministic output.
- Derive dashboard aggregates from API responses — totals, active counts, stock sums, revenue over `VALID` payments only; cancelled/failed orders never reserve stock and never count as revenue.
- Client forms validate with zod schemas that mirror server rules (`z.number().int()`, min order, available stock, required phone/address/district, terms). On success POST to `/api/orders`, then redirect to `gatewayUrl`; never compute the charged amount client-side.
- Loading and error boundaries live at route-group level using skeleton and alert patterns; authentication state comes from session (`GET /api/users/me`), with the navbar/dashboard choosing role UI on the server where possible.
- Container queries and `:has` are supported in all evergreen browsers (container queries: Chrome/Edge 105+, Safari 16+, Firefox 110+; `:has`: Chrome/Edge 105+, Safari 15.4+, Firefox 121+). Set a minimum baseline of 2024 evergreen browsers; because the stylesheets are desktop-first, browsers without container-query support simply retain the desktop dashboard layout rather than breaking.

---

## 13. Delivery, QA and launch checklist

### 13.1 What is delivered

| Path | Contents |
| --- | --- |
| `DESIGN_SYSTEM.md` | This specification: concept, brand, tokens, components, public pages, dashboard roles, responsive, accessibility, motion, content, implementation and credits |
| `design-system/index.html` | Self-contained interactive showcase: foundations, component kit, chapters 01–06 (navbar, hero, harvest cards, details, pre-order, footer), dashboards 07–09 inside browser previews, handoff cards |
| `design-system/tokens.json` | Machine-readable mirror of the CSS custom properties |
| `design-system/styles/` | `tokens.css`, `base.css`, `components.css`, `dashboard.css`, `showcase.css` |
| `design-system/scripts/app.js` | Showcase interactions (filters, calculator, nav/dropdown, toggles, toasts, reveal, scrollspy) |
| `design-system/assets/` | Self-hosted WOFF2 fonts (Fraunces, Inter, Hind Siliguri) and 7 local WebP photographs |
| `design-system/README.md` | Developer guide: files, palette, status mapping, class map, JS hooks, responsive/accessibility notes, asset credits |
| `design-system/review/` | Curated Playwright reference screenshots (desktop, tablet, mobile + key states), indexed in [`review/README.md`](design-system/review/README.md) |

Existing project documentation (`PROJECT_SPEC.md`, `ARCHITECTURE.md`, `API_SPEC.md`, `DATABASE.md`, `DEVELOPMENT_PLAN.md`, `TASK_TRACKER.md`) and `krishihaat-server/` were read as sources of truth and intentionally left unchanged.

### 13.2 Viewing the showcase

```bash
# from the repository root (/home/chetah/ph-projects/KrishiHaat)
python3 -m http.server 4173 --bind 127.0.0.1
# open http://127.0.0.1:4173/design-system/
```

No build step or network access is required — fonts and images are local. The page also opens directly via `file://` because the SVG sprite is inline, scripts are relative and fonts are local; `http://` is recommended for correct font caching and to avoid browser quirks.

### 13.3 Verification performed for this delivery

| Check | Result |
| --- | --- |
| `node --check design-system/scripts/app.js` | Passes (no syntax errors) |
| axe-core (WCAG A/AA + best practices) at 1440px and 390px | **0 violations** (58 / 57 rules passed; colour-contrast nodes on translucent/gradient surfaces reviewed manually) |
| Horizontal overflow audit at 1440, 1280, 1024, 900, 768, 600, 480, 390, 360px | `scrollWidth === clientWidth`, 0 clipped elements at every width |
| Functional Playwright suite (desktop + mobile) | Passes — reveal, cover docket/stamp clearance, navbar auth toggle/dropdown/Escape/logout, category filter (Fruit 3, Honey 1, All 6), save toggle, calculator (init ৳1,260; 5→৳660; 20→৳2,460; 21→৳2,580; clamping 51), dashboard device toggles and collapse (244↔73), off-canvas, operator verification toggle, admin table scroll region, scrollspy, mobile guide-nav fade, mobile hamburger sheet |
| Status badge audit | Batch-open states use `.status--open` (distinct green), verified pairing 6.77:1; order/payment/batch vocabularies mapped in §5.2 |
| Assets | 7 WebP images and 5 WOFF2 font files present and local; no external requests at runtime |

### 13.4 Launch checklist for the client team

**Brand and tokens**

- [ ] Copy `tokens.css`, base and component styles into the client; confirm no raw brand hexes exist in components outside `tokens.css`.
- [ ] Wire the two brand-mark SVGs and the full icon set (lucide or ported sprite) with consistent 1.75 stroke.
- [ ] Load Fraunces (with italic), Inter and Hind Siliguri via `next/font/local` and preload the hero weights; verify `কৃষিহাট` renders without layout shift.
- [ ] Replace illustrative contact email, phone, address, social URLs and legal links with real values.

**Identity and continuity**

- [ ] Every badge is rendered by one `StatusBadge` component; grep for `status--` usage to confirm.
- [ ] `formatTaka`, weights, dates and IDs produce identical output on server and client; no `৳48.2k` abbreviations.
- [ ] Navbar and footer appear on every public route with identical height/alignment; active-route highlighting works via `usePathname()`.
- [ ] Skip link, landmarks, heading order and focus-on-route-change verified on every layout.

**Public flows**

- [ ] Home hero, six harvest cards, steps, trust band, assistant prompt and grower CTA follow §6.2 with real API data.
- [ ] `/batches` filters/search/sort write URL params, reset page, handle loading, empty and error states; pagination works at 9 per page.
- [ ] `/batches/[id]` state matrix (§6.4) implemented for guests, buyers, operators/admins, sold out, passed, closed.
- [ ] Pre-order form validates with zod + server rules, keeps last valid totals on invalid input, handles pending submit, redirects to SSLCommerz, and shows inline errors/toasts without `alert()`/`confirm()`.
- [ ] Payment success/fail/cancel and 403/404 pages implemented from §6.7 blueprints; order re-fetched after redirect.
- [ ] Harvest Assistant enforces buyer-only access and never renders invented batches.
- [ ] Profile edit refreshes session + navbar/topbar immediately.

**Dashboards**

- [ ] Shell built once with container queries at 960/620/360px; sidebar collapse, off-canvas sheet, scrim and Escape behaviour tested at 820px and 390px preview widths and in a real split pane.
- [ ] Buyer, operator and admin routes guarded; wrong-role access shows 403.
- [ ] Operator verification gate mirrors `data-verified="false"` UI: banner + disabled batch creation with tooltip/label, no layout jump when approved.
- [ ] Admin verification queue uses AlertDialog confirmation and requires a reason on reject; all financial actions audited.
- [ ] Revenue aggregates count `VALID` payments only; cancelled/failed payments reserve no stock.

**Quality gates**

- [ ] axe-core clean on Home, Batches, Batch detail, Pre-order, Login, Dashboard (roles) at 1440px and 390px; manual contrast check for any new pairing.
- [ ] Keyboard-only walkthrough of navbar, dropdown, mobile sheet, filter chips, stepper/validation, payment choice, dashboard sidebar/tables/toggles.
- [ ] 200% zoom and 320px CSS reflow pass on the key public and dashboard templates.
- [ ] `prefers-reduced-motion` removes reveal, lifts, width animation and smooth scroll.
- [ ] Images: KrishiHaat-owned photography, correct crops (4:5 hero, 16:10 cards, 16:9 detail), descriptive alts, WebP/AVIF, lazy loading below fold, LCP hero preloaded.
- [ ] Lighthouse targets agreed (e.g. Performance/SEO/Accessibility ≥ 90 mobile); fonts subset, CLS < 0.1, no layout shift from docket/seal overlap on mobile.
- [ ] Copy review against §11: sentence case, exact validation messages, honest pre-order/stock wording.
- [ ] Error boundaries and 404/500 pages verified with API/network failures; toasts never replace inline form errors.
- [ ] Analytics/consent (if added) does not block rendering or break CSP; no third-party scripts in payment/personal-data screens beyond SSLCommerz redirect.

### 13.5 Known scope boundaries

This delivery is a design system and interactive showcase, not the production client. It does not include authentication, real API integration, live SSLCommerz payments, image uploads, database changes or server code. Bangla is limited to the brand signature and small greeting accents. Four Unsplash photographs are credited by CDN ID because photographer names could not be resolved from the CDN during the build; replace the demo photography with owned farm imagery before launch.

---

## 14. Credits and licences

### 14.1 Typefaces — SIL Open Font License 1.1

| Family | Designer / source | Local files (`design-system/assets/fonts/`) | Use |
| --- | --- | --- | --- |
| **Fraunces** (variable, roman + italic) | Undercase Type — Phaedra Charles & Flavia Zimbardi · [Google Fonts](https://fonts.google.com/specimen/Fraunces) | `fraunces-normal-latin.woff2`, `fraunces-italic-latin.woff2` | Display, headings, monetary figures, card titles |
| **Inter** (variable) | Rasmus Andersson / The Inter Project Authors · [Google Fonts](https://fonts.google.com/specimen/Inter) | `inter-latin.woff2` | Body, UI, forms, tables |
| **Hind Siliguri** (500, 600) | Indian Type Foundry · [Google Fonts](https://fonts.google.com/specimen/Hind+Siliguri) | `hind-siliguri-bengali-500.woff2`, `hind-siliguri-bengali-600.woff2` | Bangla signature `কৃষিহাট` and Bangla accents |

The OFL permits bundling and self-hosting; keep the licence text with the font files when redistributing.

### 14.2 Photography — local WebP derivatives

| File | Subject | Source and credit | Licence |
| --- | --- | --- | --- |
| `assets/images/hero.webp` (1120×1400) | Ripe mangoes in a bowl | Unsplash — image CDN ID `photo-1519096845289-95806ee03a1a` ([source](https://images.unsplash.com/photo-1519096845289-95806ee03a1a)) | [Unsplash License](https://unsplash.com/license) |
| `assets/images/batch-mango.webp` (1200×750) | Ripe mangoes in a basket | **“Mangoes in a basket 01”** by **Fiktube**, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mangoes_in_a_basket_01.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `assets/images/batch-lychee.webp` (1200×750) | Lychees on the branch | **“Lychee Fruit”** by **RuggyBearLA**, [Flickr](https://www.flickr.com/photos/21874566@N07/2994559792) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `assets/images/batch-pineapple.webp` (1200×750) | Growers moving pineapples by bicycle | **“The pineapple pluckers of countryside”** by **Hirakbabu**, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_pineapple_pluckers_of_countryside.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `assets/images/batch-potato.webp` (1200×750) | New potatoes | Unsplash — image CDN ID `photo-1518977676601-b53f82aba655` ([source](https://images.unsplash.com/photo-1518977676601-b53f82aba655)) | [Unsplash License](https://unsplash.com/license) |
| `assets/images/batch-rice.webp` (1200×750) | Rice grains | Unsplash — image CDN ID `photo-1586201375761-83865001e31c` ([source](https://images.unsplash.com/photo-1586201375761-83865001e31c)) | [Unsplash License](https://unsplash.com/license) |
| `assets/images/batch-honey.webp` (1200×750) | Honey jar with dipper | Unsplash — image CDN ID `photo-1558642452-9d2a7deb7f62` ([source](https://images.unsplash.com/photo-1558642452-9d2a7deb7f62)) | [Unsplash License](https://unsplash.com/license) |

All photographs were resized, cropped and converted to WebP for this prototype. The Wikimedia and Flickr derivatives remain under their attribution and share-alike terms; changes (cropped, resized, converted) are noted here. Unsplash attribution is not required by its licence but recorded in good faith; the photographer names for the four Unsplash images could not be retrieved from the CDN during the build and should be filled in before public launch. Replace all demonstration imagery with KrishiHaat's own farm and harvest photography before production.

### 14.3 Iconography and marks

- The 47-symbol SVG sprite (brand marks, UI icons, social glyphs) was drawn for this project in a consistent 24×24 stroke style, except the X, Facebook and Instagram marks which reproduce the respective services' logos. X, Facebook and Instagram are trademarks of their owners and are used only as link glyphs. The X glyph is the current logo, not the retired Twitter bird.
- No third-party icon font or icon library is bundled; the client may substitute `lucide-react` for interface icons while keeping the custom brand marks.

### 14.4 Code and content

- All HTML, CSS and JavaScript in `design-system/` was authored for KrishiHaat as an original implementation. No third-party runtime libraries ship with the showcase.
- Product figures, batch names, grower names, order IDs, transactions and contact details are illustrative sample data drawn from the project documentation's seed concepts and must not be presented as real records.
- Review screenshots in `design-system/review/` were generated from this showcase with Playwright (Chromium) for QA reference only.


