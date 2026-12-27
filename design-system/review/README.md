# Review captures — The Harvest Ledger

Curated reference screenshots of [`../index.html`](../index.html), captured from the final build with Playwright (Chromium, DPR 1) and compressed to WebP (quality 84, metadata stripped). They are **QA reference only** — the live showcase is the source of truth, and all names, figures and orders are illustrative sample data.

- **Desktop:** 1440 × 1000 viewport (sections and browser frames captured as elements, so heights vary)
- **Tablet:** 768 × 1024 viewport
- **Mobile:** 390 × 844 viewport
- `.reveal` elements were forced visible, and the showcase-only guide bar was hidden for element captures. Dashboard frames are the specimen browser chrome, not product UI.
- Captures show the default state unless the filename says otherwise (account dropdown, mobile sheet, operator pending, etc.).

## Desktop — 1440px

| File | Size | Shows |
| --- | --- | --- |
| [`01-cover-1440.webp`](01-cover-1440.webp) | 1440×1000 | Showcase cover, guide bar, forest ledger field, harvest docket |
| [`02-foundations-1440.webp`](02-foundations-1440.webp) | 1440×1714 | Core + support palettes, semantic tokens, type specimens, spacing/radius/motion |
| [`03-components-1440.webp`](03-components-1440.webp) | 1440×2088 | Buttons, forms, status system, steps, alerts, toasts, card edge states, pagination |
| [`04-navigation-guest-1440.webp`](04-navigation-guest-1440.webp) | 1440×448 | Public navbar, logged-out state |
| [`05-navigation-account-1440.webp`](05-navigation-account-1440.webp) | 1440×900 | Logged-in navbar with account dropdown open |
| [`06-hero-1440.webp`](06-hero-1440.webp) | 1440×1071 | Dark forest hero with harvest docket, seal and portrait photo |
| [`07-harvests-1440.webp`](07-harvests-1440.webp) | 1440×1681 | 3-column batch grid with filters, stock meters and edge-state caption |
| [`08-batch-details-1440.webp`](08-batch-details-1440.webp) | 1440×1621 | Batch detail layout: facts, story, grower and sticky order panel |
| [`09-preorder-1440.webp`](09-preorder-1440.webp) | 1440×1466 | Pre-order form (three steps) beside the live order summary |
| [`10-footer-1440.webp`](10-footer-1440.webp) | 1440×653 | Deep-forest footer, four-column layout and bottom legal row |
| [`11-buyer-dashboard-1440.webp`](11-buyer-dashboard-1440.webp) | 1248×1073 | Buyer dashboard: stats, pre-orders, order ledger, next harvest, quick links |
| [`12-operator-dashboard-1440.webp`](12-operator-dashboard-1440.webp) | 1248×1088 | Operator dashboard (verified): batches, incoming pre-orders, featured batch |
| [`13-operator-pending-1440.webp`](13-operator-pending-1440.webp) | 1248×1200 | Operator pending-verification state with warning banner and dimmed Create batch controls |
| [`14-admin-dashboard-1440.webp`](14-admin-dashboard-1440.webp) | 1248×1193 | Admin dashboard: platform stats, revenue bars, payments table, verification queue |
| [`15-handoff-1440.webp`](15-handoff-1440.webp) | 1440×1681 | Handoff: breakpoints, implementation rules, do/don't, file credits |
| [`16-buyer-mobile-sheet-1440.webp`](16-buyer-mobile-sheet-1440.webp) | 390×1578 | Buyer dashboard in the 390px device preview with off-canvas navigation open |

## Tablet — 768px

| File | Size | Shows |
| --- | --- | --- |
| [`20-cover-768.webp`](20-cover-768.webp) | 768×1024 | Cover at tablet width |
| [`21-harvests-768.webp`](21-harvests-768.webp) | 768×2205 | Batch chapter at the 2-column breakpoint (768–1023px) |
| [`22-batch-details-768.webp`](22-batch-details-768.webp) | 768×2101 | Batch details stacked at ≤1023px |
| [`23-operator-dashboard-768.webp`](23-operator-dashboard-768.webp) | 708×1714 | Operator dashboard inside the tablet-width container: 70px icon rail, single content column |

## Mobile — 390px

| File | Size | Shows |
| --- | --- | --- |
| [`30-cover-390.webp`](30-cover-390.webp) | 390×844 | Cover with scrollable guide nav and stacked CTAs |
| [`31-navigation-menu-390.webp`](31-navigation-menu-390.webp) | 390×844 | Mobile navbar with hamburger sheet open |
| [`32-harvests-390.webp`](32-harvests-390.webp) | 390×844 | Harvest chapter head and single-column batch grid |
| [`33-preorder-390.webp`](33-preorder-390.webp) | 390×844 | Pre-order chapter at mobile width: stacked checkout and numeric quantity stepper |
| [`34-footer-390.webp`](34-footer-390.webp) | 348×1012 | Footer in its single-column mobile layout |
| [`35-buyer-dashboard-390.webp`](35-buyer-dashboard-390.webp) | 348×2015 | Buyer dashboard in the mobile device preview (hamburger topbar, stacked cards, scrollable ledger) |

## Regenerating

Serve the repository root (`python3 -m http.server 4173 --bind 127.0.0.1` from `/home/chetah/ph-projects/KrishiHaat`), open `http://127.0.0.1:4173/design-system/`, and capture the sections with any browser automation. Use the same viewports listed above, wait for fonts and the `.reveal` observer, then force `.reveal.is-visible` before taking element or full-page shots. Screenshots are not loaded by the showcase itself.
