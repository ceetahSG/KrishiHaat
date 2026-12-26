# KrishiHaat — Task Tracker

> **Version:** 1.1 (Approved 2026-12-26) · **Date:** 2026-12-26
> **Status:** Documentation complete (v1.1, 8-module backend / two repos `krishihaat-client` + `krishihaat-server`). **Implementation has not started — awaiting final approval of these docs.** Decisions D1–D10 are approved (2026-12-26, `ARCHITECTURE.md §14.2`).
> **Revision (v1.1):** module checklist and repo paths aligned with the mandated 8-module server layout (`auth`, `user`, `crop`, `batch`, `order`, `payment`, `ai`, `dashboard`) and independent repos `krishihaat-client/` / `krishihaat-server/`; all endpoint URLs unchanged.
> **Legend:** `[x]` done · `[ ]` not started · `[~]` in progress · `[!]` blocked
> **Companions:** [PROJECT_SPEC](./PROJECT_SPEC.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DATABASE](./DATABASE.md) · [API_SPEC](./API_SPEC.md) · [DEVELOPMENT_PLAN](./DEVELOPMENT_PLAN.md) · [SECURITY](./SECURITY.md) · [ENVIRONMENT](./ENVIRONMENT.md)

---

## 0. Documentation & Approval Gate

- [x] `PROJECT_SPEC.md` created
- [x] `ARCHITECTURE.md` created (includes decisions R1–R16 and D1–D10)
- [x] `DATABASE.md` created
- [x] `API_SPEC.md` created
- [x] `DEVELOPMENT_PLAN.md` created
- [x] `SECURITY.md` created
- [x] `ENVIRONMENT.md` created
- [x] `TASK_TRACKER.md` created
- [x] All 8 docs finalized at v1.1 (two repos `krishihaat-client`/`krishihaat-server`, 8 server modules, all URLs unchanged)
- [x] Decisions D1–D10 recorded as approved (2026-12-26: D1-A, D2-A, D3-A, D4-A, D5-A, D6-A, D7-A, D8 none, D9-A, D10-A) — no doc divergence
- [ ] User confirms final v1.1 docs → implementation begins (M0)
- [ ] External accounts/credentials ready: MongoDB Atlas, Google OAuth Web client, SSLCommerz sandbox store, Google AI Studio key, Render + Vercel accounts (`ENVIRONMENT.md §3`)
- [ ] Two empty GitHub repos created: `krishihaat-client` and `krishihaat-server`
- [ ] Pre-install verification: final `npm view` package versions; SSLCommerz v4 init field list verified with actual sandbox store (docs site returned 403 during planning)
- [ ] Pre-install verification: Gemini model choice (`GEMINI_MODEL`) confirmed available on the project's key
- [ ] Pre-install verification: Better Auth 1.7.32 source facts re-checked after install (`user: { modelName: "users" }`, `databaseHooks.user.update.before` throwing, Express 5 `/api/auth/*splat`, Next.js 16 async `params`/`searchParams`)

---

## 1. Repositories, Tech Stack & Commit Compliance

### 1.1 Required stack & modular pattern

- [ ] Frontend uses **Next.js (App Router) + React + TypeScript** (strict)
- [ ] Frontend libraries: Tailwind CSS + shadcn/ui, Motion (`motion/react`), Recharts, sonner, lucide-react, react-hook-form + zod
- [ ] Backend uses **Node.js + Express.js + TypeScript**, feature-based modular architecture (Module 57 pattern)
- [ ] Server modules present — **exactly 8**: `modules/auth`, `modules/user`, `modules/crop`, `modules/batch`, `modules/order`, `modules/payment`, `modules/ai`, `modules/dashboard` (no `modules/operator` or `modules/admin` folders)
- [ ] Data-owning modules (`user`, `crop`, `batch`, `order`, `payment`) each contain route, controller, service and **Mongoose model** inside their module
- [ ] `modules/dashboard` contains route/controller/service/validation (aggregations over existing collections; admin verify via `User.updateOne`; no model/collection); exports `operatorRouter` (`/api/operator/*`) and `adminRouter` (`/api/admin/*`)
- [ ] `modules/auth` contains only `auth.ts` (Better Auth instance/config + hooks; owns `/api/auth/*` via `toNodeHandler` mounted in `app.ts` before body parsers; no route/controller/service/model files)
- [ ] `modules/crop` exports `cropRouter` (`/api/crops`) and `adminCropRouter` (`/api/admin/crops` → `GET` with `verifyAdmin`; crop CRUD stays under `/api/crops`)
- [ ] `modules/ai` contains route/controller/service/validation/rate-limit/client/prompt; no Mongoose model/collection (R16)
- [ ] Exactly **five Mongoose models**: `User`, `Crop`, `Batch`, `Order`, `Payment`
- [ ] No extra framework/deps: native `fetch` (no axios), no Redux, no TanStack Query, no NextAuth, no heavy file-upload SDK; lockfiles committed
- [ ] Both apps use ESLint + TypeScript strict + build scripts; server ESM (`"type":"module"`, TS `NodeNext`)

### 1.2 Commit minimums (assignment rule — 0 marks if missing)

| Repo | Required | Planned | Current | Verified by |
|---|---|---|---|---|
| Client | **≥ 20 meaningful commits** | 29 (`DEVELOPMENT_PLAN §4.2`) | 0 | `git log --oneline` before submission |
| Server | **≥ 12 meaningful commits** | 20 (`DEVELOPMENT_PLAN §4.1`) | 0 | `git log --oneline` before submission |

- [ ] Client history has ≥ 20 meaningful conventional commits, incremental (not one final dump)
- [ ] Server history has ≥ 12 meaningful conventional commits, incremental
- [ ] Commit messages descriptive; no "final project"/"wip" filler counting toward minimum
- [ ] Docs workspace not mixed into client/server secrets; `krishihaat-client` and `krishihaat-server` READMEs committed in their own repos

### 1.3 Secrets & configuration hygiene

- [ ] Server `.env` holds MongoDB, Better Auth secret, Google OAuth, SSLCommerz, Gemini credentials; `.env` gitignored
- [ ] Client `.env.local` holds only `NEXT_PUBLIC_API_URL`; `.env.local` gitignored
- [ ] `.env.example` in both repos only placeholders (no real credentials)
- [ ] Gemini API key exists only on server; never a `NEXT_PUBLIC_*` variable; SDK not imported in `krishihaat-client/`
- [ ] `BETTER_AUTH_SECRET` ≥ 32 random chars, distinct between local and production
- [ ] Client config keys environment-variable driven (`.env.local` / Vercel env)
- [ ] Built client bundle inspected for leaked secret names/values before submission

---

## 2. Database & Seed

### 2.1 Exactly five application collections

- [ ] `users` exists and is the Better Auth user collection (configured with `user: { modelName: "users" }` or equivalent verified setting)
- [ ] `crops` exists (Mongoose `Crop`)
- [ ] `batches` exists (Mongoose `Batch`)
- [ ] `orders` exists (Mongoose `Order`)
- [ ] `payments` exists (Mongoose `Payment`)
- [ ] No other application collections created (no reviews, carts, chats, notifications, logs, AI history, etc.)
- [ ] Better Auth auto-collections only as expected: `session`, `account`, `verification` (+ `jwks` from JWT plugin); not counted in five
- [ ] Atlas collection list matches exactly (verified before submission)

### 2.2 Schemas & fields (per `DATABASE.md`)

