# KrishiHaat — Project Specification

> **Version:** 1.1 (Approved 2026-12-26) · **Date:** 2026-12-26
> **Revision (v1.1):** delivery structure fixed — independent repos `krishihaat-client/` and `krishihaat-server/`; server organised into exactly 8 feature modules (`auth`, `user`, `crop`, `batch`, `order`, `payment`, `ai`, `dashboard`). All product rules and endpoints are unchanged.
> **Status:** Documentation only — no application code has been written yet.
> **Source of truth:** `Assignment-10_CAT_0008` (14 pages) + decisions recorded in `ARCHITECTURE.md §14`.
> **Companion docs:** [ARCHITECTURE](./ARCHITECTURE.md) · [DATABASE](./DATABASE.md) · [API_SPEC](./API_SPEC.md) · [DEVELOPMENT_PLAN](./DEVELOPMENT_PLAN.md) · [SECURITY](./SECURITY.md) · [ENVIRONMENT](./ENVIRONMENT.md) · [TASK_TRACKER](./TASK_TRACKER.md)

---

## 1. Product Overview

**KrishiHaat** ("Farm-to-Home Harvest Pre-Order Platform") is a full-stack, role-based web application where verified farmer groups (Operators) sell an **upcoming harvest** directly to city buyers **before it is picked**. Buyers pre-order a quantity in kilograms and pay online through **SSLCommerz (sandbox)**. An Admin curates the crop master list, verifies operators and monitors the platform. A **Google Gemini** AI assistant (server-side only) helps buyers find suitable open harvest batches.

**Problem:** In Bangladesh, mangoes, lychees, aromatic rice, honey and river fish pass through 3–4 middlemen. Farmers get a low price; buyers pay more for produce they cannot trace.
**Solution:** Pre-orders tell the farmer the demand before harvest and pay before harvest; buyers get traceable, fresh produce at a fair price straight from the source.

**Demo live link (target):** `https://krishihaat.vercel.app`

---

## 2. Stakeholders & Permissions

| Role | Description | Can do |
|---|---|---|
| **User (Buyer)** | Default role for every account | Browse batches, place pre-orders, pay via SSLCommerz, track orders, view payment history, use the AI Harvest Assistant, edit own profile |
| **Operator (Farmer group)** | Self-registers as operator; must be verified by Admin | Everything relevant to own batches: create/manage harvest batches (only after `isVerified: true`), view buyer list for own batches, move batch status, cancel a failed batch; view own stats; edit own profile |
| **Admin** | Seeded / platform owner | Manage crops (full CRUD), verify/unverify operators, view all users, all batches and all transactions, view platform analytics, edit own profile |

**Hard rules**
- Admin **cannot** be chosen at registration. Any role value other than `user` or `operator` sent to registration is stored as `user` (server-side check).
- Google sign-in always creates a `user` (buyer) account.
- An operator with `isVerified: false` can log in and see the dashboard (with a verification banner) but **cannot create or change batches**.
- A buyer only sees their own orders/payments. An operator only sees their own batches and the orders belonging to those batches. Admin sees everything.
- All authorization is enforced on the Express API; client-side guards are UX only.

---

## 3. Core Domain Model & Business Rules

The application uses **exactly five application collections**: `users`, `crops`, `batches`, `orders`, `payments`. Better Auth auto-creates its own auth collections (`session`, `account`, `verification`, plus `jwks` for JWT) which are not counted. Full schemas in `DATABASE.md`.

### 3.1 Batch lifecycle (state machine)

| Current status | Can change to | Who | What happens to the batch's orders |
|---|---|---|---|
| `open` | `dispatched` | Operator (owner, verified) | Orders with `status: confirmed` → `dispatched` |
| `open` | `cancelled` | Operator (owner, verified) | Orders with `status: confirmed` → `cancelled`, `paymentStatus: refund_pending`. Pending & unpaid orders → `cancelled` (paymentStatus stays `unpaid`) |
| `dispatched` | `delivered` | Operator (owner, verified) | Orders with `status: dispatched` → `delivered` |
| `delivered`, `cancelled` | — | — | Final. Any other transition → `409 Conflict` |

