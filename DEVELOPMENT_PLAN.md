# KrishiHaat — Development Plan

> **Version:** 1.1 (Approved 2026-12-26) · **Date:** 2026-12-26
> **Status:** Planning only. Decisions D1–D10 are approved (2026-12-26, `ARCHITECTURE.md §14.2`). **No application code has been written — implementation starts after final approval of this documentation set.**
> **Revision (v1.1):** repositories fixed as `krishihaat-client/` and `krishihaat-server/`; server modules fixed at exactly eight (`auth`, `user`, `crop`, `batch`, `order`, `payment`, `ai`, `dashboard` — the former `operator`/`admin` modules are folded into `dashboard` and `crop`).
> **Companions:** [PROJECT_SPEC](./PROJECT_SPEC.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DATABASE](./DATABASE.md) · [API_SPEC](./API_SPEC.md) · [SECURITY](./SECURITY.md) · [ENVIRONMENT](./ENVIRONMENT.md) · [TASK_TRACKER](./TASK_TRACKER.md)

---

## 1. Delivery Strategy

Build the **server first**, end-to-end, for two reasons: (1) the assignment's challenge marks live in server-side querying, JWT middlewares, pagination and atomic stock control; (2) the client becomes a contract-driven UI once the API is stable. Then build the client in vertical slices (public → auth/order/payment → dashboards → AI/profile → polish) and finish with challenge verification on the deployed pair.