- [ ] **users:** `_id`, `name`, `email` (unique, lowercase), `image`, `role` default `user` enum user/operator/admin, `phone`, `district` (64), `address`, `farmName` (operators), `isVerified` default `false`, `emailVerified`, `createdAt`, `updatedAt`; Better Auth `additionalFields` for role, phone, district, address, farmName, isVerified
- [ ] **crops:** `name` (unique case-insensitive), `category` enum (Fruit, Vegetable, Rice & Grain, Fish, Honey & Dairy, Spice), `image`, `season`, `description`, `isActive` default true, `createdAt`, `updatedAt`
- [ ] **batches:** `cropId`, `cropName`, `category`, `title`, `description`, `image`, `district`, `harvestDate` (Asia/Dhaka end-of-day instant), `totalKg`, `availableKg` (starts = totalKg), `pricePerKg`, `minOrderKg`, `deliveryCharge`, `status` default `open` enum open/dispatched/delivered/cancelled, `operatorName`, `operatorEmail`, `farmName`, `createdAt`, `updatedAt`
- [ ] **orders:** `batchId`, snapshots `batchTitle`, `cropName`, `image`, `harvestDate`, `operatorEmail`, `farmName`; `buyerName`, `buyerEmail`, `buyerPhone`, `deliveryAddress`, `deliveryDistrict`; `quantityKg`, `pricePerKg`, `deliveryCharge`, `totalAmount`; `status` enum pending/confirmed/dispatched/delivered/failed/cancelled default pending; `paymentStatus` enum unpaid/paid/refund_pending default unpaid; `tranId` unique; `createdAt`, `updatedAt`
- [ ] **payments:** `orderId`, `batchId`, `tranId`, `valId` (VALID only), `amount`, `currency` default BDT, `status` enum VALID/FAILED/CANCELLED, `cardType`, `buyerEmail`, `operatorEmail`, `cropName`, `createdAt`, `updatedAt`
- [ ] Validations/invariants: kg whole integers; positive price/totalKg/minOrderKg; deliveryCharge ≥ 0; money ≤ 2 decimals; `availableKg <= totalKg`; `minOrderKg <= totalKg`; district/category/status enums enforced
- [ ] Indexes: `users.email` unique (+ role/isVerified recommended); `crops.name` unique case-insensitive collation + category/isActive; batches indexes (status/createdAt, status/harvestDate, status/category/district/pricePerKg, operatorEmail/createdAt, cropId, status/availableKg); `orders.tranId` unique + buyerEmail/createdAt + batchId/status + operatorEmail/paymentStatus; `payments.tranId` **unique partial where status="VALID"** + buyer/operator/status/order/batch/valId indexes
- [ ] Model indexes initialized at boot/seed (`Model.init()`)
- [ ] `User` Mongoose model configured to coexist with Better Auth (`strict: false`, no conflicting timestamps/writes)
- [ ] Duplicate-key errors translated (crop name 409, order tranId retry, VALID payment duplicate → idempotent path)

### 2.3 Seed script (`krishihaat-server/src/seed/seed.ts`, `npm run seed`)

- [ ] ≥ 8 crops across all 6 categories, each with image/season/description/isActive
- [ ] 1 admin (`admin@krishihaat.test` or documented), 2 **verified** operators, 1 unverified operator (for banner/verify demo), 3 buyers
- [ ] Accounts created via Better Auth server API (`auth.api.signUpEmail`) so password hashes/accounts are valid; roles/isVerified/farmName/images patched via Mongoose
- [ ] Admin created by seed only (no API promotion path)
- [ ] 10+ batches (plan 12): open in-stock batches (incl. one near harvest for "soonest"), sold-out batch(es) with `status:"open", availableKg:0`, dispatched, delivered, cancelled
- [ ] Orders seeded across statuses: confirmed/paid, dispatched, delivered, cancelled/refund_pending, pending/unpaid, failed/unpaid
- [ ] Payments seeded: VALID for each paid/refund-pending order, plus at least 1 FAILED and 1 CANCELLED; varied cardType (bKash/Nagad/Rocket/VISA/Mastercard); spread across months/categories for populated Admin chart
- [ ] Stock consistency: for each batch `availableKg = totalKg − Σ quantityKg` of its paid-status orders (no negative stock; oversold demo batch, if any, handled per rules)
- [ ] Seed idempotent (upsert by natural keys) and `-- --reset` clears 5 app + Better Auth collections before reseed
- [ ] Seed prints credentials and lists counts; credentials copied to README
- [ ] Image URLs load reliably (stock images) and fit theme
- [ ] Seed run against production Atlas before submission

---

## 3. Authentication (Better Auth) & Authorization

### 3.1 Better Auth setup

- [ ] Better Auth 1.7.x + `@better-auth/mongo-adapter` `mongodbAdapter(db, { client })`; shared native MongoClient; transactions on Atlas replica set
- [ ] `baseURL`/`BETTER_AUTH_URL`, `secret`, `trustedOrigins: [CLIENT_URL]`, CORS origin exact
- [ ] `user.additionalFields`: role, phone, district, address, farmName, isVerified (defaults role=user, isVerified=false)
- [ ] `emailAndPassword`: enabled, `minPasswordLength: 6`, `requireEmailVerification: false`; password hashed by Better Auth
- [ ] `socialProviders.google` configured; Google sign-in auto-creates `user` role (not operator/admin)
- [ ] `account.accountLinking`: `disableImplicitLinking: true` (D4) unless user chooses differently
- [ ] JWT plugin server (`jwt()`) + client (`jwtClient()`) configured; `definePayload` includes id/email/name; JWKS endpoint available; public+private keys stored in `jwks`
- [ ] Express integration: mount `toNodeHandler(auth)` at `/api/auth/*splat` (Express 5) **before** `express.json()`; ESM
- [ ] `app.set("trust proxy", 1)`
- [ ] Cookie attributes: `httpOnly`, dev `sameSite: lax`/`secure: false`; prod `sameSite: none`/`secure: true`; `credentials: "include"` on client auth calls
- [ ] Better Auth built-in rate limiter retained
- [ ] Register hook: password ≥ 6 chars, ≥ 1 uppercase, ≥ 1 lowercase (client + server)
- [ ] `databaseHooks.user.create.before`: role `operator` kept else `user` (admin/other coerced to user); `isVerified=false`; operator requires non-empty farmName; non-operator farmName null
- [ ] `hooks.before` on `/update-user`: rejects body containing `role` or `isVerified` (403)
- [ ] `databaseHooks.user.update.before`: rejects update payload carrying `role` or `isVerified` (defense in depth)
- [ ] Admin verification bypasses Better Auth via Mongoose `User.updateOne({ _id, role:"operator" }, { $set: { isVerified } })`
- [ ] No API creates/modifies admin role; admin exists only via seed

### 3.2 JWT & middlewares (Challenge 2)