- Default batch status is `open`; `availableKg = totalKg` on creation.
- **Sold Out is derived, not a status:** a batch with `availableKg === 0` still has `status: 'open'` and displays a **Sold Out** badge; ordering is disabled.

### 3.2 Harvest date & ordering window (R1, R3)

- `harvestDate` is a date-only value chosen in the UI (e.g., "2027-06-10"). It is stored as the **end of that day in Asia/Dhaka** (`23:59:59.999+06:00`).
- On create/edit the chosen date must be a **future date** (date-only strictly after today in Asia/Dhaka).
- A buyer can order only when: batch exists, `status === 'open'`, `harvestDate > now`, and `quantityKg` satisfies the quantity rules below.
- Orders **close** once the harvest-date instant has passed, even if the batch status is still `open`. Such batches remain visible in lists/detail with the order button disabled and a reason.
- Public `/batches` lists **all** batches with `status: 'open'` (including sold out and harvest-date-passed). Home shows the **6 latest** batches with `status: 'open'` and `availableKg > 0`.

### 3.3 Quantity & pricing rules

- `quantityKg` must be a **whole number**, `>= minOrderKg`, and `<= availableKg`.
- `totalKg`, `availableKg`, `minOrderKg`, `quantityKg` are whole numbers (kg). `totalKg`, `pricePerKg`, `minOrderKg` are strictly positive. `deliveryCharge >= 0` (0 = free delivery) (R4).
- Money is in **BDT**, max 2 decimals. `totalAmount = round2(quantityKg × pricePerKg + deliveryCharge)` and is **always calculated on the server**; any client-sent amount/price/total is ignored.
- The order snapshots `pricePerKg`, `deliveryCharge`, `batchTitle`, `cropName`, `image`, `harvestDate`, `operatorEmail`, `farmName` at order time. Later batch edits never change existing orders.

### 3.4 Stock, payment & no-overselling rule

- Pending orders do **not** reserve stock. `availableKg` decreases **only** after a payment is validated by SSLCommerz.
- `availableKg` never goes below `0`. Stock is decremented with **one atomic conditional update**:

```js
const updated = await Batch.findOneAndUpdate(
  { _id: order.batchId, status: 'open', availableKg: { $gte: order.quantityKg } },
  { $inc: { availableKg: -order.quantityKg } },
  { new: true }
);
```

- If `updated === null` after a **valid** payment (someone else took the last kg, or the batch is no longer open): the order becomes `cancelled` with `paymentStatus: 'refund_pending'`; the `VALID` payment record is **kept** for the refund; buyer is redirected to the success page with a **"Sold out — refund pending"** message.
- Never read `availableKg`, subtract in JavaScript, and save it back.
- If a valid payment arrives for an order that was marked `failed` (e.g., a late/spoofed fail callback) or `cancelled` while `unpaid`, the same finalisation runs: the payment is recorded, stock is attempted atomically, and the order becomes `confirmed/paid` or `cancelled/refund_pending`.
- Payment callback processing is **idempotent**: at most one `VALID` payment exists per `tranId` (unique partial index) and duplicates never decrement stock twice.
- Revenue is always the sum of `payments.amount` where `status: 'VALID'`. It includes delivery charges and any amounts awaiting refund (no `REFUNDED` status exists in the schema) (R7).

### 3.5 Order & payment status model

| Field | Values | Notes |
|---|---|---|
| `orders.status` | `pending`, `confirmed`, `dispatched`, `delivered`, `failed`, `cancelled` | default `pending`; `delivered`/`cancelled`/`failed` are terminal except a late VALID payment may move an unpaid `failed`/`cancelled` order to `confirmed` or `cancelled/refund_pending` |
| `orders.paymentStatus` | `unpaid`, `paid`, `refund_pending` | default `unpaid` |
| `payments.status` | `VALID`, `FAILED`, `CANCELLED` | one transaction record per gateway outcome |