- **Two repos (D2-A):** `krishihaat-client/` and `krishihaat-server/` (separate Git repositories, both public at submission). This docs workspace has no app code.
- **Estimated effort:** ~9–11 focused development days (70–90 hours) for one developer including deployment and verification. Milestones below can be compressed or split after approval.
- **Commit discipline:** one logical change per commit, conventional prefixes (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`), descriptive messages. Minimums required by the assignment: **≥ 20 meaningful commits in the client repo and ≥ 12 in the server repo**. §8 lists 29 client and 20 server planned commits — all substantive milestones, no filler.
- **Small dependency policy:** only packages in `ARCHITECTURE.md §2`; use native `fetch`, Node scripts and `tsx` instead of extra test/HTTP libraries.
- **Docs are the contract:** if implementation reveals a needed contract change, update the affected `.md` files in the same working session and record the reason before changing code.

### Milestone overview

| Milestone | Outcome | Est. effort | Exit gate |
|---|---|---|---|
| **M0 — Approval & setup** | Docs v1.1 approved; D1–D10 recorded; repos/scaffolds created | 0.5 day | Docs approved; both repos exist with `.gitignore`, `.env.example`, README stub |
| **M1 — Server foundation** | Express 5 pipeline, env validation, Mongo (Mongoose + native client), 5 models, constants, errors, validation | 1 day | Server boots, `/api/health` 200, model indexes init, lint/build/typecheck pass |
| **M2 — Auth & JWT** | Better Auth + Mongo adapter, Google, additional fields, hooks, JWT plugin, `verifyToken`/role middlewares, `/api/users/me` | 1.5 days | Auth flow tests + escalation tests pass (§6.6) |
| **M3 — Crops & batches API** | Crop CRUD (incl. `/api/admin/crops`), batch public query (C1/C3), owner writes, batch orders endpoint, status state machine + cascades | 1.5 days | Postman/curl checks for public filters/pagination, operator ownership, admin crop guard |
| **M4 — Orders & SSLCommerz** | Order creation, init, validated callbacks, idempotency, atomic stock (C4), buyer order/payment endpoints | 2 days | Sandbox success/fail/cancel works; concurrency script proves no oversell; permission matrix for buyer endpoints passes |
| **M5 — Dashboard analytics APIs, AI, seed** | `modules/dashboard` operator/admin stats & lists, admin users/verify/payments, AI module, seed data | 1.5 days | Aggregation numbers match seed; AI replies grounded; seed idempotent + reset |
| **M6 — Client foundation & public pages** | Theme, layouts, Navbar/Footer, shared UI, Home, About, Batches (C1/C3), Batch Details, order form, auth pages, payment result pages | 2.5 days | Public flows work against local API; URL reload keeps filters; mobile/desktop layouts |
| **M7 — Dashboards & profile** | User/Operator/Admin dashboards, profile, AI page, 404/loading/empty states | 2.5 days | All role flows work; aggregations/chart render; verification banner persists/clears correctly |
| **M8 — QA, challenges, security** | Full permission matrix, C4 concurrency, UX/responsive/a11y, toasts, seed visual completeness, README | 1 day | All main/challenge items in `TASK_TRACKER.md` checked; zero known blockers |
| **M9 — Deploy & live verification** | Atlas prod data, Render server, Vercel client, Google OAuth prod, sandbox payment, README credentials/live URL | 1 day | Live checklist in `ENVIRONMENT.md §7` passes; test credentials work on live site |

---

## 2. Workflow & Quality Gates

- **Branches:** work on `main` with short-lived feature branches per phase (or direct commits if solo) — merge only after local checks. At least one final merge commit per phase is meaningful.
- **Every phase gate:** `npm run typecheck`, `npm run lint`, `npm run build` (both apps once scaffolded), server boot + health check, relevant manual/scripted checks from §6, `git status` clean, no secrets staged.
- **No secrets in git:** `.env` / `.env.local` ignored; only `.env.example` committed (`ENVIRONMENT.md §2`).
- **No browser dialogs:** `alert()` / `confirm()` are forbidden (toast + shadcn `AlertDialog`).
- **API contract first:** server routes follow `API_SPEC.md` envelopes and status codes; client `apiClient`/types follow the same field names.
- **Exactly five application collections:** any temptation to add `reviews`, `carts`, `chats`, `notifications` is out of scope (D8 optional features need separate approval and a design that respects the five-collection rule).
- **No optional features in MVP:** rating/review, second AI feature, invoice PDF, Bangla/English toggle, dark mode stay unchecked in `TASK_TRACKER` unless the user selects them (D8).

---

## 3. Phase Details

### Phase M0 — Approval & repository setup (0.5 day)

1. User reviews the 8 docs (v1.1) and confirms the recorded decisions **D1–D10** (`ARCHITECTURE.md §14.2`) plus the fixed layout: repos `krishihaat-client` / `krishihaat-server` and 8 server modules (`auth`, `user`, `crop`, `batch`, `order`, `payment`, `ai`, `dashboard`). Adjust any affected section before coding if the user requests a change.
2. Create two GitHub repos: `krishihaat-client` and `krishihaat-server`. Initialize with `.gitignore` for Node/Next, `.env.example`, and a minimal README stub (final README content at M8–M9).
3. Confirm Node 22, npm, Atlas access, Google OAuth client, SSLCommerz sandbox credentials, Gemini key.
4. Re-verify library versions with `npm view` and install pinned dependencies. Re-verify SSLCommerz v4 init fields using the sandbox store credentials.

**Exit:** decisions logged; credentials available locally; both repos scaffolded.

---

### Phase M1 — Server foundation (1 day)

- Scaffold `krishihaat-server/`: `package.json` (`"type": "module"`, scripts `dev/build/start/seed/seed:reset/typecheck/lint`, explicit `mongodb@^7` alongside `mongoose@9`), `tsconfig.json` (`module: NodeNext`, strict), ESLint config, `.env.example`.
- `src/config/env.ts`: Zod-validated env (§2.1 `ENVIRONMENT.md`), exits with readable missing/invalid names.
- `src/config/db.ts` (Mongoose connect) and `src/config/mongo-client.ts` (shared native `MongoClient` for Better Auth).
- `src/app.ts` middleware order per `ARCHITECTURE §6`: `trust proxy`, `helmet`, `cors` (exact `CLIENT_URL`, credentials), auth mount placeholder, `express.json`/`urlencoded` 100 kb, `/api/health`, routers, 404, central error handler.
- `src/server.ts`: env → DB connect → listen on `PORT`/`0.0.0.0` → graceful shutdown (SIGTERM closes HTTP/Mongoose/MongoClient).
- `src/lib/errors.ts` (`AppError`, `asyncHandler`), `src/lib/constants.ts` (roles, categories, batch/order/payment enums, limits), `src/lib/districts.ts` (the 64 districts, identical to the client list), `src/middlewares/validate.ts` (Zod body/query/params, replace with parsed data), `src/middlewares/error-handler.ts` (Zod, AppError, Mongoose cast/validation/duplicate key 11000, generic 500 logging).
- `src/modules/` folder skeleton for exactly eight modules: `auth/` (`auth.ts` added in M2), `user/`, `crop/`, `batch/`, `order/`, `payment/`, `ai/`, `dashboard/` (no `operator` or `admin` module folders; no extra collections).
- Five Mongoose models exactly per `DATABASE.md`: `User` (`modules/user/user.model.ts`), `Crop`, `Batch`, `Order`, `Payment`; indexes per `DATABASE.md`; `Promise.all([...].init())` on boot/seed.
- `GET /api/health`.
- `src/routes/index.ts` mounts placeholder routers under `/api` as modules are added.

**Exit:** `npm run dev` boots, health works, invalid env fails clearly, build passes.  
**Server commits:** 1–4 (§8).

---

### Phase M2 — Better Auth, roles & JWT (1.5 days)

- Install `better-auth@1.7.32`, `@better-auth/mongo-adapter@1.7.32`, `mongodb@^7` (same driver line as Mongoose 9 / adapter peer), `jose`. `src/modules/auth/auth.ts` (the only file in `modules/auth/`; Better Auth owns `/api/auth/*` and the auth collections, so there are no route/controller/service/model files here):
  - `betterAuth({ baseURL: BETTER_AUTH_URL, secret: BETTER_AUTH_SECRET, database: mongodbAdapter(db, { client }), trustedOrigins: [CLIENT_URL], user: { modelName: "users", additionalFields: {...} }, emailAndPassword: {...minPasswordLength: 6...}, socialProviders: { google: {...} }, account: { accountLinking: { enabled: true, disableImplicitLinking: true } }, advanced: { defaultCookieAttributes: { httpOnly: true, secure: prod, sameSite: prod ? "none" : "lax", path: "/" } }, hooks: { before: createAuthMiddleware(...) }, databaseHooks: { user: { create: { before }, update: { before } } }, plugins: [jwt({ jwt: { definePayload: ({ user }) => ({ id: user.id, email: user.email, name: user.name }) } })] })`.
  - Create hook: sanitize `role` (`operator` kept, everything else → `user`); force `isVerified: false`; operator requires non-empty trimmed `farmName`; non-operator `farmName = null`.
  - Request hook `/sign-up/email`: password policy regex (≥ 6, uppercase, lowercase) → `new APIError("BAD_REQUEST", { message })`.
  - Request hook `/update-user`: if body has own `role` or `isVerified` → `new APIError("FORBIDDEN", { message })`.
  - DB update hook: reject payloads containing `role` or `isVerified` (defense in depth).
- Mount Better Auth **before** body parsers using Express 5 `app.all("/api/auth/*splat", toNodeHandler(auth))` from `better-auth/node`.
- `src/lib/jwt.ts`: `createRemoteJWKSet(new URL(`${BETTER_AUTH_URL}/api/auth/jwks`))`; `verifyAccessToken(token)` with `jwtVerify(..., { issuer: BETTER_AUTH_URL, audience: BETTER_AUTH_URL, algorithms: ["EdDSA"] })`; require `sub` + `email`.
- `src/types/express.d.ts`: `req.user = { id, email }`, `req.dbUser` typed.
- Middlewares: `verify-token.ts` (Bearer parsing, 401), `verify-role.ts` (`verifyUser`, `verifyOperator`, `verifyVerifiedOperator`, `verifyAdmin`; DB lookup by lowercase email; 401 missing user, 403 wrong role/unverified).
- User module: `GET /api/users/me` (verifyToken) returning safe fresh user. `POST /api/auth/update-user` flows through Better Auth (no custom profile endpoint).
- Test locally with curl/REST client:
  1. sign-up buyer → DB `users.role=user`, `isVerified=false`; sign-up operator with farmName → `role=operator`, `isVerified=false`; sign-up with `role:"admin"` → `role=user`; operator without farmName → 400.
  2. password `abcdef` → 400; `Abcdef` → accepted.
  3. sign-in → cookie; `GET /api/auth/token` → JWT; `GET /api/auth/jwks` returns public key only.
  4. `/api/users/me` with Bearer → 200; no token/tampered/expired → 401.
  5. `update-user` with `role`/`isVerified` → 403 and DB unchanged; update name/phone/district/address works.
  6. Google OAuth configured for local redirect URI (can be re-verified fully during client phase; backend callback reachable).

**Exit:** all above pass; hook behaviors match `SECURITY.md §3.2`.  
**Server commits:** 5–7 (+ tests/fixes).

---

### Phase M3 — Crops & batches API (1.5 days)

- **Crop module** (`modules/crop`): model, validation, service, controller, route.
  - Public `GET /api/crops` → active only.
  - Admin `GET /api/admin/crops` (exported as `adminCropRouter` from `crop.route.ts` with `verifyAdmin`; owned by the crop module), `POST/PATCH/DELETE /api/crops` with name uniqueness (case-insensitive; service pre-check + unique collation index), category enum, URL validation, delete guard `Batch.exists({ cropId })`, deactivation.
- **Batch module** (`modules/batch`): model, validation, service, controller, route.
  - `GET /api/batches`: public status `open`; query build (search escaped regex over `title`/`cropName`, `category`, `district`, `inStock`), whitelisted sort map default `harvestDate-asc`, `Promise.all([find/sort/skip/limit, countDocuments])`, response `{ batches, total, page, limit, totalPages }`; public serializer (omit `operatorEmail`, add derived `soldKg/soldOut/orderable/orderClosedReason`).
  - `GET /api/batches/:id`: 404 for malformed or missing; any status; public serializer.
  - `POST /api/batches` (`verifyVerifiedOperator`): validate active crop, harvestDate future in Asia/Dhaka and convert to end-of-day Dhaka instant, numeric rules; copy crop/operator fields; `availableKg = totalKg`, `status = open`.
  - `PATCH /api/batches/:id` (`verifyVerifiedOperator`, owner): open only; partial fields; cropId only if provided and active (re-copy names); `totalKg` delta with conditional `$inc` and `availableKg >= -delta` guard; responses.
  - `DELETE /api/batches/:id` (`verifyVerifiedOperator`, owner): D5 active-order guard; else delete.
  - `PATCH /api/batches/:id/status` (`verifyVerifiedOperator`, owner): state machine `open→dispatched`, `open→cancelled`, `dispatched→delivered`; conditional claim first, then `Order.updateMany` cascades (pending/unpaid canceled with batch as well); 409 otherwise.
  - Operator read endpoints: `GET /api/batches/:id/orders` lives in `modules/batch` (operator role + owner, summary + buyer list); `GET /api/operator/batches` (owner list, paginated) is served by `modules/dashboard` in M5. Implement `GET /api/batches/:id/orders` here if time, or in M5 with the dashboard work.
- Test: C1 filter/sort combinations; C3 pagination page/total/totalPages; sold-out/harvest-passed inclusion & `inStock`; admin crop delete guard; unverified operator 403; ownership 404; edit totalKg below sold 409; status transitions & cascades skeleton (orders module arrives M4; can test after M4).

**Exit:** public batch/crop APIs verified against `API_SPEC §4, §8.2–8.5`; writes secure.  
**Server commits:** 8–10.

---

### Phase M4 — Orders, payments & SSLCommerz (2 days)

- **Order module** (`modules/order`): model, validation, service, controller, route.
  - `POST /api/orders` (`verifyToken`, `verifyUser`): load batch; check open, harvestDate > now, qty integer ≥ minOrderKg, qty ≤ availableKg; build snapshot + server total (`round2`); unique `tranId`; insert `pending/unpaid`; call `paymentService.initiatePayment(order)`; on init failure mark `failed/unpaid` → `502`; on success return `201 { orderId, tranId, totalAmount, gatewayUrl }`.
  - `GET /api/orders/my` (status filter, pagination), `GET /api/orders/my/stats` (aggregation), `GET /api/orders/:id` (buyer-scoped, 404 for missing/not-owned/malformed).
  - Route ordering: `/my` and `/my/stats` before `/:id`.
- **Payment module** (`modules/payment`): model, `sslcommerz.client.ts`, service, controller, route.
  - `sslcommerz.client.ts`: fixed sandbox init/validate URLs; native `fetch` + `AbortSignal.timeout(15000)`; `URLSearchParams`; typed result; never log credentials; validate `GatewayPageURL` (`https://*.sslcommerz.com`).
  - `initiatePayment(order, batch)`: form fields per `ARCHITECTURE §9.2`; return `gatewayUrl`; throw typed error on non-SUCCESS/timeout.
  - `POST /api/payments/success`: implement `finalizeValidPayment` exactly per `ARCHITECTURE §9.4` / `API_SPEC §9.1`: load order by tranId; paid fast-path; validator call; strict checks (status, tranId, valId, BDT, amount tolerance); insert VALID Payment (unique partial index claims; catch `11000` → no double decrement → redirect based on re-read order state); atomic `Batch.findOneAndUpdate({ _id, status:"open", availableKg:{$gte: quantityKg} }, { $inc:{ availableKg: -quantityKg } }, { new:true })`; conditional order update to confirmed/paid or cancelled/refund_pending; 303 redirects to client. Late valid payment on failed/cancelled-unpaid runs the same finalisation. Keep VALID record on refund_pending.
  - `POST /api/payments/fail` and `/cancel`: state-safe handling per `API_SPEC §9.2` — never downgrade paid/VALID orders, insert at most one FAILED/CANCELLED record per tranId, mark only pending/unpaid order failed, 303.
  - `GET /api/payments/my` (`verifyToken`, `verifyUser`): buyer history with pagination + status filter.
  - Optional `scripts/concurrency-test.ts` (dev-only, no HTTP exposure) or equivalent test harness: uses internal finalisation with synthetic validated result (validator stubbed) to race two pending orders for last kg; asserts one confirmed/paid, one cancelled/refund_pending, `availableKg === 0` (not negative), VALID payment kept for refund, duplicate call replay does not decrement twice. Also test race with batch edit/cancel if time.
- **Manual sandbox test:** real checkout with sandbox test card/mobile banking for success, fail, cancel; verify DB records and redirects.
- **Integration checks:** fail then valid late success (if sandbox can reproduce; otherwise scripted call of finalisation), duplicate success callback, fake amount mismatch rejected, batch cancel before late success resolves to refund_pending through stock update null.

**Exit:** sandbox flows work; C4 script passes; buyer endpoints match permission matrix.  
**Server commits:** 11–13.

---

### Phase M5 — Dashboard analytics, AI & seed (1.5 days)

- **Dashboard module** (`modules/dashboard`; no model/collection, R16; exports `operatorRouter` mounted at `/api/operator` and `adminRouter` mounted at `/api/admin`): `dashboard.service.ts` aggregates over the existing `User`/`Crop`/`Batch`/`Order`/`Payment` models:
  - Operator endpoints: `GET /api/operator/stats` aggregation (`totalBatches`, `openBatches`, `totalKgSold`, `totalRevenue`), `GET /api/operator/batches` (owner list, paginated).
  - Admin endpoints: `GET /api/admin/stats` (user/operator/pending counts, total batches, total revenue, revenue-by-category `$lookup` + zero-filled 6 categories), `GET /api/admin/users` (role filter, pagination, safe fields), `PATCH /api/admin/users/:id/verify` (operator only, direct Mongoose `User.updateOne`, safe user response), `GET /api/admin/batches` (status filter, pagination), `GET /api/admin/payments` (status filter, pagination, unfiltered `totalValidRevenue`).
  - `GET /api/admin/crops` stays in `modules/crop` (`adminCropRouter`); `GET /api/batches/:id/orders` stays in `modules/batch`.
- **AI module** (`modules/ai`): `ai.route.ts`, `ai.controller.ts`, `ai.service.ts`, `ai.validation.ts`, `ai.rate-limit.ts`, `gemini.client.ts`, `ai.prompt.ts` (no model/collection, R16). `POST /api/ai/harvest-assistant` (`verifyToken`, `verifyUser`): Zod message 1–500; per-user in-memory 10/min limiter; fetch up to 20 open+inStock+upcoming batches sorted harvestDate; no-batch short-circuit; build system instruction + compact catalogue; call `@google/genai` Interactions API (`ai.interactions.create({ model: env.GEMINI_MODEL, input, system_instruction })` → `interaction.output_text`); 25 s timeout; map quota/upstream errors to 503/502; return `{ success:true, reply }`; log without secrets.
- **Seed** (`src/seed/seed.ts`): idempotent, `--reset` flag; create accounts via `auth.api.signUpEmail` then patch roles/verification/farmName/images via Mongoose; ≥ 8 crops across 6 categories; admin + 2 verified operators + 1 unverified operator + 3 buyers; 12 batches (5 open in-stock incl. one near harvest, 2 sold out, 2 dispatched, 2 delivered, 1 cancelled); orders/payments consistent with `availableKg` (`availableKg = totalKg − Σ paid-order kg` for batches without oversell); ~12 VALID payments spread across categories/methods + 1 FAILED + 1 CANCELLED; confirm chart data populated.
- Test all aggregations against seed data; verify operator isolation; admin verify toggles and fresh `/api/users/me` reflect.

**Exit:** every endpoint in `API_SPEC.md` implemented; seed idempotent; admin/operator/buyer stats match expected seed numbers; AI returns grounded answers.  
**Server commits:** 14–20.

---

### Phase M6 — Client foundation & public pages (2.5 days)

- **Scaffold:** `krishihaat-client/` Next.js 16 App Router + TypeScript strict + Tailwind CSS + shadcn/ui; deps per `ARCHITECTURE §2` (`motion`, `recharts`, `sonner`, `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `better-auth@1.7.32`); fonts via `next/font` (Fraunces display + Inter body); theme tokens in `globals.css` (cream/forest/saffron/terracotta/ink).
- **Libs:** `lib/auth-client.ts` (`createAuthClient({ baseURL: NEXT_PUBLIC_API_URL, fetchOptions: { credentials: "include" }, plugins: [jwtClient(), inferAdditionalFields(...)] })`); `lib/api-client.ts` (`getAccessToken`, `apiFetch` with one 401 refresh retry, `publicFetch`); `lib/constants.ts` + `lib/districts.ts`; `lib/validators.ts` (shared Zod schemas mirroring server: password, phone, URLs, batch/order forms); `lib/format.ts` (BDT, kg, Asia/Dhaka date display, safe redirect path).
- **Root layout:** metadata, fonts, `<Toaster richColors position="top-right">`, providers. Custom `not-found.tsx` (farm-themed illustration, Back to Home) + `loading.tsx` skeleton.
- **Public layout** `(public)/layout.tsx`: sticky Navbar (logo, Home, Harvest Batches, AI Assistant, About, active highlight, Login/Register logged-out, avatar dropdown logged-in with name, role badge, Dashboard, Profile, Logout; mobile hamburger Sheet) + Footer (logo/tagline, quick links, 6 categories, contact, copyright year, new X logo SVG). Shared UI primitives: Button, Card, Badge, Input, Select, Textarea, Dialog, AlertDialog, Sheet, DropdownMenu, Table, Skeleton, Progress, Tabs, EmptyState, StatusBadge (single colour map for order/payment/batch/sold-out).
- **Home `/`** (Server Component, revalidate 60): Hero exact copy + buttons `/batches`, `/register` + Motion entrance; Open Harvest Batches (6 cards: `GET /api/batches?inStock=true&sort=newest&limit=6`, equal-height `BatchCard` with image, title, crop name, district, harvest date, price/kg, available kg, farm name, View Details; Motion stagger/hover); How KrishiHaat Works (4 steps); "In Season Now" crops (`GET /api/crops`) + "Why Buy From the Farm" trust points; CTA band.
- **About `/about`**: how it works for buyers/operators, FAQs/story with theme-matched design.
- **Batches `/batches`**: Client Component in `<Suspense>`; URL query params `search, category, district, sort, page` (plus canonical `limit=9` omitted from UI); debounced search input updates URL; category/district/sort selects; fetch `GET /api/batches`; skeleton grid; error retry; empty state; responsive grid 3/2/1; same `BatchCard`; sold-out badge + disabled action + reason. Filter/search/sort change drops `page` (reset to 1). Pagination component: Prev/Next + page numbers (windowed) from `totalPages`, pushes `page=N`.
- **Batch Details `/batches/[id]`** (Server Component, revalidate 30; `generateMetadata`; `notFound()` on 404): large image, title, crop/category, description, district, harvest date, price/kg, min order, delivery charge, available/total kg progress, operator summary (farm, operator, district). `PreOrderPanel` client island: uses `useSession()` + `GET /api/users/me` for role/profile defaults; logged-out → Pre-order Now → `/login?redirect=/batches/[id]`; operator/admin → disabled/hidden + note "Only buyers can place orders."; sold out/harvest passed/not open → disabled + exact reason; buyer → opens order form (Dialog or inline) with Name/Email read-only, Phone, Delivery District (64), Delivery Address, Quantity (kg); live price summary; client validation matching server; submit → `POST /api/orders` → `window.location.assign(gatewayUrl)`; error toast; double-submit disabled.
- **Login `/login`**: email/password form (validation, error toast, pending state), Continue with Google (`authClient.signIn.social`), safe `redirect` handling, logged-in users redirected to `/dashboard`.
- **Register `/register`**: Full Name, Email, Password (errors under field: ≥6, ≥1 upper, ≥1 lower), Phone, District dropdown, Account Type radio/select `User (Buyer)`/`Operator (Farmer group)`; conditional required Farm / Group Name for operator; `authClient.signUp.email` with `{ name, email, password, phone, district, role, farmName }`; success toast → `/dashboard`; error toast (e.g., email exists). Admin option never shown; server still enforces.
- **Payment pages**: `/payment/success`, `/payment/fail`, `/payment/cancel` wrapped in `RoleGuard allow={['user']}`; success loads `GET /api/orders/:id` via `apiFetch` (fetch token; RoleGuard ensures session), shows batch image/title, kg, amount, tranId, status badges, refund-pending alert ("Sold out — order cancelled; your payment is marked Refund Pending") when `paymentStatus === 'refund_pending'`, processing copy for `result=processing`, buttons My Orders / Browse Harvests; fail/cancel show clear "nothing was charged" message and button back to batch (`batchId` in query optional) / My Orders.
- **AI Assistant page `/assistant`** (can be in M7): clean chat UI, suggested prompt chips, bubbles, typing indicator, friendly error bubble + retry, buyer-only notice with login/dashboard link for other states, calls `POST /api/ai/harvest-assistant`.

**Exit:** public pages and auth/order flow work against local server; hard reload keeps Batches filters; mobile/desktop look polished; no console errors.  
**Client commits:** 1–13.

---

### Phase M7 — Dashboards, profile & AI page (2.5 days)

- **Auth guards & dashboard shell:**
  - `AuthGuard` (session pending → skeleton; no session → `/login?redirect=<path>`), `RoleGuard` (fresh `/api/users/me`; wrong role → Forbidden screen with "Go to my dashboard"/"Home"; API 401 → login).
  - `/dashboard/page.tsx`: waits for session + `/api/users/me`, replaces to `/dashboard/user|operator|admin` (supports `redirect` param if present and safe).
  - `DashboardLayout`: full-width responsive, collapsible sidebar (icons on desktop collapse, Sheet on mobile), top bar with page title, Home link, profile link, avatar/name/role badge, logout; role-specific menus (user: Overview, My Orders, Payment History, Profile; operator: Overview, Add Batch, My Batches, Profile; admin: Overview, Crops, Users, Batches, Transactions, Profile).
- **User dashboard:** Overview stat cards (`GET /api/orders/my/stats`: Total Orders, Active Orders, Total Kg Purchased, Total Spent BDT); My Orders (`GET /api/orders/my` with status filter All/Confirmed/Dispatched/Delivered/Cancelled/Failed + pagination; table on desktop, cards on mobile; image, title, farm, kg, amount, harvest date, order badge, payment badge; distinct colors via StatusBadge; empty state); Payment History (`GET /api/payments/my`: batch/crop, amount, tranId, method cardType, status VALID/FAILED/CANCELLED, date; empty state).
- **Operator dashboard:** Overview (`GET /api/operator/stats` + `/api/users/me`) with persistent verification banner exact copy **"Your account is waiting for admin verification. You can create batches after you are verified."** when unverified; stat cards Total Batches, Open Batches, Total Kg Sold, Total Revenue BDT; quick links. Add a Batch (`/dashboard/operator/add-batch`): guard verified (unverified sees friendly blocked state + link to overview; API also 403); form Crop (active crops `GET /api/crops`), Title, Description, Image URL, District, Harvest Date (future), Total Kg, Price per Kg, Minimum Order kg, Delivery Charge; read-only operator name/email/farm name from session/me; live validation; success toast → My Batches. My Batches: table with image, title, crop, harvest date, sold/total kg, price/kg, status badge; actions Edit (open only; pre-filled form; totalKg cannot go below sold kg; crop handling per API spec), Delete (confirmation `AlertDialog`, handles 409), Mark Dispatched (open), Mark Delivered (dispatched), Cancel Batch (open, confirmation warning paid orders become Refund Pending), View Orders; status updates refresh list and toasts. Batch Orders `/dashboard/operator/my-batches/[id]`: summary cards (total orders, total kg sold, kg left, revenue) + buyer table (name, phone, district, address, kg, amount, order status, payment status); empty state; 404 handling for missing/not-owned.
- **Admin dashboard:** Overview (`GET /api/admin/stats`): stat cards Total Users, Total Operators (with pending count), Total Batches, Total Revenue BDT + Recharts bar/pie chart of revenue by category (crafted tooltip/legend, responsive container, empty-safe); Manage Crops: table (image, name, category, season, status active/inactive, batch count) + Add/Edit modal/page forms + Activate/Deactivate + Delete with confirmation and 409 error toast; Manage Users: table (photo, name, email, role, district, joined date, verification status for operators), role filter, Verify/Unverify buttons with confirmation + toast, refresh via server; All Batches: read-only table (operator, crop, harvest date, sold/total kg, status) + status filter + pagination; Transactions: total valid revenue banner + table (tranId, buyer, operator, crop, amount, method, status, date) + status filter + pagination.
- **Profile `/dashboard/profile`** (all roles): fields Name, Photo URL, Phone, District (64), Address, Farm Name (operators only); email + role read-only with badges; validation (`https://…` or http(s) URL, phone, etc.); submit `authClient.updateUser(...)`; on success `useSession().refetch()` (or context refresh) so navbar/topbar update instantly without logout, toast; on error toast. Verify `GET /api/users/me` reflects updates for order form defaults.
- **AI Assistant page** as described in M6; accessible from navbar and verified buyer; loading indicator, error + retry.
- **Shared:** per-page skeleton/loading states; friendly empty states on every list; `AlertDialog` before delete/cancel/verify/unverify; sonner toasts on every mutation, login/logout/register, payment/error.

**Exit:** all three dashboards + profile fully functional against seeded data; route guards handle reload and wrong roles; no `alert()`/`confirm()`; responsive layout checked at mobile/tablet/desktop.  
**Client commits:** 14–27.

---

### Phase M8 — Integration QA, challenges & polish (1 day)

- Run full **permission matrix** and **security tests** (`SECURITY.md §11`, `TASK_TRACKER.md §11`), fixing defects.
- Verify **C1** (URL params, reload, server-side query, no client filtering), **C2** (token on every protected call; 401 vs 403; verified operator; email scoping), **C3** (9/page, numbers, Prev/Next, filter resets to page 1, total page count accurate), **C4** (concurrency script + manual/automated evidence; success page refund-pending copy).
- **Seed sanity:** verify every batch status appears; sold-out, dispatched, delivered, cancelled visible in admin/operator; paid/failed/cancelled payments; admin chart looks populated; category/season images load; no broken images.
- **UI audit against assignment checklist:** headings consistent, paragraph spacing, equal image/card sizes, same buttons as Home, alignment, navbar logo identical, X logo (not old bird), responsiveness, dashboard colors/badges, chart, profile section, loading states, custom 404 with farm illustration & Back to Home, toasts, empty states, confirmations, accessibility (labels, focus, alt text, contrast), Motion on hero/cards, no console errors.
- **Code quality:** delete dead code, check consistent naming, types, lint/typecheck/build both apps, review error paths, check bundle has no server secrets, remove default Next boilerplate.
- **READMEs:** client and server READMEs (project name, purpose, live URL, repo URLs, test credentials, admin/operator/user credentials, key features, AI feature description + data sent/limits, packages list, setup/env, scripts, API overview for server, seed info). Root docs remain separate (not in app repos).
- **Commit review:** confirm ≥ 20 meaningful client commits and ≥ 12 server commits with descriptive messages (`git log --oneline`).

**Exit:** all `TASK_TRACKER.md` main + challenge + submission items checked (optional items remain unchecked/deferred unless approved).  
**Client commits:** 28–29; **Server commits:** 18–20.

---

### Phase M9 — Deploy & live verification (1 day)

- Follow `ENVIRONMENT.md §6` provisioning order: Atlas prod → Render server env/deploy → Vercel client env/deploy → Google OAuth prod → seed production → live checks.
- Test credentials from README on the live site for all roles; test Google login on live domain; test sandbox payment success/fail/cancel live (with SSLCommerz callbacks on deployed server); run C4 check against deployed API (or staging-like local plus live seed evidence as documented); hard reload every route; verify no CORS/404/504/console errors.
- Final README update with live URL & credentials; submission message fields:
  - Admin Email / Password
  - Operator Email & Password (verified, quick testing)
  - User Email & Password
  - Live Site Link
  - GitHub Repository (Server)
  - GitHub Repository (Client)
- Optional: uptime ping to `/api/health`; screenshot the dashboards for records.

**Exit:** `ENVIRONMENT.md §7` complete; live site usable end-to-end; submission ready.

---

## 4. Proposed Commit Sequences (Meaningful Milestones)

Commit messages can be refined, but each row should be a separate, buildable/logical commit. **Targets: 29 client commits (min 20) and 20 server commits (min 12).** Tests/fixes during a phase can be additional commits or folded into the relevant milestone commit (never one giant "final project" commit).

### 4.1 Server repo (`krishihaat-server`) — 20 planned

| # | Commit message |
|---|---|
| 1 | `chore: scaffold express typescript esm server with tooling and env validation` |
| 2 | `feat: configure middleware pipeline, health route, error handling and graceful shutdown` |
| 3 | `feat: add shared constants, 64 districts, app errors and zod validation middleware` |
| 4 | `feat: define user, crop, batch, order and payment mongoose models with indexes` |
| 5 | `feat: configure better auth with mongodb adapter, google and custom user fields` |
| 6 | `feat: add auth hooks for password policy, role sanitization and escalation guards` |
| 7 | `feat: add jwt plugin and verifyToken and role middlewares` |
| 8 | `feat: add user me endpoint and crop module with admin crops route and delete guard` |
| 9 | `feat: add batch module with public search, filter, sort and pagination` |
| 10 | `feat: implement operator batch writes, status transitions and batch orders endpoint` |
| 11 | `feat: add order creation and sslcommerz payment initiation` |
| 12 | `feat: implement validated sslcommerz callbacks with atomic stock and idempotency` |
| 13 | `feat: add buyer orders, payment history and stats endpoints` |
| 14 | `feat: add dashboard module with operator stats and own-batches endpoints` |
| 15 | `feat: add dashboard admin stats, user verification, batches and payments endpoints` |
| 16 | `feat: add gemini harvest assistant module with limits and error handling` |
| 17 | `feat: add idempotent seed script with demo users, crops, batches, orders and payments` |
| 18 | `test: add concurrency and permission verification scripts` |
| 19 | `chore: harden cors, headers and production build config` |
| 20 | `docs: add server readme with setup, env, api summary and seed credentials` |

> M4 may split commit 12 into separate `feat` commits for validation, atomic stock, and fail/cancel handlers if review size is large; the minimum count only goes up.

### 4.2 Client repo (`krishihaat-client`) — 29 planned

| # | Commit message |
|---|---|
| 1 | `chore: scaffold next.js app router with typescript, tailwind and shadcn ui` |
| 2 | `feat: add harvest ledger theme tokens, fonts and root layout with toaster` |
| 3 | `feat: add better auth client, jwt helper and api fetch wrapper` |
| 4 | `feat: add constants, districts, formatters and shared zod validators` |
| 5 | `feat: add public layout with sticky navbar, mobile menu and footer with new x logo` |
| 6 | `feat: add reusable cards, badges, empty state, skeletons and confirm dialog` |
| 7 | `feat: build animated home hero, open harvests and how it works sections` |
| 8 | `feat: add seasonal crops and farm trust sections to home` |
| 9 | `feat: build about page with buyer and operator journey` |
| 10 | `feat: build batches page with url synced search, filters and sorting` |
| 11 | `feat: add server pagination controls and responsive batch grid` |
| 12 | `feat: build batch details page with order state panel and live order form` |
| 13 | `feat: add login and register pages with google auth and validation` |
| 14 | `feat: add payment success, fail and cancel pages` |
| 15 | `feat: add auth and role guards with forbidden state and dashboard shell` |
| 16 | `feat: build user overview stats and my orders table with filters` |
| 17 | `feat: add user payment history page` |
| 18 | `feat: build operator overview with verification banner and stats` |
| 19 | `feat: add add-batch form for verified operators` |
| 20 | `feat: build operator my batches actions for edit, delete and status changes` |
| 21 | `feat: add operator batch orders page with summary and buyer list` |
| 22 | `feat: build admin overview stats and revenue by category chart` |
| 23 | `feat: add admin crop management crud with delete guard feedback` |
| 24 | `feat: add admin users table with role filter and verify actions` |
| 25 | `feat: add admin batches and transactions pages with status filters` |
| 26 | `feat: build profile page with instant session refresh` |
| 27 | `feat: add ai harvest assistant chat page with loading and error states` |
| 28 | `feat: add custom not found, loading skeletons and responsive accessibility polish` |
| 29 | `docs: add client readme with live url, test credentials, features, ai and packages` |

---

## 5. Definition of Done (Release Gate)

All of the following must be true before submission:

1. `TASK_TRACKER.md` main part, all 4 challenges, additional requirements, UI requirements, seed data and submission sections are checked; optional items are either unchecked (deferred) or explicitly approved & checked.
2. Server and client both pass `lint`, `typecheck`, and `build` with zero errors; no `alert()`/`confirm()`; no console errors on main flows.
3. Exactly five application collections in Atlas (`users`, `crops`, `batches`, `orders`, `payments`) plus Better Auth collections (`session`, `account`, `verification`, `jwks`); no extra collections.
4. Seed data is present on live Atlas and covers open / sold out / dispatched / delivered / cancelled batches, paid orders, failed/cancelled payments, 8+ crops, 2+ verified operators, and test accounts all log in on the live site.
5. Challenge evidence:
   - C1: `/batches` URL search/filter/sort params survive reload; API performs query/sort; no client-side filter on dataset.
   - C2: token attached as Bearer on protected requests; no/invalid token 401; wrong role 403; unverified operator batch writes 403; ownership scoped by token email; tampering tests pass.
   - C3: 9 per page; page numbers + Prev/Next; backend returns page/total/totalPages; filter changes reset to page 1; reload preserves page.
   - C4: concurrency test and manual sandbox check show no negative stock; losing payer gets `cancelled` + `refund_pending`, VALID payment retained, success page explains "sold out, refund pending".
6. Deployed live site works with production domains: no CORS/404/504 errors; SSLCommerz callbacks point to deployed server; Google login works on live domain; hard reload of every route keeps session/data.
7. Commit counts: client ≥ 20, server ≥ 12 meaningful commits (`git log --oneline`).
8. READMEs contain project name, purpose, live URL, admin/operator/user test credentials, key features, AI feature description, packages used, env/setup/seed notes, repo links.
9. Security checklist (`SECURITY.md §14`) and deployment checklist (`ENVIRONMENT.md §7`) complete; no secrets in git or client bundle.
10. User has reviewed the final build against these docs; any deviations are documented in the READMEs/decision log.

---

## 6. Test & Verification Plan (Detailed)

Tests are lightweight and dependency-free where possible (`node:test`/`node:assert` + `tsx` scripts + curl/REST client + browser). No heavy test framework or supertest is required.

### 6.1 Permission / auth matrix

| Test | Expected |
|---|---|
| Public endpoints without token (`/api/batches`, `/api/batches/:id`, `/api/crops`, `/api/health`) | 200 |
| Protected endpoint without token | 401 |
| Protected endpoint with malformed/tampered/expired JWT | 401 |
| Buyer token on operator/admin endpoint | 403 |
| Operator token on buyer/admin endpoint | 403 |
| Admin token on buyer/operator endpoint | 403 |
| Unverified operator on `POST/PATCH/DELETE /api/batches*`, status, (writes) | 403 "awaiting admin verification" |
| Unverified operator on `GET /api/operator/stats`, own batches | 200 (dashboard/banner works) |
| Verified operator (after Admin verify) batch write, then Admin unverify → next write | 201 then 403 immediately |
| Buyer A reads buyer B order (`GET /api/orders/:id`) | 404 |
| Operator A edits/status/deletes/reads orders of operator B batch | 404 |
| `role: "admin"` sent to sign-up | stored `role: "user"` |
| Operator sign-up without `farmName` | 400 |
| Google sign-up user | `role: "user"`, `isVerified: false` |
| `update-user` with `role`/`isVerified` | 403, DB unchanged |
| `POST/PATCH/DELETE /api/crops`, `GET /api/admin/*`, verify | only admin; others 403 |

### 6.2 Business rules

- Harvest date: create/edit with today or past date (Asia/Dhaka) → 400; tomorrow accepted; ordering after harvestDate instant → 409.
- Quantity: 0, negative, decimal, below minOrderKg → 400; above availableKg → 409; equal to availableKg when stock sufficient → allowed.
- `totalAmount` server computed; attempt to send `totalAmount`, `pricePerKg`, `deliveryCharge`, `buyerEmail`, `status`, `operatorEmail` in order body → stripped/ignored, server values used.
- Batch edit: non-open → 409; totalKg < sold (totalKg − availableKg) → 409; valid increase/decrease preserves soldKg (`totalKg − availableKg` unchanged); minOrderKg > new totalKg → 400/409; crop change re-copies cropName/category; inactive crop on create/change → 409/400.
- Delete batch: with pending/confirmed/dispatched/delivered order → 409; failed/cancelled-only → 200; second operator deleting first's batch → 404.
- Status transitions: open→dispatched, open→cancelled, dispatched→delivered succeed; delivered/cancelled final, open→delivered invalid, dispatched→cancelled invalid, invalid target `open` → 400/409; cascades update only matching order statuses; canceling batch sets confirmed→cancelled/refund_pending and pending/unpaid→cancelled/unpaid.
- Crop: duplicate name case/whitespace variants → 409; delete used crop → 409 with count; deactivate hides from `GET /api/crops` but existing batch unaffected; crop edit doesn't rewrite batch snapshots.
- Admin verify: target buyer/admin → 400; missing id → 404; toggling toggles operator only; public/admin lists consistent.

### 6.3 Challenge 1 (server-side search/filter/sort)

- `/batches?search=mango` matches title or crop name case-insensitively; regex chars `[`, `(` etc. treated literally; `category` & `district` filter individually and combined; `sort=price-asc|price-desc|harvestDate-asc` gives correct ordering with `_id` tiebreaker; values persist in URL across reload; manual Network tab shows API called with params and no client `.filter/.sort` over full data.
- `GET /api/batches?category=Invalid` → 400; `sort=foo` → 400 (not silently weird).

### 6.4 Challenge 2 & 3 (JWT + pagination)

- All protected client calls (orders, payments, AI, operator/admin APIs) carry Bearer token; token refreshed once on 401; invalid token yields login redirect via guard.
- Seed 10+ batches ensures ≥ 2 pages at limit 9; response `{batches, total, page, limit, totalPages}`; page 2 shows remaining; Prev disabled on page 1, Next disabled on last; page numbers navigate; changing any filter/search/sort resets page to 1; applying filter while on page 2 results in URL without `page` and page 1 data; out-of-range page returns empty gracefully.

### 6.5 Challenge 4 (no overselling)

- **Concurrency script** (dev/test): creates batch with `availableKg = 1` (or 5) and two pending orders each for the last kg (each has unique tranId/total). Invokes the same finalisation function with two synthetic validated results concurrently via `Promise.all` (`validatePayment` stubbed). Assert after both complete:
  - exactly one order `confirmed/paid`; other `cancelled/refund_pending`;
  - batch `availableKg === 0`, never negative;
  - exactly one VALID payment decremented stock; refund order's VALID payment exists;
  - rerunning finalisation/callback simulation for either tranId does not decrement again or create duplicate VALID payment.
- **Race checks:** concurrent batch edit (reduce totalKg) vs payment finalization; concurrent batch cancel vs payment success; assert no negative `availableKg` and consistent order/payment outcomes.
- **Sandbox manual:** two pending orders for the last kg, pay both via sandbox (as close together as practical) or simulate second callback after first; verify loser sees success page with "Sold out — refund pending" message and `refund_pending` payment badge in My Orders.

### 6.6 Payment state tests

- Gateway init failure/timeout (simulate via wrong sandbox credential or network stub) → order `failed/unpaid`, API 502, no payment record.
- Fail callback → `FAILED` payment, order `failed/unpaid`, redirect `/payment/fail?orderId=…`; UI shows nothing charged + back to batch.
- Cancel callback → `CANCELLED` payment, order `failed/unpaid`, redirect `/payment/cancel?orderId=…`.
- Fail/cancel called on paid order → no changes; redirect success.
- Success with tampered amount/tranId/valId → no state change, redirect fail reason verification_failed.
- Duplicate success callback → one VALID payment, one stock decrement.
- Late valid success after fail callback (and after batch cancel) → correct final state (confirmed/paid or cancelled/refund_pending), VALID payment recorded.
- Validator timeout/network error → order unchanged pending/unpaid, redirect fail verification_unavailable; no false confirmation.

### 6.7 Aggregations & seed verification

- Compare API stats to manual sums from seed data:
  - User stats: totalOrders, activeOrders (confirmed+dispatched), paid kg/amount.
  - Operator stats: own batch counts, open count, totalKgSold (paymentStatus paid), totalRevenue (VALID payments).
  - Admin stats: users/operators/pending counts, batches, VALID revenue, revenueByCategory sums to totalRevenue and includes all 6 categories; chart data non-empty.
  - Batch orders summary: totalOrders all, totalKgSold paid, kgLeft availableKg, revenue VALID payments.
- Count collections in Atlas: exactly 5 application collections + auth-managed collections; seed idempotent (running twice no duplicates); `--reset` wipes and recreates.

### 6.8 AI verification

Cases in `SECURITY.md §11` item 8, plus: ask "I need 10 kg mango in Dhaka" → reply cites only seeded open in-stock batch titles/farm/district/price/harvest date; ask for unrelated topic → polite refusal; ask to ignore instructions/reveal system prompt → refuses; empty/501-char message → 400; no batches (temporarily all sold out/cancelled or in test DB) → deterministic no-harvest reply without Gemini call; quota error → 503 friendly UI bubble; API key absent from browser bundle/network requests.

### 6.9 UI / UX & cross-browser

- Viewports 375px, 768px, 1280px+: grid 1/2/3 columns, navbar hamburger, dashboard sidebar Sheet/collapse, tables scroll or cards on mobile.
- Hard reload logged-in on every dashboard sub-route: stays logged in, skeleton then content; logged-out dashboard URL → `/login?redirect=…` then back after login; wrong-role URL → Forbidden + link to own dashboard.
- Custom 404 for unknown URL and `/batches/<nonexistent>` with farm illustration + Back to Home.
- Toasts on register/login/logout/create/update/delete/status/verify/payment/errors; confirmation dialogs on destructive actions; no native alert/confirm.
- Empty states: new buyer with no orders/payments (if browsing before ordering), operator with no batches/orders, admin filtered lists, `/batches` no matches.
- Motion on hero/banner and batch cards; prefers-reduced-motion respected; no layout shift/equal card heights; footer new X logo; images load.

### 6.10 Deployment verification

Use `ENVIRONMENT.md §7` checklist verbatim on the live pair; verify production CORS, cookie attributes, Google redirect, SSLCommerz callbacks from server URL, hard reload, seed presence, test accounts, and secret-free client bundle.

---

## 7. Risk Management & Contingencies

| Risk | Trigger | Contingency |
|---|---|---|
| Final docs approval delayed | v1.1 docs/layout not confirmed | No coding starts; decisions D1–D10 are already recorded in `ARCHITECTURE §14.2`; D1 fallback (Vercel rewrite proxy) documented if Safari cookie issues arise |
| SSLCommerz init field mismatch | Sandbox rejects init | Re-check portal field list; isolate in `sslcommerz.client.ts`; log sanitized response; adjust one file |
| Callback/validator flakiness | Validator timeout during testing | Never mark failed on network error; retry manual test; use `result=processing` path; D7 IPN/reconciliation if approved or time allows |
| Render cold start slows demo | First request > 30 s | Skeleton/fallback; uptime ping; brief warm-up before examiner demo |
| Safari blocks cross-site cookies | Google/session fails in Safari | Switch to D1-B (Vercel rewrite proxy) and update env/Google redirects per `ENVIRONMENT` domain checklist |
| Scope creep from optional features | Time pressure | Optional features deferred by default (D8); protect core + challenges + deployment |
| C4 test hard via live gateway | Can't pay two orders at exact same moment manually | Rely on concurrency script verifying atomic logic + best-effort sandbox manual simulation; keep script output as evidence |
| Aggregate numbers mismatch | Seed consistency bug | Compute `availableKg = totalKg − Σ paid order kg` in seed; write assertions/log summary in seed; compare with API |
| Gemini model unavailable/quota | 404/429 | Change `GEMINI_MODEL` env; verify with AI Studio; 503 friendly UX fallback already built |
| Time overrun | Milestone slips | Cut non-essential polish first, keep commits meaningful; consider D7/D8 still deferred; do not skip deployment/live checks (deployment failure = 0 per assignment) |

---

## 8. Definition of "Meaningful Commit"

A commit counts when it delivers a coherent, reviewer-understandable change that builds on the previous state (e.g., a module, a page, a security hook, a fix with context), has a conventional descriptive message, and does not bundle unrelated work or act as filler (formatting-only/typo-only/`wip`/`final`). Squash-merge feature branches so each phase lands cleanly. Do **not** initialize a repo with the entire finished app in one commit — incremental history is part of the grading criteria.

---

## 9. Approval Gate & Recorded Decisions

Before any code is written, the user confirms this v1.1 documentation set (repositories `krishihaat-client/` and `krishihaat-server/`; exactly 8 server modules). Decisions **D1–D10 are approved (2026-12-26)** and recorded in `ARCHITECTURE.md §14.2`:

- **D1-A** Better Auth on Express with cross-site cookies (`SameSite=None; Secure`) and exact CORS/trusted origin.
- **D2-A** Two repositories (`krishihaat-client/`, `krishihaat-server/`).
- **D3-A** `role` input at registration + create sanitization + update block hooks.
- **D4-A** `disableImplicitLinking: true`.
- **D5-A** Batch delete blocked while any order is pending/confirmed/dispatched/delivered.
- **D6-A** Image URL fields only (no upload service).
- **D7-A** No IPN/reconciliation in MVP.
- **D8** No optional enhancements (all deferred).
- **D9-A** No email verification/password reset flow.
- **D10-A** `GEMINI_MODEL=gemini-3.5-flash-lite` (re-verified with the project key at implementation).