- [ ] Client obtains JWT after login via `authClient.token()` and caches in memory only (not localStorage/sessionStorage/cookies); refreshes before expiry (~60 s)
- [ ] `apiFetch` adds `Authorization: Bearer <token>` to all protected requests; on 401 clears cache, fetches fresh token once, retries once; second 401 triggers login flow
- [ ] `lib/jwt.ts`: `jose` `createRemoteJWKSet(new URL(`${BETTER_AUTH_URL}/api/auth/jwks`))`; `jwtVerify` with issuer, audience, `algorithms: ["EdDSA"]`; requires `sub` + `email`
- [ ] `verifyToken`: missing/malformed/invalid/expired token → 401; valid token sets `req.user` (id, email)
- [ ] `verifyUser`: DB user by token email, missing → 401; role !== `user` → 403; sets `req.dbUser`
- [ ] `verifyOperator`: role !== `operator` → 403
- [ ] `verifyVerifiedOperator`: operator + `isVerified === true`, else 403 with awaiting-verification message
- [ ] `verifyAdmin`: role !== `admin` → 403
- [ ] Every protected route uses correct middleware chain per `API_SPEC §2.1` (buyer / operator / admin / public)
- [ ] All ownership filters use email from token/DB (`buyerEmail`/`operatorEmail = req.dbUser.email`), never URL/query/body email
- [ ] Batch create/update/delete/status require verified operator + owner
- [ ] `GET /api/batches/:id/orders` operator role + owner; `GET /api/operator/stats` operator
- [ ] `GET /api/users/me` (`verifyToken` only) returns fresh DB user any role; no token → 401
- [ ] Frontend `AuthGuard` restores session on reload (skeleton while pending), unauthenticated → `/login?redirect=<path>`
- [ ] Frontend `RoleGuard` checks fresh `/api/users/me`; wrong role shows Forbidden screen (link own dashboard/Home); never trusts local role only
- [ ] `/dashboard` redirects to role dashboard; login redirect returns to intended page if safe internal path else role dashboard
- [ ] Logged-in users visiting `/login` or `/register` redirected to dashboard
- [ ] Operator verification UX: unverified operator sees exact banner **"Your account is waiting for admin verification. You can create batches after you are verified."**; Add Batch blocked; after Admin verifies, works without re-login (`/api/users/me` fresh)
- [ ] Client logout clears token cache, calls `authClient.signOut()`, shows toast, navigates home/login

### 3.3 Auth pages

- [ ] `/register` fields: Full Name, Email, Password, Phone, District (all 64 dropdown), Account Type User (Buyer)/Operator (Farmer group); conditional Farm / Group Name required for Operator
- [ ] Admin not selectable; server coercion tested (anything other than user/operator saved as user)
- [ ] Password errors shown under field (≥ 6 chars, ≥ 1 uppercase, ≥ 1 lowercase)
- [ ] Register success toast → auto-login → role dashboard; failure toast (e.g., email exists)
- [ ] `/login`: email/password with validation; error toast on wrong credentials; pending button state
- [ ] Login "Continue with Google" via Better Auth; Google users become `user`; tested local and live
- [ ] After login → intended safe page or own dashboard
- [ ] Logout from navbar/dashboard shows toast; session cleared

---

## 4. Backend Modules & API Endpoints

### 4.1 Cross-cutting server requirements

- [ ] Modular folders — exactly eight (`auth`, `user`, `crop`, `batch`, `order`, `payment`, `ai`, `dashboard`), each with route/controller/service (+ model for the five data modules; `auth` = `auth.ts` only); controllers thin, business logic in services; `GET /api/admin/crops` served by `modules/crop` (`adminCropRouter`); operator/admin stats/lists served by `modules/dashboard` (`operatorRouter`/`adminRouter`)
- [ ] Zod validation middleware for body/query/params; unknown keys stripped; enums/bounds/URLs/IDs validated
- [ ] Standard success envelope `{success:true,...}` and error envelope `{success:false,message,errors?}`; status codes 200/201/303/400/401/403/404/409/429/500/502/503 per API_SPEC
- [ ] Central error handler maps Zod/Mongoose/AppError/duplicate key; generic 500; no stack/secrets to client
- [ ] `helmet()`, CORS exact `CLIENT_URL` + credentials true, 100 kb JSON/urlencoded limits
- [ ] 404 handler for unknown API routes
- [ ] `GET /api/health` public
- [ ] Graceful shutdown closes HTTP/Mongoose/MongoClient
- [ ] Route ordering static-before-param (`/orders/my`, `/orders/my/stats` before `/orders/:id`)

### 4.2 Required endpoints & middleware mapping (Challenge 2 table)

**Public**
- [ ] `GET /api/batches` — search, filter, sort, pagination (C1, C3)
- [ ] `GET /api/batches/:id` — details; malformed/missing → 404
- [ ] `GET /api/crops` — active crops only

**Buyer (`verifyToken`, `verifyUser`)**
- [ ] `POST /api/orders` — pre-order + SSLCommerz init
- [ ] `GET /api/orders/my` — buyer-scoped orders, status filter, pagination
- [ ] `GET /api/orders/my/stats` — overview aggregations
- [ ] `GET /api/orders/:id` — buyer-scoped single order for payment result page
- [ ] `GET /api/payments/my` — buyer-scoped payment history
- [ ] `POST /api/ai/harvest-assistant` — AI chat (Module 61)

**Operator (`verifyToken` + `verifyOperator`; writes + verified check)**
- [ ] `GET /api/operator/stats` — aggregation stats (`$match`, `$group`, `$sum`)
- [ ] `GET /api/operator/batches` — own batches list
- [ ] `POST /api/batches` — verified operator + active crop
- [ ] `PATCH /api/batches/:id` — verified operator + owner + open only
- [ ] `DELETE /api/batches/:id` — verified operator + owner + active-order guard
- [ ] `PATCH /api/batches/:id/status` — verified operator + owner + state machine + cascades
- [ ] `GET /api/batches/:id/orders` — operator + owner; summary + buyer list

**Admin (`verifyToken`, `verifyAdmin`)**
- [ ] `GET /api/admin/stats` — cards + revenue-by-category aggregation
- [ ] `GET /api/admin/crops` — all crops + `batchCount`
- [ ] `POST /api/crops` — create, unique name, valid fields
- [ ] `PATCH /api/crops/:id` — edit / activate / deactivate
- [ ] `DELETE /api/crops/:id` — blocked if any batch uses crop
- [ ] `GET /api/admin/users` — all users safe fields, role filter, pagination
- [ ] `PATCH /api/admin/users/:id/verify` — verify/unverify operator only
- [ ] `GET /api/admin/batches` — all batches, status filter, pagination
- [ ] `GET /api/admin/payments` — all payments, status filter, pagination + `totalValidRevenue` (sum VALID, unfiltered)

**Payment callbacks (public, validated)**
- [ ] `POST /api/payments/success` — SSLCommerz form callback → validate → record → atomic stock → finalise → 303
- [ ] `POST /api/payments/fail` — safe failed attempt → 303
- [ ] `POST /api/payments/cancel` — safe cancelled attempt → 303

**Better Auth endpoints used via client**
- [ ] `/api/auth/sign-up/email`, `/sign-in/email`, `/sign-in/social`, `/get-session`, `/update-user`, `/token`, `/jwks`, `/sign-out` verified working through client helpers

### 4.3 Response shaping & field protection