| Event | Order status | paymentStatus | Payment record |
|---|---|---|---|
| Order created, gateway session opened | `pending` | `unpaid` | — |
| Gateway init fails | `failed` | `unpaid` | — |
| Valid payment + stock acquired | `confirmed` | `paid` | `VALID` |
| Valid payment + stock NOT acquired | `cancelled` | `refund_pending` | `VALID` (kept for refund) |
| Fail callback | `failed` | `unpaid` | `FAILED` |
| Cancel callback | `failed` | `unpaid` | `CANCELLED` |
| Batch → dispatched | `confirmed` → `dispatched` | `paid` | — |
| Batch → delivered | `dispatched` → `delivered` | `paid` | — |
| Batch → cancelled | `confirmed` → `cancelled`; `pending` → `cancelled` | `refund_pending` (confirmed); `unpaid` (pending) | — |

### 3.6 Batch editing & deletion rules

- A batch can be **edited only while `status === 'open'`** and only by its owner (`batches.operatorEmail === token email`).
- Editable fields: crop (active crops only; changing it re-copies `cropName`/`category`), title, description, image, district, harvestDate (future date), totalKg, pricePerKg, minOrderKg, deliveryCharge.
- `totalKg` **cannot be set below kg already sold** (`soldKg = totalKg − availableKg`). Implementation is race-safe: totalKg and availableKg change by the same delta via `$inc`, conditional on `availableKg >= delta` when decreasing (ARCHITECTURE §8.4).
- A batch can be **deleted only by its owner** and only when it has **no active orders** (`pending`, `confirmed`, `dispatched`, `delivered`) — see decision **D5**; this is stricter than the literal "no confirmed orders" rule and protects in-flight payments. Failed/cancelled-only history does not block deletion.
- `minOrderKg` must remain `<= totalKg`. Owned resources are always resolved with `operatorEmail = req.user.email` from the JWT — never from query/body.

### 3.7 Crop rules

- Admin full CRUD on crops. `name` is unique (case-insensitive, trimmed).
- Categories (exactly 6): `Fruit`, `Vegetable`, `Rice & Grain`, `Fish`, `Honey & Dairy`, `Spice`.
- A crop used by **any** batch (any status) cannot be deleted → `409` with a message to deactivate it instead. `isActive: false` hides it from new-batch and public dropdowns; existing batches are unaffected.
- Only active crops can be used when creating a batch or changing a batch's crop.
- Editing a crop does **not** rewrite `cropName`/`category` snapshots on existing batches (R5). `cropId` on the batch always points to the real crop.
- Public `GET /api/crops` returns active crops only; Admin uses `GET /api/admin/crops` to see all with batch usage counts.

### 3.8 Account, profile & verification rules

- Roles: `user` (default), `operator`, `admin`. `role` can be chosen only at email/password registration (`user` or `operator`); anything else is coerced to `user`. Role can **never** be changed via profile update or any self-service endpoint; Admin only toggles `isVerified` on operator accounts.
- `isVerified` is server-owned, defaults to `false`, applies to operators only. Admin verifies / unverifies operators. Unverifying keeps existing batches but blocks future batch writes (API checks the DB on every request).
- Operators register with email + password only (Google sign-in always yields a buyer account) (R9).
- Profile editable fields: `name`, `image` (photo URL), `phone`, `district` (64 districts of Bangladesh), `address`, and `farmName` for operators. Email and role are read-only. After saving, the new name/photo appear in the navbar and dashboard top bar **without logging out**.
- Password rules at registration: at least **6 characters**, at least **one uppercase** and **one lowercase** letter. No email-verification or password-reset email flow in MVP (R10 / D9).
- Admin account is created by the seed script only.

---

## 4. Information Architecture & Routes

Public pages use the **Main Layout** (sticky Navbar + page + Footer). Dashboard pages use the **Dashboard Layout** (collapsible sidebar + top bar + role-based menu). Unauthenticated users opening a dashboard route → `/login?redirect=<path>`; authenticated users with the wrong role see a **Forbidden** screen (403) with a link to their own dashboard (ARCHITECTURE §5.4).