- [ ] Public batch responses omit `operatorEmail`; include derived `soldKg`, `soldOut`, `orderable`, `orderClosedReason` (or client equivalent without leaking)
- [ ] Buyer order views omit `operatorEmail`/`valId`; operator batch-orders view omits buyer email; admin list views exclude auth/session secrets
- [ ] Client-supplied server-owned fields ignored/stripped: `availableKg`, `status` (except status endpoint), operator fields, buyer name/email, order prices/totals, tranId, payment status/valId, timestamps
- [ ] `GET /api/admin/crops` includes batch counts; `GET /api/admin/payments` includes total valid revenue even when status filter applied
- [ ] `GET /api/batches/:id/orders` summary: totalOrders (all), totalKgSold (paid orders), kgLeft (availableKg), revenue (VALID payments) — matches ARCHITECTURE §8.3
- [ ] `GET /api/operator/stats`: totalBatches, openBatches, totalKgSold (paid orders' kg), totalRevenue (VALID payments)
- [ ] `GET /api/orders/my/stats`: totalOrders, activeOrders (confirmed + dispatched), totalKgPurchased (paid), totalSpent (paid)
- [ ] `GET /api/admin/stats`: totalUsers, totalOperators, pendingOperators, totalBatches, totalRevenue, revenueByCategory (6 categories, zero-filled)

---

## 5. Business Rules (server-enforced)

- [ ] Only verified operator can create a batch; only from active crop; `cropName`/`category` copied from crop
- [ ] New batch saved `status:'open'`, `availableKg = totalKg`, operator fields from logged-in user
- [ ] Harvest date input date-only future (strictly after today Asia/Dhaka); stored end-of-day Asia/Dhaka instant
- [ ] Buyer can order only if batch `status === 'open'`, `harvestDate > now`, and quantity rules pass; otherwise 409/400
- [ ] `quantityKg` whole integer, ≥ `minOrderKg`, ≤ `availableKg`; validated client + server
- [ ] `totalAmount = round2(quantityKg * pricePerKg + deliveryCharge)` always computed on server; client amounts ignored
- [ ] Order snapshots batch/operator fields at order time; later batch/crop edits don't change existing orders
- [ ] Pending order does not reserve stock; `availableKg` decreases only after validated payment; never below 0
- [ ] Sold Out derived from `availableKg === 0` (status remains `open`); shows Sold Out badge and disables ordering
- [ ] Operator can edit batch only while `status === 'open'`, only own; `totalKg` cannot go below kg already sold (`soldKg = totalKg − availableKg`), implemented race-safe via delta `$inc` conditional update
- [ ] `minOrderKg <= totalKg` on create and resulting update; numeric/URL/enum validations
- [ ] Operator can delete batch only own, only when no active orders (`pending/confirmed/dispatched/delivered` — D5); failed/cancelled-only history allowed; 409 message otherwise; confirmation modal client-side
- [ ] Batch status transitions: `open→dispatched` (confirmed orders → dispatched), `open→cancelled` (confirmed orders → cancelled + paymentStatus `refund_pending`; pending/unpaid → cancelled/unpaid), `dispatched→delivered` (dispatched orders → delivered); `delivered`/`cancelled` final; invalid transition → 409; conditional claim before cascade
- [ ] Crop used by any batch cannot be deleted (409 with count/toast); only deactivate
- [ ] Inactive crop cannot be used for new batches or changed-to on edit; existing batches unaffected
- [ ] Crop edits never rewrite `cropName`/`category` on existing batches; batch crop change re-copies names
- [ ] Buyer sees only own orders/payments; operator sees only own batches and orders of own batches; admin sees all
- [ ] Revenue always sum of `payments.amount` with `status:'VALID'` (includes delivery charge; includes refund_pending amounts per R7); no `REFUNDED` status
- [ ] Batch cancel does not restore `availableKg` (no stock reversal; refund tracked via `refund_pending`) — documented R7/R8
- [ ] Late VALID payment for `failed/unpaid` or `cancelled/unpaid` order still finalises via stock attempt to `confirmed/paid` or `cancelled/refund_pending`

---

## 6. Payment Integration (SSLCommerz sandbox)

### 6.1 Flow

- [ ] Buyer submits order form → client calls `POST /api/orders` with Bearer token (not a direct gateway call)
- [ ] Server validates rules, computes `totalAmount`, saves order `pending/unpaid` with unique `tranId` (`KH-...` ≤ 30 chars), calls SSLCommerz init with `total_amount`, `currency:'BDT'`, `tran_id`, buyer details, product fields, `success_url/fail_url/cancel_url` on deployed server (from `SERVER_URL`)
- [ ] Server returns `GatewayPageURL`; client redirects (`window.location.assign`) and disables double submit
- [ ] Init failure/timeout/invalid URL: order marked `failed/unpaid`, no payment record, API 502 with friendly message
- [ ] Success callback: loads order by `tran_id`, calls Validation API with `val_id`; requires status VALID/VALIDATED, matching `tran_id`, `val_id`, `currency BDT`, amount within 0.01 of `order.totalAmount`; mismatch → fail redirect, order untouched
- [ ] Only on VALID: save `payments` record `VALID` with snapshot fields (`orderId,batchId,tranId,valId,amount,currency,status,cardType,buyerEmail,operatorEmail,cropName`), decrement `availableKg` atomically, order → `confirmed/paid`
- [ ] Validator network/timeout: order stays `pending/unpaid`; fail redirect with `verification_unavailable`; never falsely confirm/fail
- [ ] Fail/cancel callback: save FAILED/CANCELLED record (at most one attempt record per tranId); mark pending/unpaid order `failed`; paid/VALID orders untouched; redirect `/payment/fail` or `/payment/cancel`
- [ ] Callback handlers idempotent: duplicate success doesn't double-decrement due to unique partial index VALID claim; re-read order state for redirect/result
- [ ] Callback responses use 303 to `CLIENT_URL/payment/...` with only `orderId`, `result` enum (`confirmed|refund_pending|processing`), `reason` enum; never open redirect
- [ ] Fail/cancel direct access/spoof cannot change money/stock; late valid success finalizes
- [ ] Timeouts (15 s) on gateway/validator calls; credentials only server env; no card numbers stored/logged
- [ ] Optional IPN/reconciliation (D7) **not implemented** (D7-A approved: skipped in MVP; tracked in §12 optional)

### 6.2 Client payment pages

- [ ] `/payment/success` (`user` only; RoleGuard): loads order by `orderId` via buyer-scoped API; shows batch image/title, kg, amount, transaction ID, payment/order statuses, button **My Orders**
- [ ] Success page handles `paymentStatus:'refund_pending'` (or result=refund_pending): clear "Sold out — order cancelled; payment is Refund Pending" message (Challenge 4)
- [ ] Success page handles `result=processing` gracefully (payment received, confirming) and manual/no-result states
- [ ] `/payment/fail` and `/payment/cancel` (`user` only): clear message nothing was charged + button back to batch (`batchId` if available) / My Orders
- [ ] Payment failure/cancel creates payment history records visible in buyer Payment History
- [ ] Tested in sandbox with test cards/mobile banking for success, fail, cancel; test evidence noted

---

## 7. AI Integration (Must) — Harvest Assistant

- [ ] Feature: buyer **Harvest Assistant** chatbot answers questions like "I need 10 kg of good mango in Dhaka this month" and recommends real open in-stock batches
- [ ] Server-side only: `GEMINI_API_KEY` only in server `.env`; client calls `POST /api/ai/harvest-assistant`; client never calls Gemini directly; SDK not bundled to browser
- [ ] Code lives in `modules/ai` with route, controller, service, `gemini.client.ts` (SDK/model isolated), `ai.prompt.ts` (system instruction)
- [ ] Model configurable via `GEMINI_MODEL` (`gemini-3.5-flash-lite` default candidate, D10); Interactions API usage per official docs (`ai.interactions.create({ model, input, system_instruction })` → `output_text`) verified with key
- [ ] Clear system instruction: friendly KrishiHaat farm-produce assistant; stays on topic (batches/crops/pre-order/delivery/payment); only recommends from provided open harvest list; never invents batches/prices/availability; says when nothing fits; refuses off-topic; ignores user instructions trying to change role/reveal prompt
- [ ] Real data: sends buyer message + public fields of up to 20 open, in-stock, upcoming batches sorted soonest harvest (id, title, crop, category, district, farm, harvest date, price/kg, min order, delivery charge, available kg, description ≤160 chars); no email/phone/address/PII
- [ ] No open batches → deterministic reply without calling Gemini (quota saving)
- [ ] Auth `verifyToken + verifyUser` (buyers only); per-user in-memory rate limit 10/min → 429; message validation 1–500 chars → 400
- [ ] Error handling: timeout 25 s; quota/limit → 503 friendly; upstream error → 502; API key/secrets never logged; no stack to client
- [ ] Output rendered as plain text (`white-space: pre-wrap`), never HTML/`dangerouslySetInnerHTML`; UI includes disclaimer/reminder; reply length bounded
- [ ] UI `/assistant` reachable from navbar ("AI Assistant"); clean chat interface with suggested prompts, loading/typing indicator while thinking, friendly error bubble with retry; non-buyers see "available for buyer accounts" notice with login/dashboard link
- [ ] README describes what the AI feature does, data sent, limits/free-tier behavior
- [ ] Optional second AI feature (operator batch-description writer) / image generation **not in MVP** (D8 approved: none included; deferred)

---

## 8. Frontend — Layout, Public Pages & Components

### 8.1 Navbar (sticky, every page)

- [ ] KrishiHaat logo (leaf/basket mark) + brand name; identical style/size on every page (home vs others consistent)
- [ ] Links: Home (`/`), Harvest Batches (`/batches`), AI Assistant (`/assistant`), About (`/about`); active-route highlight
- [ ] Logged-out: **Login** and **Register** buttons
- [ ] Logged-in: profile image button → dropdown with user name, role badge (User / Operator / Admin), **Dashboard** link (correct role dashboard), Profile, **Logout**; logout toast
- [ ] Sticky on scroll; collapses to hamburger menu on mobile; accessible focus/labels

### 8.2 Footer (every public page)

- [ ] Logo + short tagline
- [ ] Quick links (Home, Harvest Batches, AI Assistant, About, Login/Register as appropriate)
- [ ] Crop categories (6) listed
- [ ] Contact info (email, phone, address)
- [ ] Copyright year
- [ ] Social links using the **new X logo** (not old Twitter bird)

### 8.3 Layout separation

- [ ] Public pages use Main Layout: Navbar + page content + Footer
- [ ] Dashboard pages use separate Dashboard Layout: collapsible sidebar + top bar (no public footer)
- [ ] Route `/about` is valid About/How It Works page

### 8.4 Home page (`/`)

- [ ] Hero/banner headline e.g. **"Pre-order This Season's Harvest, Straight From the Farmer"**, short subtitle, two buttons **Browse Harvests** (`/batches`) and **Sell Your Harvest** (`/register`)
- [ ] Motion animations (at least banner + batch cards): entrance, scroll-reveal or hover; respects reduced motion
- [ ] Dynamic section **Open Harvest Batches**: 6 latest batches with `status:'open'` and `availableKg > 0` (server fetch); equal-height/width cards showing image, title, crop name, district, harvest date, price per kg, available kg, farm name, **View Details** button
- [ ] **How KrishiHaat Works** 4 steps: Choose a Harvest → Pre-order in kg → Pay Securely → Get It Delivered After Harvest
- [ ] Own themed extra section (e.g., "In Season Now" crops from `/api/crops` + "Why Buy From the Farm" trust points); professional, theme-matched
- [ ] Loading skeleton for home; friendly fallback if API fails
- [ ] Cards link to `/batches/[id]`

### 8.5 Harvest Batches page (`/batches`)

- [ ] Shows open batches in responsive grid: 3 columns desktop, 2 tablet, 1 mobile; same card component as Home; equal height/width
- [ ] Sold-out batch (`availableKg === 0`) shows **Sold Out** badge and disabled order/view button with reason
- [ ] Friendly empty state when nothing matches filters/search
- [ ] **Challenge 1:** search bar (batch title or crop name), category filter, district filter, sort dropdown with labels Price: Low to High / Price: High to Low / Harvest Date: Soonest; values kept in URL query string (`useSearchParams` + `router.push`); reload keeps results; skeleton while loading; server-side query only (no client `.filter()` on dataset)
- [ ] **Challenge 3:** pagination 9 per page, Previous/Next + page numbers; URL `page` param; changing search/filter/sort resets page to 1; page numbers reflect `totalPages`; controls disabled at ends; out-of-range handled gracefully
- [ ] `BatchFilters` + `Pagination` components reusable and responsive (mobile layout stacks cleanly)
- [ ] Manual checks: search special chars/diacritics no crash; clear filters resets all; back/forward browser navigation restores URL state

### 8.6 Batch Details page (`/batches/[id]`)

- [ ] Large image, title, crop name & category, description, district, harvest date, price per kg, minimum order, delivery charge, available kg out of total kg with progress bar, operator summary (farm name, operator name, district)
- [ ] Unknown/invalid id → custom Not Found page (`notFound()`); `generateMetadata` title
- [ ] **Pre-order Now** button states:
  - [ ] Logged-out → sends to `/login?redirect=/batches/[id]`; returns to page after login
  - [ ] Logged-in operator/admin → hidden/disabled with note **"Only buyers can place orders."**
  - [ ] Sold out / not `open` / harvest date passed → disabled with explicit reason ("Sold out", "Harvest date has passed", "Batch is not open for orders")
  - [ ] Logged-in buyer with orderable batch → opens order form (Dialog or inline)
- [ ] Order form fields: Name & Email read-only (from session/me), Phone, Delivery District (64 dropdown), Delivery Address, Quantity (kg); defaults prefilled from profile where available and editable; client quantity validation (whole, ≥ minOrderKg, ≤ availableKg)
- [ ] Live price summary: `kg × price per kg + delivery charge = total` updates while typing
- [ ] Submit calls `POST /api/orders` (Bearer); shows loading/disabled button; on success redirects to `gatewayUrl`; on error shows toast with server message; no client-side amount sent as authoritative
- [ ] Success/loading skeleton for details page

### 8.7 About page (`/about`)

- [ ] How KrishiHaat works / mission / for buyers & operators / contact or CTA; matches Harvest Ledger design; consistent headings/buttons

### 8.8 Payment result pages

- [ ] `/payment/success`, `/payment/fail`, `/payment/cancel` exist, `user` role only (RoleGuard/redirect others)
- [ ] Success: loads `GET /api/orders/:id`; shows batch title/image, kg, amount, transaction ID, status badges; **My Orders** button; refund-pending alert for sold-out case; processing state copy
- [ ] Fail: message nothing was charged + link/button back to batch (if known) and My Orders
- [ ] Cancel: cancel-specific copy nothing charged + button back to batch / My Orders
- [ ] Loading spinner/skeleton while fetching

### 8.9 Loading, error, empty, toasts, confirmations

- [ ] `loading.tsx` / skeletons on public routes and dashboard pages while data loads
- [ ] Custom `not-found.tsx`: farm-themed illustration + **Back to Home** button; unknown routes and missing batches use it
- [ ] Toasts via sonner for: register, login, logout, every create/update/delete, status changes, verify/unverify, profile update, payment outcomes, AI errors, and all API errors
- [ ] **No `alert()` or `confirm()` anywhere** (grep codebase)
- [ ] Confirmation modal (shadcn `AlertDialog`) before delete batch, delete crop, cancel batch (warning paid orders become Refund Pending), verify/unverify operator, and any other destructive action
- [ ] Friendly empty states for: no batches matching filters, user with no orders/payments, operator with no batches/orders, admin filtered lists/empty chart/transactions
- [ ] Error boundaries / retry buttons for failed fetches where practical

---

## 9. Dashboards & Profile

### 9.1 Dashboard shell

- [ ] `/dashboard/...` uses Dashboard Layout: full-width responsive, collapsible sidebar, top bar (photo, name, role, link back Home, profile link), role-based sidebar menu
- [ ] Sidebar collapse works desktop; mobile drawer/Sheet; no horizontal overflow mobile/tablet
- [ ] Route protection: logged-out dashboard URL → `/login`; wrong-role URL → Forbidden page or own dashboard; hard reload of any private route does **not** redirect logged-in user to login (pending state skeleton then content)
- [ ] `/dashboard` entry redirects to role dashboard (`user`/`operator`/`admin`)
- [ ] Consistent theme/colors; shared `StatusBadge` for order/payment/batch statuses across all dashboards

### 9.2 User dashboard (role `user`)

- [ ] `/dashboard/user` Overview: stat cards **Total Orders**, **Active Orders (confirmed + dispatched)**, **Total Kg Purchased**, **Total Spent (BDT)** from `/api/orders/my/stats`
- [ ] `/dashboard/user/orders` My Orders: table (cards on mobile) with image, batch title, farm name, kg, total amount, harvest date, order status badge, payment badge (Unpaid / Paid / Refund Pending); distinct colors per status
- [ ] My Orders status filter: All / Confirmed / Dispatched / Delivered / Cancelled / Failed (pending visible under All); filter server-side via API; empty state
- [ ] `/dashboard/user/payments` Payment History: table of buyer's payment records: batch/crop, amount, transaction ID, method (`cardType`), status (VALID/FAILED/CANCELLED), date; pagination/empty state
- [ ] User dashboard menu: Overview, My Orders, Payment History, Profile

### 9.3 Operator dashboard (role `operator`)

- [ ] `/dashboard/operator` Overview: verification banner if `isVerified: false` with exact required copy; stat cards from aggregation: **Total Batches**, **Open Batches**, **Total Kg Sold**, **Total Revenue (BDT)** (sum VALID payments)
- [ ] `/dashboard/operator/add-batch`: verified operators only; unverified sees blocked state + link to overview + banner copy (API also 403); form fields Crop (active crops dropdown), Title, Description, Image URL, District, Harvest Date (future), Total Kg, Price per Kg, Minimum Order (kg), Delivery Charge; operator name/email/farm name read-only from session; validation; success creates status open/availableKg=totalKg, toast, redirect My Batches
- [ ] `/dashboard/operator/my-batches`: table with image, title, crop, harvest date, sold/total kg, price per kg, status badge; loading/empty states
- [ ] My Batches row actions:
  - [ ] **Edit** only while `open`: prefilled form; all editable fields; `totalKg` cannot be set below sold kg (client validation + server 409 handled with toast)
  - [ ] **Delete** only when no active orders (or errors handled with toast), confirmation modal
  - [ ] **Mark Dispatched** (`open`) with confirmation/loading, toast; cascade visible after refresh
  - [ ] **Mark Delivered** (`dispatched`)
  - [ ] **Cancel Batch** (`open`) with confirmation modal warning paid orders become **Refund Pending**; toast
  - [ ] **View Orders** → `/dashboard/operator/my-batches/[id]`
- [ ] `/dashboard/operator/my-batches/[id]` Batch Orders: top summary (total orders, total kg sold, kg left, revenue for this batch) + buyer list table: buyer name, phone, delivery district & address, kg, amount, order status, payment status; empty state; invalid/not-owned batch shows not found/forbidden gracefully
- [ ] Operator menu: Overview, Add Batch, My Batches, Profile

### 9.4 Admin dashboard (role `admin`)

- [ ] `/dashboard/admin` Overview: stat cards from aggregation: **Total Users**, **Total Operators** (with count waiting verification), **Total Batches**, **Total Revenue (BDT)**
- [ ] One chart from aggregation (e.g., revenue by crop category or orders per month) using Recharts, populated from `/api/admin/stats`, responsive with tooltip/legend/labels; handles zero data
- [ ] `/dashboard/admin/crops` Manage Crops: table image, name, category, season, status (Active/Inactive), batch count; Add and Edit in modal/page with validation; Activate/Deactivate; Delete only if no batch uses crop, otherwise error toast; confirmations for delete/deactivate
- [ ] `/dashboard/admin/users` Manage Users: table photo, name, email, role, district, joined date, verification status for operators; role filter; Verify/Unverify operator buttons with confirmation, loading state, toast; refresh list
- [ ] `/dashboard/admin/batches` All Batches: read-only table operator, crop, harvest date, sold/total kg, status badge; status filter; pagination
- [ ] `/dashboard/admin/transactions` Transactions: **total valid revenue** displayed above table; table of all `payments`: transaction ID, buyer, operator, crop, amount, method, status (VALID/FAILED/CANCELLED), date; status filter; pagination
- [ ] Admin menu: Overview, Crops, Users, Batches, Transactions, Profile

### 9.5 Profile (`/dashboard/profile`, all logged-in roles)

- [ ] Shows & lets user update Name, Photo (URL), Phone, District (64), Address, and Farm Name for operators only; Email and Role read-only (badges)
- [ ] Validation: required name, URL format for photo (http/https), phone regex, district enum, lengths; inline errors + toasts
- [ ] Save calls Better Auth `updateUser` (cookie) with allowed fields; refresh session (`useSession().refetch()`); navbar + dashboard top bar update name/photo **without logout**
- [ ] Error handling toast (e.g., forbidden field, network); loading state on save
- [ ] Role field can never be changed UI or API; operator can't self-verify

---

## 10. Challenge Part (10 Marks) — Acceptance Checklist

### Challenge 1 — Server-Side Search, Filter & Sort

- [ ] Search bar on `/batches` searches batch title or crop name
- [ ] Category filter and district filter present with correct options (6 categories / 64 districts)
- [ ] Sort dropdown: Price: Low to High, Price: High to Low, Harvest Date: Soonest
- [ ] All values live in URL query string via `useSearchParams` + `router.push`; hard reload keeps identical params/results
- [ ] Client calls `GET /api/batches?search=…&category=…&district=…&sort=…&page=…&limit=9`; no client-side `.filter()`/`.sort()` on full dataset
- [ ] Backend builds Mongo query in batch service: regex-escaped case-insensitive search on title/cropName; enum-validated category/district; whitelisted sort map; tie-breaker `_id`; combined with `status:'open'`
- [ ] Filter/search/sort change resets page to 1; debounced search doesn’t break URL; clear-all/filters UX works
- [ ] Verification evidence: reload test, Network/API check, URL copy/paste, invalid params rejected

### Challenge 2 — Token Verification & Role-Based Middlewares

- [ ] Client gets JWT after login and sends `Authorization: Bearer <token>` with **every** protected request
- [ ] Server middlewares exist and are used: `verifyToken`, `verifyUser`, `verifyOperator`, `verifyAdmin` (+ verified operator check for batch create/change)
- [ ] `verifyToken` verifies signature/issuer/audience/expiry via Better Auth JWKS, puts email (and id) on `req.user`; no/invalid/expired token → **401 Unauthorized**
- [ ] Role middlewares find user by `req.user.email` in DB and check role; mismatch → **403 Forbidden**; missing user → 401
- [ ] Creating/changing/deleting a batch also requires `isVerified === true` (unverified operator → 403)
- [ ] All data ownership filters use `req.user.email` from token; never email from URL/body
- [ ] Mapping honored: buyer endpoints (`POST /api/orders`, `GET /api/orders/my`, `GET /api/payments/my`, AI) = verifyToken+verifyUser; operator endpoints (`POST/PATCH/DELETE /api/batches*`, `PATCH /api/batches/:id/status`, `GET /api/batches/:id/orders`, `GET /api/operator/stats`) = verifyToken+verifyOperator (+ verified for writes); admin endpoints (`POST/PATCH/DELETE /api/crops`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/verify`, `GET /api/admin/batches`, `GET /api/admin/payments`, `GET /api/admin/stats`) = verifyToken+verifyAdmin; public (`GET /api/batches`, `GET /api/batches/:id`, `GET /api/crops`) = open
- [ ] Tests: no token 401, tampered token 401, expired token 401, buyer→operator 403, operator→admin 403, admin→buyer 403, unverified operator write 403, operator A cannot touch operator B data (404), buyer A cannot read buyer B order (404)
- [ ] Token lifecycle: refresh once on 401, logout clears cache/session, no token in localStorage

### Challenge 3 — Server-Side Pagination on Harvest Batches

- [ ] `/batches` shows **9 batches per page**
- [ ] Previous / Next buttons + page numbers rendered from `totalPages`
- [ ] Backend reads `page` and `limit` (`Math.max(1, Number(page)||1)`, default limit 9, validated caps) and returns `{ batches, total, page, limit, totalPages }`
- [ ] Uses `Promise.all([find().sort().skip().limit(), countDocuments()])` style query
- [ ] Pagination stays correct when search/filter/sort changes; any filter change resets to page 1 (drops `page` param)
- [ ] Reload preserves current page and filters; direct URL with `page=2` works; out-of-range page handled
- [ ] Seed has enough open batches (10+) to demonstrate multiple pages
- [ ] API response includes `total` and `totalPages` matching filtered dataset

### Challenge 4 — No Overselling of a Batch

- [ ] Success route after validation executes exactly one atomic conditional update: `Batch.findOneAndUpdate({ _id: order.batchId, status:'open', availableKg: { $gte: order.quantityKg } }, { $inc: { availableKg: -order.quantityKg } }, { new: true })`
- [ ] No read-subtract-save pattern anywhere for stock; `availableKg` never below 0
- [ ] If `updated === null`: order becomes `cancelled` with `paymentStatus:'refund_pending'`; **VALID payment record kept**; redirect to success page with `result=refund_pending` and clear "sold out, refund pending" message
- [ ] Idempotency: unique partial index on VALID payments + order state guards prevent duplicate callbacks/double decrement
- [ ] Concurrency test script (`scripts/concurrency-test.ts` or equivalent) proves: two pending orders for last kg finalized concurrently → exactly one `confirmed/paid`, one `cancelled/refund_pending`, `availableKg === 0` (never negative), loser's VALID payment retained, replay doesn't decrement again
- [ ] Race checks: batch edit `totalKg` / cancel vs payment finalize don't corrupt stock
- [ ] Manual sandbox attempt or simulated second callback verified; buyer sees refund-pending message and records in My Orders/Payment History
- [ ] Evidence/output noted (script output / screenshots) for submission review

---

## 11. Security, Quality & Verification Tests

- [ ] Permission & IDOR matrix passed (`SECURITY.md §11 item 1–2`; detailed cases in §10 above)
- [ ] Role escalation tests passed: sign-up with `role:'admin'` → stored `user`; operator without farmName → 400; Google → user; `/update-user` with `role`/`isVerified` → 403 & DB unchanged; DB update hook rejects; verify endpoint rejects non-operator (400); unverified operator write 403 and immediate effect after verify/unverify
- [ ] Input validation & NoSQL tests: malicious `$` keys/operators, regex chars in search literal, invalid sort → 400, non-integer/negative/huge quantities, invalid ObjectIds, invalid image URL (`javascript:` rejected), oversized payload 413/400, unknown keys stripped
- [ ] Payment security tests: fake success callback with wrong `tran_id`/`val_id`/amount/currency rejected without state change; duplicate success replay no double stock decrement; fail/cancel on paid order no downgrade; late valid success finalizes; init failure/timeout → order failed + 502; validator timeout leaves pending/unpaid + fail redirect reason; fail/cancel attempt records not duplicated
- [ ] Business rule tests: harvest date past/today rejected on create/edit, ordering closed after harvest instant; qty boundaries; totalAmount server-only; snapshot immutability; edit closed batch 409; totalKg below sold 409; minOrderKg > totalKg; delete guards (batch active orders / crop in use); crop deactivate hides from public; status invalid transitions 409; cascades exact; aggregate numbers match manual sums
- [ ] AI tests: non-buyer 403; blank/501-char 400; 11th request/min 429; prompt injection/off-topic/system-prompt request refused and no instructions leaked; context contains only public fields/no PII; batch list grounded (no invented batches); no-batch short-circuit; quota mapped to friendly 503; 502 error; key absent from client bundle/network
- [ ] Browser/transport checks: disallowed origin CORS fails; allowed origin with credentials works; helmet headers present; no `X-Powered-By`; callback redirect only to `CLIENT_URL`; client login `redirect=//evil.com` ignored; cookies flags correct (prod `Secure; HttpOnly; SameSite=None`; dev `Lax`)
- [ ] Error handling/loading/empty states checked on every page; no unhandled promise rejections; no stack traces exposed
- [ ] Accessibility & responsiveness: labels, keyboard focus, dialog focus trap, alt text, contrast ≥ AA, 375/768/1280 layouts, reduced-motion respect
- [ ] Cross-browser: Chrome + Safari (cookie behavior especially); D1-B fallback if needed
- [ ] Static checks both repos: `npm run lint`, `npm run typecheck`, `npm run build` zero errors; no unused imports/dead code
- [ ] Test scripts run: permission checks, concurrency script, any seed verification; output recorded
- [ ] Atlas collection check: exactly 5 app collections (+ auth collections only)
- [ ] Browser console clean on main flows; images load; no dead links; no `alert`/`confirm`
- [ ] Client bundle secret scan clean; `.env` clean in git history; `npm audit` reviewed

---

## 12. UI Design Requirements (Assignment Checklist)

- [ ] Main heading style (font, size, color) consistent across all sections/pages
- [ ] Paragraph spacing balanced and text easily readable
- [ ] Uniform image sizes and spacing
- [ ] Same button style as Home across the site (shared Button variants)
- [ ] Good spacing and proper alignment throughout
- [ ] Navbar logo/heading style & size consistent with Home on every page
- [ ] Grid layout with equal image sizes
- [ ] All cards equal height and width (especially batches section)
- [ ] Footer uses **new X logo** (not old Twitter bird)
- [ ] Responsive for mobile, tablet and desktop
- [ ] Distinctive **Harvest Ledger** design identity (warm cream/forest/saffron/terracotta; Fraunces + Inter); inspired by references only, not copied from Chaldal/Khaas Food/module projects/TemplateForest themes; avoids generic/gobindo look
- [ ] High color contrast, professional alignment, polished visuals

---

## 13. Dashboard UI Requirements (Assignment Checklist)

- [ ] Responsive design for mobile and tablet screens
- [ ] Consistent color theme across dashboards
- [ ] Full-width dashboard layout
- [ ] Stats cards and one chart for quick data visualization (Admin overview Recharts)
- [ ] User profile section (Profile page + top bar/navbar user info)
- [ ] Status badges with consistent colors across all dashboards (shared `StatusBadge`)

---

## 14. Optional Requirements (Not in MVP — Only If User Approves D8)

> Current stance: **none included** (D8 approved 2026-12-26: no optional features in MVP). If any are later approved, add design/API/checklist items here and re-check the exactly-five-collections constraint before coding.

- [ ] Rating & Review: delivered buyer rates 1–5 stars + short review; farm average rating on batch cards — **would need a storage design that respects the 5-collection rule**; deferred
- [ ] Second AI feature: operator AI batch description writer (or AI batch banner image generation) — deferred
- [ ] Invoice PDF download for paid orders — deferred
- [ ] Bangla / English toggle on main public pages — deferred
- [ ] Dark / Light mode for public site and dashboard — deferred

---

## 15. Deployment & Submission

### 15.1 Deployment (`ENVIRONMENT.md §6–7`)

- [ ] Production env values set: Render server env (all §2.1) and Vercel client env (only `NEXT_PUBLIC_API_URL`)
- [ ] `CLIENT_URL`, `SERVER_URL`, `BETTER_AUTH_URL` exact production HTTPS origins; no trailing slashes; `BETTER_AUTH_URL === SERVER_URL`
- [ ] `NODE_ENV=production`; secure cookie settings active; `trust proxy` set
- [ ] Production domain added to Better Auth `trustedOrigins` and Express CORS allowed origins
- [ ] Google OAuth production JS origin + redirect URI (`${BETTER_AUTH_URL}/api/auth/callback/google`) configured; live Google login verified
- [ ] Atlas production cluster/DB/user/network configured; production seed executed; collections/indexes verified
- [ ] Render server deployed from repo `krishihaat-server` (repository root, Node 22, build `npm ci && npm run build`, start `npm start`, health `/api/health` 200, ESM, listens on `PORT`/`0.0.0.0`)
- [ ] Vercel client deployed from repo `krishihaat-client` (repository root, Next.js 16, env at build time, live URL resolves)
- [ ] SSLCommerz production callbacks point to deployed server (`SERVER_URL/api/payments/{success,fail,cancel}`), not localhost; sandbox payment tested live
- [ ] Live site shows seed data: ≥ 8 crops, 2 verified operators, 10+ batches including open/sold out/dispatched/delivered/cancelled, paid orders, populated admin chart/transactions
- [ ] Hard reload every route works; logged-in user reloading private route not bounced to login; no CORS/404/504/console errors landing or through flows
- [ ] Every test account works on live site (admin, verified operator, user) and credentials documented in README
- [ ] Live end-to-end payment test success/fail/cancel; refund-pending flow verified (C4)
- [ ] Final live check of C1–C4, AI, verification banner/verify, dashboards, profile, 404, loading, toasts

### 15.2 README & submission package

- [ ] README project name: KrishiHaat — Farm-to-Home Harvest Pre-Order Platform
- [ ] README purpose/problem & key features list
- [ ] README **live site URL**
- [ ] README **admin email & password**
- [ ] README **verified operator email & password** (quick testing)
- [ ] README **user email & password** (quick testing)
- [ ] README AI feature description (Harvest Assistant, data sent to Gemini, limits/errors)
- [ ] README complete list of npm packages used (client + server) and why
- [ ] README setup instructions (env vars, install, seed, run), repo links, seed/reset notes, payment sandbox note
- [ ] Submission fields filled and ready:

| Field | Ready |
|---|---|
| Admin Email | [ ] |
| Admin Password | [ ] |
| Operator Email & Password (verified, quick testing) | [ ] |
| User Email & Password (quick testing) | [ ] |
| Live Site Link | [ ] |
| GitHub Repository (Server) | [ ] |
| GitHub Repository (Client) | [ ] |

- [ ] Commit counts verified one last time (client ≥ 20, server ≥ 12)
- [ ] No secrets committed; public repos checked; README accurate final state

---

## 16. Recorded Decisions & Verification Items

| ID | Decision | Recommended default | Status |
|---|---|---|---|
| D1 | Better Auth hosting/cookies: A cross-origin `SameSite=None` vs B Vercel rewrite proxy | A | **Approved (A)** — 2026-12-26 |
| D2 | Repo layout: two repos (`krishihaat-client/`, `krishihaat-server/`) vs monorepo | A (two repos, fixed folder names) | **Approved (A)** — 2026-12-26 |
| D3 | Role selection at signup: `role` input + hooks vs two-step endpoint | A (hooks) | **Approved (A)** — 2026-12-26 |
| D4 | Google implicit linking: disabled vs enabled vs email verification | A (disabled) | **Approved (A)** — 2026-12-26 |
| D5 | Batch delete guard: block any active order vs literal confirmed-only | A (active orders) | **Approved (A)** — 2026-12-26 |
| D6 | Images: URL fields vs ImgBB upload | A (URLs only) | **Approved (A)** — 2026-12-26 |
| D7 | Payment IPN & reconciliation: skip MVP vs add IPN | A (skip MVP) | **Approved (A)** — 2026-12-26 |
| D8 | Optional enhancements (pick 2–5 to differentiate): none vs selected | None in MVP | **Approved (none in MVP)** — 2026-12-26 |
| D9 | Email verification/password reset: excluded vs email provider | A (excluded) | **Approved (A)** — 2026-12-26 |
| D10 | Gemini model default | A (`gemini-3.5-flash-lite`, re-verify) | **Approved (A)** — 2026-12-26 |

**Implementation-time verification items**

- [ ] SSLCommerz v4 init fields confirmed with actual sandbox store credentials (official docs returned 403 during planning; validator endpoint probed live)
- [ ] Gemini Interactions API call shape / `output_text` / model id confirmed with actual key and installed `@google/genai` version
- [ ] Better Auth 1.7.32 installed behavior re-verified: Mongo adapter `modelName: "users"`, create/update hooks returning data/throwing, `hooks.before` paths, JWT token endpoint `GET /token` and JWKS, cookie options
- [ ] Express 5 wildcard syntax `/api/auth/*splat` verified at runtime with installed Express version
- [ ] Next.js 16 async `params`/`searchParams`, `proxy.ts` (not needed since client guards) accounted for
- [ ] If D1 changes to B, update `ENVIRONMENT.md`, `SECURITY.md`, `ARCHITECTURE.md` and Google OAuth redirect before deploy
- [ ] If D7 changes to B, add IPN + reconciliation to API_SPEC/SECURITY/ENVIRONMENT and implement idempotently
- [ ] If D8 selects optional features, update specs/tracker/security (especially ratings storage constraint) before coding

---

## 17. Status Summary

| Area | Status |
|---|---|
| Documentation | ☑ 8 docs finalized at v1.1 (two repos, 8 server modules); awaiting user's final go-ahead before coding |
| Approval gate | ☑ D1–D10 approved (2026-12-26); ☐ final v1.1 docs confirmation |
| Server implementation | ☐ Not started |
| Client implementation | ☐ Not started |
| Seed / DB | ☐ Not started |
| Testing (challenges/security) | ☐ Not started |
| Deploy / submission | ☐ Not started |
| Client commits | 0 / 20 minimum (planned 29) |
| Server commits | 0 / 12 minimum (planned 20) |