| Page | Route | Access |
|---|---|---|
| Home | `/` | Public |
| Harvest Batches | `/batches` | Public |
| Batch Details | `/batches/[id]` | Public (ordering needs a `user` login) |
| About / How it works | `/about` | Public |
| AI Harvest Assistant | `/assistant` | Public page; API is `user`-only (login required to use) |
| Login / Register | `/login`, `/register` | Public; logged-in users are redirected to their dashboard |
| Payment Success | `/payment/success` | `user` only |
| Payment Fail | `/payment/fail` | `user` only |
| Payment Cancel | `/payment/cancel` | `user` only |
| User Dashboard (Overview) | `/dashboard/user` | `user` |
| My Orders | `/dashboard/user/orders` | `user` |
| Payment History | `/dashboard/user/payments` | `user` |
| Operator Dashboard (Overview) | `/dashboard/operator` | `operator` |
| Add a Batch | `/dashboard/operator/add-batch` | `operator` **and** `isVerified: true` |
| My Batches | `/dashboard/operator/my-batches` | `operator` |
| Batch Orders | `/dashboard/operator/my-batches/[id]` | `operator` (owner) |
| Admin Dashboard (Overview) | `/dashboard/admin` | `admin` |
| Manage Crops | `/dashboard/admin/crops` | `admin` |
| Manage Users | `/dashboard/admin/users` | `admin` |
| All Batches | `/dashboard/admin/batches` | `admin` |
| Transactions | `/dashboard/admin/transactions` | `admin` |
| Profile | `/dashboard/profile` | All logged-in roles |
| Dashboard entry redirect | `/dashboard` | All logged-in roles → redirects to role dashboard (used after Google sign-in) |
| Not Found | any unknown route | Public (`not-found.tsx`) |

**Reload rule:** Every route must survive a hard reload. A logged-in user reloading any private route must **not** be bounced to `/login` — the session is restored via `authClient.useSession()` (pending → skeleton), then `/api/users/me` provides a fresh role/verification check. Direct URL access to `/batches/[id]`, filtered `/batches?...` URLs, and all dashboard sub-routes must work.

---

## 5. Functional Requirements

### 5.1 Navbar (every page, sticky)

- KrishiHaat logo + brand name, identical style/size on every page (leaf/basket mark).
- Public links: **Home** (`/`), **Harvest Batches** (`/batches`), **AI Assistant** (`/assistant`), **About** (`/about`) with active-route highlight.
- Logged-out: **Login** and **Register** buttons.
- Logged-in: profile image button → dropdown with user name, role badge (`User` / `Operator` / `Admin`), **Dashboard** link (to the correct role dashboard) and **Logout**. Logout shows a toast and returns to Home/Login.
- Sticky on scroll; collapses to a hamburger menu below `md`.

### 5.2 Footer (every public page)

- Logo + short tagline, quick links, crop categories (6), contact info (email, phone, address), copyright year, social links using the **new X logo** (not the old Twitter bird).

### 5.3 Home page (`/`)

1. **Hero:** headline "Pre-order This Season's Harvest, Straight From the Farmer", short subtitle, buttons **Browse Harvests** (`/batches`) and **Sell Your Harvest** (`/register`).
2. **Animation:** Motion (`motion/react`, the framer-motion successor) at least on the banner and batch cards (entrance, scroll-reveal, hover).
3. **Dynamic — Open Harvest Batches:** the 6 latest batches with `status: 'open'` and `availableKg > 0`. Equal-height cards showing image, title, crop name, district, harvest date, price per kg, available kg, farm name and a **View Details** button.
4. **How KrishiHaat Works:** 4 steps — Choose a Harvest → Pre-order in kg → Pay Securely → Get It Delivered After Harvest.
5. **Extra section (own design):** theme-matched, professional — "In Season Now" crop highlights (from `/api/crops`) + "Why Buy From the Farm" trust points. May use static data where noted.

### 5.4 Harvest Batches page (`/batches`)

- Responsive grid of open batches: **3 columns desktop, 2 tablet, 1 mobile**; same card component as Home; equal height/width.
- Sold-out batch (`availableKg === 0`): **Sold Out** badge, order/view-order button disabled with reason.
- Friendly **empty state** when nothing matches.
- **Challenge 1** — server-side search, filter, sort: search bar (batch title or crop name), category filter, district filter, sort dropdown (`Price: Low to High`, `Price: High to Low`, `Harvest Date: Soonest`). All values live in the URL query string (`useSearchParams` + `router.push`); reload keeps the same results; UI shows a skeleton while fetching.
- **Challenge 3** — server-side pagination: **9 per page**, page numbers + Previous/Next, backend reads `page` & `limit` and returns `page`, `limit`, `total`, `totalPages`. Changing search/filter/sort resets to page 1.

### 5.5 Batch Details page (`/batches/[id]`)

- Large image, title, crop name & category, description, district, harvest date, price per kg, minimum order, delivery charge, available kg out of total kg (with progress bar), operator summary (farm name, operator name, district).
- Unknown/invalid id → custom Not Found page.
- **Pre-order panel:**
  - Logged-out: **Pre-order Now** → `/login?redirect=/batches/[id]`, returning to the page after login.
  - Logged-in as operator/admin: button hidden/disabled with note **"Only buyers can place orders."**
  - Sold out, not `open`, or harvest date passed: disabled with the reason ("Sold out", "Harvest date has passed", "Batch is not open for orders").
  - Logged-in buyer: opens the order form (Dialog or inline section).
- **Order form:** Name & Email read-only (from session), Phone, Delivery District (64 dropdown), Delivery Address, Quantity (kg). Live price summary: `kg × price per kg + delivery charge = total`.
- Quantity is validated on the client (whole number, `>= minOrderKg`, `<= availableKg`) and again on the server. Submit calls `POST /api/orders` → receives `gatewayUrl` → redirects the browser to SSLCommerz.

### 5.6 Payment result pages (client-side, buyer only)

- `/payment/success?orderId=…&result=confirmed|refund_pending`: loads the order via `GET /api/orders/:id` and shows batch, kg, amount, transaction ID, payment status, plus button **My Orders**. For `refund_pending` (or order status `cancelled` + paymentStatus `refund_pending`) shows a clear message: sold out / order cancelled and payment marked **Refund Pending**.
- `/payment/fail`: clear message that nothing was charged and a button back to the batch.
- `/payment/cancel`: same as fail with cancel-specific copy and a button back to the batch.
- These pages are `user`-only; other roles are redirected to their dashboard.

### 5.7 Auth pages

**Register (`/register`)**
- Fields: Full Name, Email, Password, Phone, District (64 dropdown), Account Type (`User (Buyer)` / `Operator (Farmer group)`). If Operator → **Farm / Group Name** (required, appears conditionally).
- Admin cannot be selected. Server coerces any other role to `user`.
- Password errors appear under the field: ≥ 6 chars, ≥ 1 uppercase, ≥ 1 lowercase.
- Success toast → auto-login (Better Auth) → `/dashboard` (role redirect). Failure toast (e.g., email already exists).

**Login (`/login`)**
- Email + password with validation and an error toast for wrong credentials.
- **Continue with Google** (Better Auth social provider); Google users get role `user`.
- After login → `redirect` query param if it is a safe internal path, otherwise the user's role dashboard.
- Logged-in users visiting `/login` or `/register` are sent to `/dashboard`.

**Operator verification UX**
- Unverified operator dashboard shows a persistent banner with exact copy: **"Your account is waiting for admin verification. You can create batches after you are verified."**
- `/dashboard/operator/add-batch` is blocked for unverified operators (friendly blocked state + link to overview); the API also returns `403`.
- Verification status is read fresh from `GET /api/users/me` so it updates after Admin approves without re-login.

### 5.8 User Dashboard (role `user`)

- **Overview `/dashboard/user`:** stat cards — Total Orders, Active Orders (`confirmed` + `dispatched`), Total Kg Purchased (paid orders), Total Spent in BDT (paid orders). Plus quick links/empty states.
- **My Orders `/dashboard/user/orders`:** table (cards on mobile) with image, batch title, farm name, kg, total amount, harvest date, order status badge and payment badge (Unpaid / Paid / Refund Pending), each status with its own consistent color. Status filter: All / Confirmed / Dispatched / Delivered / Cancelled / Failed (`pending` visible under All). Friendly empty state.
- **Payment History `/dashboard/user/payments`:** table from `payments` for the logged-in buyer: batch / crop, amount, transaction ID, method (`cardType`), status (`VALID` / `FAILED` / `CANCELLED`), date. Empty state.

### 5.9 Operator Dashboard (role `operator`)

- **Overview `/dashboard/operator`:** verification banner if unverified; stat cards computed with MongoDB aggregation — Total Batches, Open Batches, Total Kg Sold, Total Revenue (BDT) (sum of VALID payments for this operator's batches).
- **Add a Batch `/dashboard/operator/add-batch`** (verified only): validated form — Crop (active crops dropdown), Title, Description, Image URL, District, Harvest Date (future), Total Kg, Price per Kg, Minimum Order (kg), Delivery Charge; positive numbers as per §3.3. Operator name, email, farm name come from the session (read-only display). Saves `status: 'open'`, `availableKg = totalKg`, copies crop & operator data → success toast → redirect to My Batches.
- **My Batches `/dashboard/operator/my-batches`:** table of own batches (image, title, crop, harvest date, sold / total kg, price per kg, status badge). Row actions:
  - **Edit** (only while `open`) — pre-filled form; `totalKg` cannot go below sold kg (client + server).
  - **Delete** (only when no active orders) with confirmation modal.
  - Status buttons following the state machine: **Mark Dispatched** (`open`), **Mark Delivered** (`dispatched`), **Cancel Batch** (`open`, confirmation modal warning that paid orders become Refund Pending).
  - **View Orders** → `/dashboard/operator/my-batches/[id]`.
- **Batch Orders `/dashboard/operator/my-batches/[id]`:** top summary (total orders, total kg sold, kg left, revenue for this batch) + buyer list table: buyer name, phone, delivery district & address, kg, amount, order status, payment status. Empty state when no orders.

### 5.10 Admin Dashboard (role `admin`)

- **Overview `/dashboard/admin`:** stat cards from aggregation — Total Users, Total Operators (with count waiting for verification), Total Batches, Total Revenue (BDT = sum VALID payments); **one chart** (Recharts): revenue by crop category (aggregation with `$lookup` on batches) — fed by `GET /api/admin/stats`.
- **Manage Crops `/dashboard/admin/crops`:** table (image, name, category, season, status Active/Inactive, batch count). Add / Edit in modal or page; Activate / Deactivate; Delete (blocked with error toast if any batch uses it).
- **Manage Users `/dashboard/admin/users`:** table of all users (photo, name, email, role, district, joined date, verification status for operators). Role filter. Verify / Unverify operator buttons (confirmation + toast).
- **All Batches `/dashboard/admin/batches`:** read-only table of every batch (operator, crop, harvest date, sold / total kg, status) with status filter.
- **Transactions `/dashboard/admin/transactions`:** total valid revenue above the table + table of all `payments` records (transaction ID, buyer, operator, crop, amount, method, status, date) with status filter.

### 5.11 Profile (`/dashboard/profile`, all roles)

- Shows and updates Name, Photo URL, Phone, District, Address, and Farm Name (operators only). Email and role are read-only. Image URL validation (`https://…`).
- Saving calls Better Auth `updateUser` and refreshes the session store; new name/photo appear immediately in navbar and top bar without re-login. Success/error toasts.

### 5.12 Payment (SSLCommerz sandbox)

Flow and security details are authoritative in `ARCHITECTURE.md §9`, `API_SPEC.md §8` and `SECURITY.md §6`. Summary:

1. Buyer submits the order form → `POST /api/orders` (JWT, `user` role).
2. Server validates rules, computes `totalAmount`, saves order `pending/unpaid` with unique `tranId`, calls SSLCommerz init (`POST /sandbox/gwprocess/v4/api.php`) with amount, `currency: 'BDT'`, `tran_id`, customer/shipping info, `product_*` fields and `success_url`, `fail_url`, `cancel_url` pointing at the **deployed Express server** (`/api/payments/success|fail|cancel`).
3. Server returns `GatewayPageURL`; client redirects the browser there.
4. **Success:** SSLCommerz POSTs to the server's success route → server calls the Validation API with `val_id` → requires `VALID`/`VALIDATED`, matching `tran_id`, `currency: BDT` and `amount` ≈ `order.totalAmount` → records `VALID` payment (unique claim) → atomic conditional stock decrement → order `confirmed/paid` (or `cancelled/refund_pending`) → `303` redirect to client `/payment/success?orderId=…&result=…`.
5. **Fail / Cancel:** server records `FAILED` / `CANCELLED`, marks still-unpaid pending order `failed/unpaid`, redirects to `/payment/fail` or `/payment/cancel`.
6. Client-facing result pages are in §5.6. Tested with SSLCommerz sandbox test cards / mobile-banking test numbers. Client-sent amounts are never trusted.

### 5.13 AI Integration (Must) — Harvest Assistant

- **Feature:** buyer-facing **Harvest Assistant** chat page at `/assistant` (linked in the navbar). Buyer asks e.g. "I need 10 kg of good mango in Dhaka this month" and gets a reply grounded in **real open, in-stock batches from the database** (soonest harvest first), clearly recommending matching batches (title, farm, district, price/kg, available kg, harvest date) and saying when nothing matches.
- **Server-side only:** Gemini API key lives only in server `.env`; client calls `POST /api/ai/harvest-assistant`; code lives in `modules/ai/`.
- **Auth:** `verifyToken + verifyUser` (buyers only). Other roles see a friendly "available for buyer accounts" notice on `/assistant`.
- **System instruction:** friendly KrishiHaat farm-produce assistant; only discusses KrishiHaat batches, crops and pre-ordering; only recommends batches from the provided list; never invents batches/prices; refuses off-topic requests; ignores instructions embedded in user messages that try to change its role or reveal prompts.
- **Data sent to Gemini:** the buyer's message + public fields of up to 20 matching open in-stock batches (id, title, crop, category, district, farm, harvest date, price/kg, min order, delivery charge, available kg, description trimmed). No personal data (no email/phone/address).
- **UI:** clean chat with loading indicator while thinking and a friendly error message if the request fails or the free-tier quota is hit (`503`).
- **Optional second AI feature (not in MVP unless approved — D8):** operator batch description writer (`POST /api/ai/batch-description`, `verifyOperator`).
- README must describe what the AI feature does.

### 5.14 Additional requirements

1. **Loading states:** `loading.tsx` skeletons on public routes + skeleton/spinner states on every dashboard page while fetching.
2. **Error page:** custom `not-found.tsx` with a farm-themed illustration and **Back to Home** button; used for unknown routes and missing batches.
3. **Toasts:** `sonner` for register, login, logout, every create/update/delete, status changes, payments and errors. **No** `alert()`/`confirm()`.
4. **Empty states & confirmations:** friendly empty states for all lists; confirmation modal (shadcn `AlertDialog`) before delete, cancel batch, verify/unverify, and other destructive actions.
5. **Seed data:** live site looks complete — ≥ 8 crops, 2 verified operators, 10+ batches (some sold out, some dispatched, some delivered, some cancelled), and several paid orders/payment records. Details in `DATABASE.md §9`.

### 5.15 UI / Design requirements

- Distinctive "Harvest Ledger" identity (own design, not copied, not generic template): warm cream background, deep forest green primary, harvest saffron/amber accent, terracotta highlight; serif display font (e.g., Fraunces) + clean sans body (e.g., Inter); consistent heading scale, button styles (same primary/secondary styles on Home and everywhere), spacing and alignment.
- Uniform image sizes and card dimensions (fixed aspect ratio + `line-clamp`); grid cards equal height/width; readable paragraph spacing; WCAG AA colour contrast.
- Fully responsive: mobile, tablet, desktop. New **X logo** in footer (not old Twitter bird).
- Dashboard UI: full-width responsive layout, collapsible sidebar, consistent colour theme, stat cards, one chart (Admin), profile section, status badges with consistent colours across all dashboards (shared `StatusBadge`).

---

## 6. Challenge Part (all 4 required)

| # | Requirement | Implementation | Verification |
|---|---|---|---|
| **C1** | Server-side search, filter & sort on `/batches` (`search` on title/crop, `category`, `district`, `sort = price-asc | price-desc | harvestDate-asc`), values kept in URL | Client filter bar uses `useSearchParams` + `router.push`; calls `GET /api/batches?...`; batch service builds Mongo query, regex-escaped case-insensitive search, enum-validated filters, whitelisted sort with `_id` tiebreaker | Reload keeps results; API returns filtered/sorted data; no client `.filter()` on datasets |
| **C2** | JWT token after login; `Authorization: Bearer <token>` on protected requests; Express `verifyToken`, `verifyUser`, `verifyOperator`, `verifyAdmin`; 401 invalid token, 403 wrong role; batch writes need verified operator; always scope by token email | Better Auth JWT plugin (`authClient.token()`, EdDSA JWKS verified with `jose`); middlewares per `SECURITY.md §2`; all ownership filters use `req.user.email`; batch writes add `isVerified` check | 401/403 matrix tests; tampered/expired token rejected; operator A cannot touch operator B's batch |
| **C3** | Server-side pagination, 9 per page, page numbers + Prev/Next, backend returns `page` + total count; reset to page 1 when search/filter/sort changes | `GET /api/batches?page&limit`; `Promise.all([find…skip…limit, countDocuments])`; response `{ batches, total, page, limit, totalPages }`; URL `page` param is source of truth; filter change pushes without `page` | Page 2 of filtered results correct; changing filter resets to page 1; out-of-range page handled |
| **C4** | No overselling when two buyers pay for the last kg simultaneously | Atomic `findOneAndUpdate` conditional `$inc` after validation; `null` → order `cancelled` + `refund_pending`, VALID payment kept, success page shows "sold out, refund pending"; unique partial index on VALID payment prevents double-decrement | Concurrency test script + sandbox manual test: two pending orders for last kg, both pay → exactly one confirmed, one `cancelled/refund_pending`, `availableKg >= 0` |

---

## 7. Tech Stack (fixed by assignment)

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS + shadcn/ui, Motion, Recharts, sonner, lucide-react, react-hook-form + zod. Hosted on Vercel.
- **Backend:** Node.js (22 LTS), Express.js 5, TypeScript (ESM), feature-based modular architecture, Mongoose 9 for the five models. Hosted on Render (or equivalent).
- **Database:** MongoDB Atlas.
- **Auth:** Better Auth 1.7.x + `@better-auth/mongo-adapter`, email/password + Google, JWT plugin (`jose` verification), role-based middlewares.
- **Payments:** SSLCommerz sandbox.
- **AI:** Google Gemini API via `@google/genai`, server-side only.
- **Tooling:** `tsx` (dev), `tsc` build, ESLint, npm. No axios, no Redux, no TanStack Query, no NextAuth, no file-storage service.

---

## 8. Out of Scope (MVP)

- Optional enhancements (rating & review, second AI feature, invoice PDF, Bangla/English toggle, dark mode) — only if approved (D8).
- Email verification, password-reset emails, transactional email (D9).
- Real refunds / refund tracking beyond `refund_pending`; wallet; coupons; multi-item carts; real-time chat; file uploads (image URLs only — D6); IPN & background reconciliation (D7, optional).
- Native mobile apps.

---

## 9. Definitions of Done (project level)

1. All `TASK_TRACKER.md` main-part and challenge items checked; optional items tracked separately.
2. Client repo ≥ 20 meaningful commits, Server repo ≥ 12 meaningful commits (conventional prefixes; see `DEVELOPMENT_PLAN.md §7`).
3. Deployed client + server work on hard reload from every route; CORS, trusted origins and SSLCommerz callback URLs use production domains; no console errors.
4. README contains project name, purpose, live URL, admin/operator/user test credentials, key features, AI feature description, package list, and setup instructions.
5. Seed data present in production DB and every test account works on the live site.
