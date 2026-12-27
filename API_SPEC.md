# KrishiHaat — API Specification

> **Version:** 1.2 · **Date:** 2026-12-27
> **Status:** Implemented; server contracts and MongoDB-backed API/auth/payment tests pass locally. Production deployment is not configured or verified.
> **Base URLs:** Local `http://localhost:5000` · Production URL not assigned.
> **Client origin:** Local `http://localhost:3000` · Production origin not assigned (set `CLIENT_URL` when deploying).
> **Companions:** [PROJECT_SPEC](./PROJECT_SPEC.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DATABASE](./DATABASE.md) · [SECURITY](./SECURITY.md)

---

## 1. Conventions

### 1.1 Transport & format

- All custom API routes are prefixed with `/api` (except Better Auth which lives at `/api/auth/*`). JSON is `application/json; charset=utf-8`.
- Exceptions: SSLCommerz callbacks (`POST /api/payments/{success,fail,cancel}`) receive `application/x-www-form-urlencoded` and answer with HTTP **303 redirects** (never JSON envelopes on the browser path). Better Auth endpoints use Better Auth's own request/response shapes.
- CORS allows only `CLIENT_URL`, with `credentials: true` and headers `Content-Type`, `Authorization`. Allowed methods: `GET, POST, PATCH, DELETE, OPTIONS`.
- Timestamps are ISO-8601 UTC strings in responses (`createdAt`, `updatedAt`, `harvestDate`). `harvestDate` is the instant `23:59:59.999` on the chosen day in **Asia/Dhaka** (e.g., date-only input `"2027-06-10"` → stored `2027-06-10T17:59:59.999Z`).
- Dates displayed in the UI use `Asia/Dhaka` so the calendar date matches what the operator chose.
- ObjectIds are 24-char hex strings. Document primary key is `_id` in our API (`id` is used only by Better Auth's own session/user/token payloads).
- Money is BDT (`Number`, max 2 decimals). Kg values (`totalKg`, `availableKg`, `minOrderKg`, `quantityKg`) are whole integers.

### 1.2 Response envelopes

**Success (custom `/api/*` routes):**

```json
{ "success": true, "...": "payload fields" }
```

**Error (custom `/api/*` routes):**

```json
{
  "success": false,
  "message": "Human-readable explanation",
  "errors": [{ "field": "quantityKg", "message": "Must be a whole number" }]
}
```

`errors` is present only for validation failures (400) and may list multiple field errors. Stack traces, Mongo errors, credentials, and secrets are never returned.

### 1.3 Status codes

| Code | Meaning in this API |
|---|---|
| `200 OK` | Read / update / delete / status transition succeeded |
| `201 Created` | Batch/crop/order created (order returns `gatewayUrl`) |
| `303 See Other` | Payment callback → browser redirect to the client result page |
| `400 Bad Request` | Zod validation failure, malformed id where format validation applies, invalid state input, operator verify on non-operator |
| `401 Unauthorized` | Missing/invalid/expired JWT, missing DB user from token, or (for auth) no session |
| `403 Forbidden` | Wrong role, unverified operator on batch writes, blocked `/update-user` field |
| `404 Not Found` | Resource does not exist **or is not owned by the caller** (ownership is always part of the query) |
| `409 Conflict` | Business-rule conflict: closed batch, harvest passed, insufficient kg, invalid batch transition, batch has active orders, crop in use, duplicate crop name, state changed while editing |
| `429 Too Many Requests` | Rate limit exceeded (AI limiter / Better Auth limiter) |
| `500 Internal Server Error` | Unexpected failure (generic message) |
| `502 Bad Gateway` | SSLCommerz init failed / AI upstream failure |
| `503 Service Unavailable` | Gemini quota/limit reached or AI temporarily unavailable |

### 1.4 Pagination

List endpoints accept `page` (integer, min 1, default 1) and `limit` (integer, min 1; default and max in each endpoint below) and return:

```json
{ "success": true, "items": [], "total": 0, "page": 1, "limit": 9, "totalPages": 0 }
```

`totalPages = Math.ceil(total / limit)` (0 when `total` is 0). A `page` beyond the last page returns an empty array with the real `total`, `page`, and `totalPages`. Invalid query values → 400.

### 1.5 Authentication

- Obtain a JWT with `authClient.token()` → `GET /api/auth/token` (uses the Better Auth session cookie; returns `{ token }`).
- Send it on every protected request: `Authorization: Bearer <token>`. The token is EdDSA (Ed25519), 15-minute expiry, `iss`/`aud` = `BETTER_AUTH_URL`, payload includes `sub`, `email`, `name`.
- `verifyToken` verifies signature, issuer, audience and expiry via remote JWKS (`/api/auth/jwks`), then sets `req.user = { id: sub, email }`. Missing/invalid/expired token → **401**.
- Role and verification are **always** loaded fresh from `users` in MongoDB by `req.user.email`; they are deliberately **not** trusted from token claims:
  - `verifyUser` → role must be `user` (401 if user missing, 403 otherwise)
  - `verifyOperator` → role must be `operator`
  - `verifyVerifiedOperator` → role must be `operator` **and** `isVerified === true`; in the permission table this is the `verifyOperator` middleware for batch writes plus the extra verification check required by Challenge 2
  - `verifyAdmin` → role must be `admin`
- Client-supplied emails, roles, operator names, prices, totals, stock and statuses are ignored. Ownership is always derived from `req.dbUser.email`: `buyerEmail = req.dbUser.email` for buyer data, `operatorEmail = req.dbUser.email` for operator data. A resource owned by someone else resolves as **404**.

---

## 2. Endpoint & Middleware Matrix

### 2.1 Required mapping (Challenge 2)

| Endpoint(s) | Access | Middleware chain (in order) |
|---|---|---|
| `GET /api/batches`, `GET /api/batches/:id`, `GET /api/crops` | Public | — |
| `POST /api/orders`, `GET /api/orders/my`, `GET /api/payments/my`, `POST /api/ai/chat` | Buyer | `verifyToken`, `verifyUser` |
| `POST /api/batches`, `PATCH /api/batches/:id`, `DELETE /api/batches/:id`, `PATCH /api/batches/:id/status`, `GET /api/batches/:id/orders`, `GET /api/operator/stats` | Operator | `verifyToken`, then `verifyVerifiedOperator` for batch writes / `verifyOperator` for reads |
| `POST /api/crops`, `PATCH /api/crops/:id`, `DELETE /api/crops/:id`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/verify`, `GET /api/admin/batches`, `GET /api/admin/payments`, `GET /api/admin/stats` | Admin | `verifyToken`, `verifyAdmin` |

### 2.2 Full endpoint index (including supporting endpoints)

| Method & path | Middleware | Purpose |
|---|---|---|
| `GET /api/health` | Public | Deploy health check |
| `GET /api/batches` | Public | Search/filter/sort/paginate open harvest batches |
| `GET /api/batches/:id` | Public | Batch details |
| `GET /api/crops` | Public | Active crops only |
| `ALL /api/auth/*` | Better Auth | Register, login, Google, session, JWT, JWKS, profile update, logout |
| `GET /api/users/me` | `verifyToken` | Fresh DB user for any logged-in role (role refresh, verification banner, profile defaults) |
| `POST /api/orders` | `verifyToken`, `verifyUser` | Create order + start SSLCommerz session |
| `GET /api/orders/my` | `verifyToken`, `verifyUser` | Buyer's orders with optional status filter + pagination |
| `GET /api/orders/my/stats` | `verifyToken`, `verifyUser` | Buyer overview stat cards |
| `GET /api/orders/:id` | `verifyToken`, `verifyUser` | One order for payment result page (buyer-scoped) |
| `GET /api/payments/my` | `verifyToken`, `verifyUser` | Buyer payment history |
| `POST /api/ai/chat` | `verifyToken`, `verifyUser` | Gemini Harvest Assistant chat |
| `GET /api/operator/stats` | `verifyToken`, `verifyOperator` | Operator overview aggregation cards |
| `GET /api/operator/batches` | `verifyToken`, `verifyOperator` | Operator's own batches (My Batches table) |
| `POST /api/batches` | `verifyToken`, `verifyVerifiedOperator` | Create batch |
| `PATCH /api/batches/:id` | `verifyToken`, `verifyVerifiedOperator` | Edit own open batch |
| `DELETE /api/batches/:id` | `verifyToken`, `verifyVerifiedOperator` | Delete own batch if no active orders |
| `PATCH /api/batches/:id/status` | `verifyToken`, `verifyVerifiedOperator` | Dispatch / deliver / cancel own batch + cascade orders |
| `GET /api/batches/:id/orders` | `verifyToken`, `verifyOperator` | Buyer list + summary for own batch |
| `GET /api/admin/stats` | `verifyToken`, `verifyAdmin` | Admin overview cards + revenue-by-category chart |
| `GET /api/admin/crops` | `verifyToken`, `verifyAdmin` | All crops + batch usage count |
| `POST /api/crops` | `verifyToken`, `verifyAdmin` | Create crop |
| `PATCH /api/crops/:id` | `verifyToken`, `verifyAdmin` | Edit / activate / deactivate crop |
| `DELETE /api/crops/:id` | `verifyToken`, `verifyAdmin` | Delete crop if unused by any batch |
| `GET /api/admin/users` | `verifyToken`, `verifyAdmin` | All users, optional role filter |
| `PATCH /api/admin/users/:id/verify` | `verifyToken`, `verifyAdmin` | Verify / unverify an operator |
| `GET /api/admin/batches` | `verifyToken`, `verifyAdmin` | All batches, optional status filter |
| `GET /api/admin/payments` | `verifyToken`, `verifyAdmin` | All payment records + total valid revenue |
| `POST /api/payments/success` | Public gateway callback (validated) | Validate payment, record result, atomic stock update, 303 |
| `POST /api/payments/fail` | Public gateway callback | Record failed attempt, 303 |
| `POST /api/payments/cancel` | Public gateway callback | Record cancelled attempt, 303 |

> **Route ordering:** in Express, declare static segments before parameters (`/api/orders/my` and `/api/orders/my/stats` before `/api/orders/:id`; `/api/batches/:id/orders` alongside `/api/batches/:id`). Routers are composed from the eight modules: `cropRouter` (`/api/crops`) and `adminCropRouter` (`/api/admin/crops`) from `modules/crop`; `operatorRouter` (`/api/operator`) and `adminRouter` (`/api/admin`) from `modules/dashboard`. Mount the more-specific `/api/admin/crops` prefix before `/api/admin`. All `:id` params are validated as 24-hex ObjectIds (except `GET /api/batches/:id`, which returns 404 for any malformed/unknown id so the client shows the custom Not Found page).

### 2.3 Module ownership (exactly 8 backend modules)

| Module folder (`krishihaat-server/src/modules/`) | Endpoints owned | Collections / model |
|---|---|---|
| `auth/` — `auth.ts` only | `ALL /api/auth/*` (Better Auth handler mounted in `app.ts` before body parsers) | Better Auth auth collections (`session`, `account`, `verification`, `jwks`) + credential accounts in `users`; no Mongoose model |
| `user/` | `GET /api/users/me` | `users` — `User` |
| `crop/` | `GET /api/crops`, `POST /api/crops`, `PATCH /api/crops/:id`, `DELETE /api/crops/:id`, `GET /api/admin/crops` | `crops` — `Crop` |
| `batch/` | `GET /api/batches`, `GET /api/batches/:id`, `POST /api/batches`, `PATCH /api/batches/:id`, `DELETE /api/batches/:id`, `PATCH /api/batches/:id/status`, `GET /api/batches/:id/orders` | `batches` — `Batch` |
| `order/` | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/my/stats`, `GET /api/orders/:id` | `orders` — `Order` |
| `payment/` | `GET /api/payments/my`, `POST /api/payments/success`, `POST /api/payments/fail`, `POST /api/payments/cancel` | `payments` — `Payment` |
| `ai/` | `POST /api/ai/chat` | none — Gemini client/prompt/rate-limit only |
| `dashboard/` | `GET /api/operator/stats`, `GET /api/operator/batches`, `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/verify`, `GET /api/admin/batches`, `GET /api/admin/payments` | none — aggregations over existing collections (admin verify writes `users.isVerified` via `User.updateOne`) |

No `modules/operator` or `modules/admin` folder exists; every `/api/operator/*` and `/api/admin/*` URL is unchanged. `GET /api/admin/crops` belongs to `modules/crop` (`adminCropRouter`); the other `/api/admin/*` routes and all `/api/operator/*` routes belong to `modules/dashboard` (`adminRouter`, `operatorRouter`). Cross-module reads: `batch.service` reads `Crop`; `order.service → payment.service` (init); `payment.service` reads the `Order` model directly; `dashboard.service` reads `User`/`Crop`/`Batch`/`Order`/`Payment` models. See `ARCHITECTURE.md §3.2, §7`.

---

## 3. Shared Resource Representations

### 3.1 `BatchView`

All batch endpoints return the same base fields. Derived fields are computed at serialization time and never stored.

| Field | Type | Notes |
|---|---|---|
| `_id` | string | ObjectId hex |
| `cropId` | string | Crop ObjectId |
| `cropName`, `category`, `title`, `description`, `image`, `district` | string | See DATABASE §5 |
| `harvestDate` | ISO string | End of harvest day in Asia/Dhaka |
| `totalKg`, `availableKg`, `minOrderKg` | number | Whole kg |
| `pricePerKg`, `deliveryCharge` | number | BDT, max 2 decimals |
| `status` | string | `open \| dispatched \| delivered \| cancelled` |
| `operatorName`, `farmName` | string | Public |
| `operatorEmail` | string | **Only** in operator-own and admin responses; omitted from all public responses |
| `createdAt`, `updatedAt` | ISO string | |
| `soldKg` | number | Derived: `totalKg − availableKg` (stock accounting) |
| `soldOut` | boolean | Derived: `availableKg === 0` |
| `orderable` | boolean | Derived: `status === 'open' && availableKg > 0 && harvestDate > now` |
| `orderClosedReason` | string \| null | `not_open` (status ≠ open) → `harvest_passed` → `sold_out`; `null` when orderable (precedence in that order) |

```json
{
  "_id": "675e1a2b3c4d5e6f7a8b9c0d",
  "cropId": "675d9f2c1a2b3c4d5e6f7a8b",
  "cropName": "Himsagar Mango",
  "category": "Fruit",
  "title": "Rajshahi Himsagar Mango, early harvest",
  "description": "Hand-picked at 80% maturity from Bagha orchards; packed in ventilated crates.",
  "image": "https://images.unsplash.com/photo-1553279768-865429fa0078?w=1200",
  "district": "Rajshahi",
  "harvestDate": "2027-06-10T17:59:59.999Z",
  "totalKg": 500,
  "availableKg": 420,
  "pricePerKg": 120,
  "minOrderKg": 5,
  "deliveryCharge": 60,
  "status": "open",
  "operatorName": "Barind Mango Growers",
  "farmName": "Barind Mango Growers",
  "createdAt": "2026-12-20T09:00:00.000Z",
  "updatedAt": "2026-12-20T09:00:00.000Z",
  "soldKg": 80,
  "soldOut": false,
  "orderable": true,
  "orderClosedReason": null
}
```

### 3.2 `OrderBuyerView` (buyer endpoints)

`_id, batchId, batchTitle, cropName, image, harvestDate, farmName, buyerName, buyerEmail, buyerPhone, deliveryAddress, deliveryDistrict, quantityKg, pricePerKg, deliveryCharge, totalAmount, status, paymentStatus, isTestFixture, tranId, createdAt, updatedAt`. (`operatorEmail` and `valId` are not exposed to buyers.) Seeded fixture orders have `isTestFixture: true`; they are not genuine payments, cannot be finalized by a gateway callback, and are excluded from financial aggregates.

`OrderOperatorView` (buyer list for one batch): `_id, batchId, buyerName, buyerPhone, deliveryDistrict, deliveryAddress, quantityKg, pricePerKg, deliveryCharge, totalAmount, status, paymentStatus, tranId, createdAt`. No buyer email, no operator email.

### 3.3 `PaymentBuyerView` / `PaymentAdminView`

- Buyer (`GET /api/payments/my`): `_id, orderId, batchId, tranId, amount, currency, status, isTestFixture, cardType, cropName, createdAt`.
- Admin (`GET /api/admin/payments`): all payment fields — adds `valId, buyerEmail, operatorEmail, updatedAt`.
- Seeded fixture records have `isTestFixture: true` and are excluded from revenue totals; no gateway transaction is generated for them.

### 3.4 `UserSafe` (admin lists, verify response, `/api/users/me`)

`_id, name, email, image, role, phone, district, address, farmName, isVerified, emailVerified, createdAt, updatedAt`. Never include auth accounts, sessions, passwords, or JWKS data.

### 3.5 `CropView`

`_id, name, category, image, season, description, isActive, createdAt, updatedAt`. Admin list adds `batchCount` (number of batches referencing the crop).

---

## 4. Public Endpoints

### 4.1 `GET /api/health`

- **Auth:** none. **Response 200:** `{ "success": true, "status": "ok" }`.

### 4.2 `GET /api/batches`

Public list of harvest batches used by Home (6 latest in stock) and `/batches` (search/filter/sort/paginate). **Always filters `status: "open"`** — sold-out and harvest-date-passed batches are included unless `inStock=true`.

**Query parameters**

| Param | Type / allowed values | Default | Behaviour |
|---|---|---|---|
| `search` | string, trimmed, 1–80 chars | — | Case-insensitive regex on `title` **or** `cropName`; all regex metacharacters escaped |
| `category` | one of the 6 canonical categories | — | Exact match; unknown value → 400 |
| `district` | one of the 64 districts | — | Exact match; unknown value → 400 |
| `sort` | `harvestDate-asc` \| `price-asc` \| `price-desc` \| `newest` | `harvestDate-asc` | Whitelisted sort map: `{pricePerKg:1,_id:1}`, `{pricePerKg:-1,_id:-1}`, `{harvestDate:1,_id:1}`, `{createdAt:-1,_id:-1}`. UI dropdown values: `price-asc` (Price: Low to High), `price-desc` (Price: High to Low), `harvestDate-asc` (Harvest Date: Soonest) |
| `inStock` | `true` \| `false` | `false` | When `true`, adds `availableKg: { $gt: 0 }` (Home uses this) |
| `page` | integer ≥ 1 | `1` | Skip `(page − 1) × limit` |
| `limit` | integer 1–50 | `9` | Page size (`/batches` sends 9; Home sends 6) |

- Filters combine with `AND`. `Promise.all([Batch.find(query).sort(sortBy).skip(...).limit(...), Batch.countDocuments(query)])`.
- No client-side filtering/sorting/pagination is used on `/batches`; URL query params are the source of truth and changing `search`/`category`/`district`/`sort` drops `page` (reset to 1).
- **Response 200:** `{ success: true, batches: BatchView[], total, page, limit, totalPages }`.
- **Errors:** `400` invalid query params.

**Example**

```
GET /api/batches?search=mango&category=Fruit&district=Rajshahi&sort=price-asc&page=1&limit=9
```

Challenge 1 and Challenge 3 acceptance are verified against this endpoint (reload preserves URL params; page 2 of filtered results is correct; `total` reflects the filtered count).

### 4.3 `GET /api/batches/:id`

- **Auth:** none. Returns any batch regardless of status (so shared links / order history detail render read-only; orderability is exposed via `orderable`/`orderClosedReason`). Public view omits `operatorEmail`.
- **Response 200:** `{ success: true, batch: BatchView }`.
- **Errors:** `404 { success: false, message: "Batch not found" }` for a missing **or malformed** id (client calls `notFound()` → custom Not Found page).

### 4.4 `GET /api/crops`

- **Auth:** none. Returns **active** crops only, sorted by `name` ascending. Used by Home "In Season Now", Add Batch dropdown, and crop filters where relevant (category filter uses the fixed 6-category enum).
- **Response 200:** `{ success: true, crops: CropView[] }` (without `batchCount`).

---

## 5. Authentication Endpoints (Better Auth)

Better Auth is mounted at `/api/auth/*splat` **before** `express.json()`. The following endpoints are consumed by the client through `createAuthClient` (with `jwtClient()` and `inferAdditionalFields`). Better Auth's own response shapes and error codes apply here; they do not use our envelope.

| Method & path | Body / query | Notes |
|---|---|---|
| `POST /api/auth/sign-up/email` | `{ name, email, password, role?, phone?, district?, address?, farmName? }` | `role` accepts only `user`/`operator`; anything else (`admin` included) is coerced to `user` by the create hook. Password: ≥ 6 chars, ≥ 1 uppercase, ≥ 1 lowercase (client + `hooks.before`). Operator requires non-empty `farmName`; `isVerified` forced `false`. Sets session cookie. |
| `POST /api/auth/sign-in/email` | `{ email, password }` | Wrong credentials → error for toast. Sets session cookie. |
| `POST /api/auth/sign-in/social` | `{ provider: "google", callbackURL: "<CLIENT_URL>/dashboard" }` | Google accounts always get `role: "user"`, `isVerified: false`. Client follows the returned redirect URL. |
| `GET /api/auth/get-session` | cookie | Returns session + user including `role`, `phone`, `district`, `address`, `farmName`, `isVerified`; used by `useSession()` for navbar/guard/routing. |
| `POST /api/auth/update-user` | `{ name?, image?, phone?, district?, address?, farmName? }` | Cookie session. `email` is rejected by Better Auth; `role` and `isVerified` are rejected by our hooks (`403`). `image` must be an `http(s)` URL ≤ 500 chars. Session cookie is refreshed with the new user data. |
| `GET /api/auth/token` | cookie | Returns `{ token }` — the Bearer JWT. Called via `authClient.token()` (cached in memory until 60 s before `exp`). |
| `GET /api/auth/jwks` | none | Public JWK set used by `jose` `createRemoteJWKSet`. |
| `POST /api/auth/sign-out` | cookie | Invalidates session; client clears cached JWT and UI state. |

**Hook protections (implemented in `modules/auth/auth.ts` inside `betterAuth({...})`):**

1. `hooks.before` on `/sign-up/email`: enforce password regex (≥ 6, uppercase, lowercase); trim/normalize email and phone.
2. `hooks.before` on `/update-user`: reject with `403` if the body has own property `role` or `isVerified`.
3. `databaseHooks.user.create.before`: `role` kept only if `operator` (or `user`), all else → `user`; `isVerified = false`; operator requires trimmed non-empty `farmName`; non-operator `farmName = null`.
4. `databaseHooks.user.update.before`: reject any update payload containing `role` or `isVerified` (`APIError("FORBIDDEN", { message: "role and isVerified cannot be updated" })`).

### 5.1 `GET /api/users/me`

- **Auth:** `verifyToken` (any role).
- Loads the fresh user by `req.user.email` from MongoDB. Used by guards after reload, after Admin verifies an operator (no re-login needed), and to prefill profile/order defaults.
- **Response 200:** `{ success: true, user: UserSafe }`.
- **Errors:** `401` if token invalid or user no longer exists.

---

## 6. Buyer Endpoints (role `user`)

### 6.1 `POST /api/orders`

Creates a pre-order and initiates SSLCommerz. **The client never sends price, delivery charge, total, buyer name/email, operator, or status.**

**Request body**

```json
{
  "batchId": "675e1a2b3c4d5e6f7a8b9c0d",
  "quantityKg": 10,
  "buyerPhone": "01712345678",
  "deliveryDistrict": "Dhaka",
  "deliveryAddress": "House 12, Road 5, Dhanmondi, Dhaka"
}
```

| Field | Validation |
|---|---|
| `batchId` | required 24-hex ObjectId |
| `quantityKg` | integer, `>= batch.minOrderKg` |
| `buyerPhone` | BD mobile: `^(\+880|880|0)1[3-9]\d{8}$`; stored normalized as `01XXXXXXXXX` |
| `deliveryDistrict` | one of the 64 districts |
| `deliveryAddress` | trimmed string, 5–300 chars |

Unknown keys (including `totalAmount`, `pricePerKg`, `buyerEmail`, `status`) are stripped and ignored.

**Server sequence**

1. Load batch by `batchId` → `404` if missing.
2. Checks (all return `409` unless noted): `status !== 'open'` → `"Batch is not open for orders"`; `harvestDate <= now` → `"Ordering has closed for this harvest"`; `quantityKg < minOrderKg` → `400` (field error); `quantityKg > availableKg` → `"Only X kg left"` (if 0, `"This batch is sold out"`).
3. Build snapshot from DB user (`buyerName`, `buyerEmail` = lowercase `req.dbUser.email`) and batch (`batchTitle`, `cropName`, `image`, `harvestDate`, `operatorEmail`, `farmName`, `pricePerKg`, `deliveryCharge`). Compute `totalAmount = Math.round((quantityKg * pricePerKg + deliveryCharge) * 100) / 100`.
4. Generate unique `tranId`: `KH-<base36 timestamp>-<6 uppercase hex>` (≤ 30 chars). Insert order `{ status: "pending", paymentStatus: "unpaid", tranId }`.
5. Call SSLCommerz init (`POST https://sandbox.sslcommerz.com/gwprocess/v4/api.php`, form-encoded) with server-only store credentials, `total_amount = totalAmount`, `currency = "BDT"`, `tran_id`, `success_url = ${SERVER_URL}/api/payments/success`, `fail_url = ${SERVER_URL}/api/payments/fail`, `cancel_url = ${SERVER_URL}/api/payments/cancel`, customer fields from order/buyer, product fields from batch, `value_a = order._id`. Accept only `status === "SUCCESS"`, a non-empty `GatewayPageURL` on `https://*.sslcommerz.com`.
6. On init failure/timeout/invalid response: set order `status: "failed"` (paymentStatus stays `unpaid`, no payment record) and return `502 { success:false, message:"Payment gateway is unavailable. Please try again." }`.
7. On success return `201`. **Pending orders do not reserve stock.**

**Response 201**

```json
{
  "success": true,
  "orderId": "675e2b3c4d5e6f7a8b9c0d1e",
  "tranId": "KH-M9X2K1-4F9A2C",
  "totalAmount": 1260,
  "gatewayUrl": "https://sandbox.sslcommerz.com/gwprocess/v4/..."
}
```

The client redirects with `window.location.assign(gatewayUrl)` and disables double-submit while pending. Two simultaneous paid orders are made safe by the payment finalisation (Challenge 4), not by reserving stock here.

**Errors:** `400` validation; `401`; `403` (non-buyer); `404` batch; `409` closed/harvest passed/sold out/insufficient kg; `502` gateway init failure.

### 6.2 `GET /api/orders/my`

- **Auth:** `verifyToken`, `verifyUser`. Scope: `buyerEmail = req.dbUser.email`.
- **Query:** `status` optional (one of `pending|confirmed|dispatched|delivered|failed|cancelled`); `page` default 1; `limit` default 20, max 100.
- Sort: `createdAt: -1, _id: -1`.
- **Response 200:** `{ success: true, orders: OrderBuyerView[], total, page, limit, totalPages }`.
- UI filter "All" omits `status` (so `pending` orders appear under All); other filter tabs pass their status (`confirmed`, `dispatched`, `delivered`, `cancelled`, `failed`). Status filter + pagination are server-side.

### 6.3 `GET /api/orders/my/stats`

- **Auth:** `verifyToken`, `verifyUser`. Aggregation `$match { buyerEmail }` → `$group`:
  - `totalOrders`: count of all buyer orders
  - `activeOrders`: count where `status ∈ ["confirmed", "dispatched"]`
  - `totalKgPurchased`: `$sum` of `quantityKg` where `paymentStatus === "paid"`
  - `totalSpent`: `$sum` of `totalAmount` where `paymentStatus === "paid"`
- **Response 200:** `{ success: true, totalOrders, activeOrders, totalKgPurchased, totalSpent }` (all `0` when no orders).

### 6.4 `GET /api/orders/:id`

- **Auth:** `verifyToken`, `verifyUser`. Query `{ _id: id, buyerEmail: req.dbUser.email }`; invalid format, missing, or not owned → `404`.
- Used by `/payment/success`, `/payment/fail`, `/payment/cancel` (they trust only `orderId` and derive state from the DB order, not from `result` query hints).
- **Response 200:** `{ success: true, order: OrderBuyerView }`.
- Payment result page loads this buyer-scoped order and uses its stored status as authoritative; query-string `result=confirmed` alone never confirms a payment. A paid real order shows confirmation; `cancelled/refund_pending` explains the sold-out refund; pending/unpaid shows processing only when the callback hint is `processing`, otherwise an unknown/not-confirmed message. Fixture orders are always labelled as seeded examples, not real payments.

### 6.5 `GET /api/payments/my`

- **Auth:** `verifyToken`, `verifyUser`. Scope: `buyerEmail = req.dbUser.email`.
- **Query:** `status` optional (`VALID|FAILED|CANCELLED`); `page` default 1; `limit` default 20, max 100. Sort `createdAt: -1, _id: -1`.
- **Response 200:** `{ success: true, payments: PaymentBuyerView[], total, page, limit, totalPages }`.

### 6.6 `POST /api/ai/chat`

- **Auth:** `verifyToken`, `verifyUser` (buyers only). Additional in-memory per-user sliding-window rate limit: 10 requests / minute → `429`.
- **Request:** `{ "message": "I need 10 kg of good mango in Dhaka this month" }` — trimmed, 1–500 chars.
- **Server behaviour:** load up to 20 batches where `status: "open"`, `availableKg: { $gt: 0 }`, `harvestDate: { $gt: now }`, sorted by `harvestDate` and `_id`; if none exist, return a deterministic reply without calling Gemini. Otherwise call Gemini via `modules/ai/gemini.client.ts` (`@google/genai` Interactions API, model `GEMINI_MODEL`, system instruction from `ai.prompt.ts`) with the buyer's message plus the live catalog (id, title, crop, category, district, farm, harvest date, price/kg, min order, delivery charge, available kg, description ≤ 160 chars). No personal data is sent. The call is stateless (`store: false`), has a 25-second timeout, and returns validated non-empty plain text (≤ 4,000 chars); the prompt requires batch-specific facts to come only from the supplied catalog.
- **Response 200:** `{ success: true, reply: "…" }`.
- **Errors:** `400` invalid message; `401`; `403` non-buyer; `429` rate limit (`"Too many requests. Please wait a moment and try again."`); `502` Gemini/API or invalid response; `503` quota, upstream busy, or timeout (`"The AI assistant is busy right now. Please try again in a minute."`). Errors never include the API key or upstream raw body.

---

## 7. Operator Endpoints (role `operator`)

### 7.1 `GET /api/operator/stats`

- **Auth:** `verifyToken`, `verifyOperator`. Scope: `operatorEmail = req.dbUser.email`.
- **Aggregations:**
  - Batches: `$match { operatorEmail }` → `$group { totalBatches: $sum 1, openBatches: $sum cond(status==='open') }`
  - Orders: `$match { operatorEmail, paymentStatus: "paid" }` → `$group { totalKgSold: $sum "$quantityKg" }`
  - Payments: `$match { operatorEmail, status: "VALID", isTestFixture: { $ne: true } }` → `$group { totalRevenue: $sum "$amount" }`
- **Response 200:** `{ success: true, totalBatches, openBatches, totalKgSold, totalRevenue }` (zeros when empty).

### 7.2 `GET /api/operator/batches`

- **Auth:** `verifyToken`, `verifyOperator`. Scope: `operatorEmail = req.dbUser.email`.
- **Query:** `status` optional (`open|dispatched|delivered|cancelled`); `page` default 1; `limit` default 20, max 100.
- Sort `createdAt: -1, _id: -1`. Each item is `BatchView` **with** `operatorEmail`.
- **Response 200:** `{ success: true, batches: BatchView[], total, page, limit, totalPages }`.

### 7.3 `POST /api/batches`

- **Auth:** `verifyToken`, `verifyVerifiedOperator` (verified operator only; unverified → `403 { success:false, message:"Operator account is awaiting admin verification" }`).
- **Request body**

```json
{
  "cropId": "675d9f2c1a2b3c4d5e6f7a8b",
  "title": "Rajshahi Himsagar Mango, early harvest",
  "description": "Hand-picked at 80% maturity from Bagha orchards; packed in ventilated crates.",
  "image": "https://images.unsplash.com/photo-1553279768-865429fa0078?w=1200",
  "district": "Rajshahi",
  "harvestDate": "2027-06-10",
  "totalKg": 500,
  "pricePerKg": 120,
  "minOrderKg": 5,
  "deliveryCharge": 60
}
```

**Validation**

| Field | Rule |
|---|---|
| `cropId` | 24-hex; crop must exist (`404`) and be `isActive: true` (`409 "Crop is inactive…"`) |
| `title` | trimmed 4–120 |
| `description` | trimmed 10–2000 |
| `image` | valid `http(s)` URL, ≤ 500 chars |
| `district` | one of 64 districts |
| `harvestDate` | `YYYY-MM-DD`; must be **strictly after today** in Asia/Dhaka; converted to end-of-day Asia/Dhaka instant |
| `totalKg` | integer 1–1,000,000 |
| `pricePerKg` | number > 0, ≤ 1,000,000, at most 2 decimals |
| `minOrderKg` | integer ≥ 1 and ≤ `totalKg` |
| `deliveryCharge` | number ≥ 0, ≤ 100,000, at most 2 decimals |

- Server copies `cropName`, `category` from the crop and `operatorEmail`, `operatorName`, `farmName` from `req.dbUser`; sets `availableKg = totalKg`, `status = "open"`. Client cannot send `availableKg`, `status`, operator info or timestamps.
- **Response 201:** `{ success: true, batch: BatchView }` (owned view with `operatorEmail`).
- **Errors:** `400`, `401`, `403` (wrong role or unverified), `404` crop, `409` inactive crop.

### 7.4 `PATCH /api/batches/:id`

- **Auth:** `verifyToken`, `verifyVerifiedOperator`. Lookup is scoped: `{ _id: id, operatorEmail: req.dbUser.email }` → missing/not owned is `404`.
- Only when the batch is `open` (`409 "Only open batches can be edited"`).
- **Request body:** any subset of `{ cropId, title, description, image, district, harvestDate, totalKg, pricePerKg, minOrderKg, deliveryCharge }`; same field rules as create. `cropId` when **provided** must reference an active crop (omit it to leave the crop/snapshots unchanged). At least one field required.
- **`totalKg` rule (race-safe):** let `delta = newTotalKg − current.totalKg`; `newTotalKg` must be ≥ kg already sold (`totalKg − availableKg`). Update with one conditional `findOneAndUpdate`:
  - filter `{ _id, operatorEmail, status: "open", ...(delta < 0 ? { availableKg: { $gte: -delta } } : {}) }`
  - update `{ $set: { ...changedFields, ...(cropChanged ? { cropName, category } : {}) }, $inc: { totalKg: delta, availableKg: delta } }`
  - ensures `soldKg` is invariant and a concurrent payment cannot push `availableKg` below 0. `null` → re-read; `404` if gone/not owned, otherwise `409` (state/stock changed, refresh and retry).
- `minOrderKg` must be ≤ resulting `totalKg`. If `harvestDate` provided, it must be a future date (Asia/Dhaka).
- **Response 200:** `{ success: true, batch: BatchView }` (owned view).
- **Errors:** `400`, `401`, `403`, `404`, `409` (not open, totalKg below sold, minOrderKg > totalKg, inactive crop, concurrent change).

### 7.5 `DELETE /api/batches/:id`

- **Auth:** `verifyToken`, `verifyVerifiedOperator`. Scoped `{ _id, operatorEmail: req.dbUser.email }`; not owned/missing → `404`.
- **Guard (decision D5):** block with `409` if any order for the batch has `status ∈ ["pending", "confirmed", "dispatched", "delivered"]` (protects in-flight payments and active buyers; stricter than the literal "no confirmed orders" rule). Orders that are only `failed` / `cancelled` (including `cancelled/refund_pending`, with payments retained) do not block deletion. Public/owned references disappear; order/payment snapshots keep their history.
- **Response 200:** `{ success: true, message: "Batch deleted" }`.
- **Errors:** `400`, `401`, `403`, `404`, `409`.

### 7.6 `PATCH /api/batches/:id/status`

- **Auth:** `verifyToken`, `verifyVerifiedOperator`. Scoped `{ _id, operatorEmail: req.dbUser.email }`; not owned/missing → `404`.
- **Request:** `{ "status": "dispatched" | "delivered" | "cancelled" }`.
- **Allowed transitions (state machine):**

| Current | Requested | Atomic claim | Order cascade after claim |
|---|---|---|---|
| `open` | `dispatched` | `findOneAndUpdate({ _id, operatorEmail, status: "open" }, { $set: { status: "dispatched" } }, { new: true })` | `Order.updateMany({ batchId, operatorEmail, status: "confirmed" }, { $set: { status: "dispatched" } })` |
| `dispatched` | `delivered` | `… status: "dispatched" → "delivered"` | `Order.updateMany({ batchId, operatorEmail, status: "dispatched" }, { $set: { status: "delivered" } })` |
| `open` | `cancelled` | `… status: "open" → "cancelled"` | `Order.updateMany({ batchId, operatorEmail, status: "confirmed" }, { $set: { status: "cancelled", paymentStatus: "refund_pending" } })`; then `Order.updateMany({ batchId, operatorEmail, status: "pending", paymentStatus: "unpaid" }, { $set: { status: "cancelled" } })` |

- Any other transition (`delivered`/`cancelled` final, skipping a state, requesting `open`) → `409` with message naming the allowed next state(s).
- If the conditional claim returns `null` (state changed concurrently or wrong owner) → `404` if gone/not owned, otherwise `409 "Batch status changed — refresh and try again"`. **The cascade runs only after a successful claim**, so two concurrent transitions cannot both apply. A late VALID payment callback still finalises an unpaid order that was cancelled with the batch.
- `availableKg` is **not** restored on cancellation (refund tracking has no `REFUNDED` state; payments remain `VALID`).
- **Response 200:** `{ success: true, batch: BatchView, ordersUpdated: <number> }` (sum of modified counts).
- **Errors:** `400` invalid target status, `401`, `403`, `404`, `409` invalid transition/concurrent change.

### 7.7 `GET /api/batches/:id/orders`

- **Auth:** `verifyToken`, `verifyOperator` (reads do not require `isVerified`; ownership scopes by email). First load the batch with `{ _id: id, operatorEmail: req.dbUser.email }`; missing/not owned → `404` (another operator's batch cannot be read). Invalid id → `400`/`404` (use `404` for uniform ownership hiding).
- **Response 200:**

```json
{
  "success": true,
  "batch": {
    "_id": "675e1a2b3c4d5e6f7a8b9c0d",
    "title": "Rajshahi Himsagar Mango, early harvest",
    "cropName": "Himsagar Mango",
    "image": "https://…",
    "harvestDate": "2027-06-10T17:59:59.999Z",
    "totalKg": 500,
    "availableKg": 420,
    "pricePerKg": 120,
    "status": "open"
  },
  "summary": {
    "totalOrders": 7,
    "totalKgSold": 80,
    "kgLeft": 420,
    "revenue": 9660
  },
  "orders": [ /* OrderOperatorView[] sorted createdAt desc, includes all statuses */ ]
}
```

- `summary.totalOrders` = count of all orders for the batch (all statuses); `totalKgSold` = sum of `quantityKg` where `paymentStatus === "paid"`; `kgLeft = batch.availableKg`; `revenue` = sum of `payments.amount` where `batchId` matches and `status === "VALID"` (R7). All aggregations via `$match`/`$group`/`$sum`.

---

## 8. Admin Endpoints (role `admin`)

### 8.1 `GET /api/admin/stats`

- **Auth:** `verifyToken`, `verifyAdmin`. Read-only aggregations:
  - Users: `totalUsers`, `totalOperators` (`role === "operator"`), `pendingOperators` (`role === "operator" && isVerified === false`)
  - Batches: `totalBatches` (`countDocuments` / `$count`)
  - Payments: `$match { status: "VALID", isTestFixture: { $ne: true } }` → `$group { totalRevenue: $sum "$amount" }`
  - Chart: `$match { status: "VALID", isTestFixture: { $ne: true } }` → `$lookup` from `batches` on `batchId` → `$unwind` → `$group { _id: "$batch.category", revenue: $sum "$amount" }`; service merges the six canonical categories in fixed order, zero-filling missing ones.
- **Response 200:**

```json
{
  "success": true,
  "totalUsers": 7,
  "totalOperators": 3,
  "pendingOperators": 1,
  "totalBatches": 12,
  "totalRevenue": 48250,
  "revenueByCategory": [
    { "category": "Fruit", "revenue": 24000 },
    { "category": "Vegetable", "revenue": 8000 },
    { "category": "Rice & Grain", "revenue": 6200 },
    { "category": "Fish", "revenue": 5400 },
    { "category": "Honey & Dairy", "revenue": 2650 },
    { "category": "Spice", "revenue": 2000 }
  ]
}
```

### 8.2 `GET /api/admin/crops`

- **Auth:** `verifyToken`, `verifyAdmin`. Returns all crops (active + inactive) sorted by `category`, then `name`, with `batchCount` computed by `Batch.aggregate([{ $group: { _id: "$cropId", count: { $sum: 1 } } }])` merged in.
- **Response 200:** `{ success: true, crops: (CropView & { batchCount: number })[] }`.

### 8.3 `POST /api/crops`

- **Auth:** `verifyToken`, `verifyAdmin`.
- **Request body:** `{ "name": "Himsagar Mango", "category": "Fruit", "image": "https://…", "season": "May to July", "description": "…", "isActive": true }`.
- **Validation:** `name` trimmed 2–80, unique case-insensitively (`409 "A crop with this name already exists"`); `category` one of the 6; `image` valid `http(s)` URL ≤ 500; `season` trimmed 1–80; `description` trimmed 1–500; `isActive` optional boolean default `true`.
- **Response 201:** `{ success: true, crop: CropView }`.
- **Errors:** `400`, `401`, `403`, `409` duplicate name.

### 8.4 `PATCH /api/crops/:id`

- **Auth:** `verifyToken`, `verifyAdmin`. Partial update of any crop field (`name`, `category`, `image`, `season`, `description`, `isActive`); same validation as create; name change checks case-insensitive uniqueness; activate/deactivate uses `{ isActive }`.
- Editing a crop **does not** rewrite existing batches' `cropName`/`category` snapshots (R5). Deactivating hides the crop from `GET /api/crops` (new batches) but leaves existing batches untouched.
- **Response 200:** `{ success: true, crop: CropView }` (invalid/missing id → `404`; duplicate name → `409`).

### 8.5 `DELETE /api/crops/:id`

- **Auth:** `verifyToken`, `verifyAdmin`.
- If `Batch.exists({ cropId: id })` (any batch, any status) → `409` with message `"Crop is used by N batch(es). Deactivate it instead."`. Missing id → `404`.
- **Response 200:** `{ success: true, message: "Crop deleted" }`.

### 8.6 `GET /api/admin/users`

- **Auth:** `verifyToken`, `verifyAdmin`.
- **Query:** `role` optional (`user|operator|admin`), `page` default 1, `limit` default 20 max 100. Sort `createdAt: -1, _id: -1`.
- **Response 200:** `{ success: true, users: UserSafe[], total, page, limit, totalPages }`. Never select/return account or session data.

### 8.7 `PATCH /api/admin/users/:id/verify`

- **Auth:** `verifyToken`, `verifyAdmin`.
- **Request:** `{ "isVerified": true }` or `{ "isVerified": false }` (strict boolean).
- Target must exist (`404`) and have `role === "operator"` (else `400 "Only operator accounts can be verified"`). Writes directly via Mongoose `User.updateOne({ _id, role: "operator" }, { $set: { isVerified } })`. Because every role middleware and `/api/users/me` read fresh from DB, the change takes effect on the operator's next request without re-login.
- **Response 200:** `{ success: true, user: UserSafe }`.

### 8.8 `GET /api/admin/batches`

- **Auth:** `verifyToken`, `verifyAdmin`.
- **Query:** `status` optional (`open|dispatched|delivered|cancelled`); `page` default 1; `limit` default 20, max 100. Sort `createdAt: -1, _id: -1`.
- **Response 200:** `{ success: true, batches: BatchView[] (includes operatorEmail), total, page, limit, totalPages }`.

### 8.9 `GET /api/admin/payments`

- **Auth:** `verifyToken`, `verifyAdmin`.
- **Query:** `status` optional (`VALID|FAILED|CANCELLED`); `page` default 1; `limit` default 20, max 100. Sort `createdAt: -1, _id: -1`.
- `totalValidRevenue` is **always** the sum of `amount` for all real `status: "VALID"` payments (`isTestFixture != true`, independent of the status filter/page) and is displayed above the table.
- **Response 200:**

```json
{
  "success": true,
  "payments": [ /* PaymentAdminView[] */ ],
  "total": 14,
  "page": 1,
  "limit": 20,
  "totalPages": 1,
  "totalValidRevenue": 48250
}
```

---

## 9. Payment Callback Endpoints (SSLCommerz → Server)

These are unauthenticated browser redirects/POSTs from SSLCommerz; they are **not** JWT-protected. Security comes from (a) SSLCommerz Validation API check on success, (b) server-side order/amount match, (c) unique partial index idempotency, (d) MongoDB transaction covering payment insertion, conditional stock deduction, and order finalization, (e) state guards for fail/cancel. Body is `application/x-www-form-urlencoded` (parsed by `express.urlencoded`, 100 kb limit).

### 9.1 `POST /api/payments/success`

**Form fields used:** `tran_id`, `val_id`, `status`, `amount`, `currency`, `card_type`, `card_brand` (others ignored). Handler algorithm (authoritative details in `ARCHITECTURE.md §9.4`):

1. `tran_id` missing → `400` JSON `{ success:false, message:"Missing tran_id" }`. Load `Order.findOne({ tranId })`; not found → `303 ${CLIENT_URL}/payment/fail?reason=unknown_order`. Order already `paymentStatus === "paid"` → `303 …/payment/success?orderId=<order._id>&result=confirmed` (idempotent fast path).
2. `val_id` missing → `303 …/payment/fail?orderId=<order._id>&reason=missing_parameters`.
3. Call `GET https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php?val_id=…&store_id=…&store_passwd=…&format=json&v=1` with timeout.
   - Accept only `status ∈ {"VALID","VALIDATED"}` **and** `String(tran_id) === order.tranId` **and** validation id match **and** `currency === "BDT"` **and** `abs(Number(amount) − order.totalAmount) < 0.01`. Any mismatch → order untouched, `303 …/payment/success?orderId=<order._id>&result=unknown`.
   - Validator network/timeout → order untouched (stays `pending`), `303 …/payment/success?orderId=<order._id>&result=processing`.
   - Fixture order → no payment or stock mutation; result remains unknown.
4. In a MongoDB transaction, re-read the order to handle races, then insert a `Payment { orderId, batchId, tranId, valId, amount: order.totalAmount, currency: "BDT", status: "VALID", isTestFixture: false, cardType: result.card_type || result.card_brand || "N/A", buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName }`. The unique partial index `{ tranId: 1 }` where `status: "VALID"` decides the winner.
   - Duplicate key (`11000`) → another callback already claimed; **never decrement stock again**. Re-read the order; redirect using its persisted status.
5. Conditionally decrement stock in the same transaction:
   ```js
   const updated = await Batch.findOneAndUpdate(
     { _id: order.batchId, status: 'open', availableKg: { $gte: order.quantityKg } },
     { $inc: { availableKg: -order.quantityKg } },
     { new: true }
   );
   ```
6. Finalize the order in the same transaction: a stock match → `confirmed/paid`; no match → `cancelled/refund_pending`. In the latter case the `VALID` payment record is **kept** for refund. A failed finalization aborts the transaction so the payment cannot remain recorded without the corresponding stock/order outcome.
   - Late valid payment for an order already marked `failed` or `cancelled/unpaid` still runs steps 4–6 (can become `confirmed/paid` or `cancelled/refund_pending`). A batch `cancelled` status makes the batch filter fail, so the payment resolves to `refund_pending`.
7. No JSON body on the normal path; `303` with `Location` header to the client origin only (built from `CLIENT_URL`, never from request input — no open redirect).

**Redirect outcomes**

| Condition | Location |
|---|---|
| Confirmed & stock decremented | `${CLIENT_URL}/payment/success?orderId=<id>&result=confirmed` |
| Valid payment, stock not acquired / batch not open | `${CLIENT_URL}/payment/success?orderId=<id>&result=refund_pending` |
| Duplicate valid callback, order still unpaid | `${CLIENT_URL}/payment/success?orderId=<id>&result=processing` |
| Unknown `tran_id` | `${CLIENT_URL}/payment/fail?reason=unknown_order` |
| Missing `val_id` or validation mismatch | `${CLIENT_URL}/payment/success?orderId=<id>&result=unknown` |
| Validator network error | `${CLIENT_URL}/payment/success?orderId=<id>&result=processing` |

### 9.2 `POST /api/payments/fail` and `POST /api/payments/cancel`

- Body fields used: `tran_id`, `card_type`, `card_brand` (others ignored). `tran_id` missing → `400`.
- Order not found → `303 ${CLIENT_URL}/payment/fail?reason=unknown_order` (or `/payment/cancel?reason=unknown_order`).
- If order is already `paid` (or dispatched/delivered) **or** a `VALID` payment exists for the `tranId` → make no changes; `303 …/payment/success?orderId=<id>&result=confirmed` (or `result=processing` if a VALID exists for an order that still reads unpaid). Never mark a paid/valid order failed.
- Otherwise: insert a `FAILED` (fail) or `CANCELLED` (cancel) payment record only if no record with this `tranId` and status `VALID|FAILED|CANCELLED` already exists — fields `{ orderId, batchId, tranId, valId: "", amount: order.totalAmount, currency: "BDT", status, cardType: body.card_type || "N/A", buyerEmail, operatorEmail, cropName }`. If order is `pending/unpaid`, set `status: "failed"` (paymentStatus stays `unpaid`). Order already `failed`/`cancelled` → no-op. Then `303 ${CLIENT_URL}/payment/fail?orderId=<id>` or `${CLIENT_URL}/payment/cancel?orderId=<id>`.
- Spoofing a fail/cancel callback can at worst mark an unpaid pending order `failed`; no money/stock changes and a later valid success callback can still finalise the order (R6). No auth header is expected from SSLCommerz.

---

## 10. Page → API Map (client implementation reference)

| Page / component | API calls |
|---|---|
| Root layout / Navbar | `authClient.useSession()`; logout `authClient.signOut()` |
| Home `/` | `GET /api/batches?inStock=true&sort=newest&limit=6`, `GET /api/crops` (server-side `fetch` with revalidate) |
| `/batches` | `GET /api/batches?search&category&district&sort&page&limit=9` (publicFetch) |
| `/batches/[id]` | `GET /api/batches/:id`; `PreOrderPanel`: `useSession` + `GET /api/users/me` + `POST /api/orders` |
| `/login`, `/register` | `authClient.signIn.email`, `authClient.signIn.social`, `authClient.signUp.email`; after auth `GET /api/auth/token` |
| `/payment/success|fail|cancel` | `GET /api/orders/:id` (buyer) |
| `/dashboard` redirect | `useSession` + `GET /api/users/me` |
| `/dashboard/user` | `GET /api/orders/my/stats` |
| `/dashboard/user/orders` | `GET /api/orders/my?status&page&limit` |
| `/dashboard/user/payments` | `GET /api/payments/my?page&limit` |
| `/dashboard/operator` | `GET /api/operator/stats`, `GET /api/users/me` |
| `/dashboard/operator/add-batch` | `GET /api/crops`, `POST /api/batches`, `GET /api/users/me` |
| `/dashboard/operator/my-batches` | `GET /api/operator/batches?page&limit`, `PATCH /api/batches/:id`, `DELETE /api/batches/:id`, `PATCH /api/batches/:id/status`, `GET /api/crops` |
| `/dashboard/operator/my-batches/[id]` | `GET /api/batches/:id/orders` |
| `/dashboard/admin` | `GET /api/admin/stats` |
| `/dashboard/admin/crops` | `GET /api/admin/crops`, `POST /api/crops`, `PATCH /api/crops/:id`, `DELETE /api/crops/:id` |
| `/dashboard/admin/users` | `GET /api/admin/users?role&page&limit`, `PATCH /api/admin/users/:id/verify` |
| `/dashboard/admin/batches` | `GET /api/admin/batches?status&page&limit` |
| `/dashboard/admin/transactions` | `GET /api/admin/payments?status&page&limit` |
| `/dashboard/profile` | `useSession` + `GET /api/users/me`, `authClient.updateUser`, `useSession().refetch()` |
| `/assistant` | `POST /api/ai/chat` (buyer only) |

All protected calls go through `apiFetch` (Bearer JWT, one-time refresh on 401). Public calls use plain `fetch`/`publicFetch` without credentials.

---

## 11. Deferred / Optional Endpoints (not in MVP unless approved)

| Endpoint | Decision | Notes |
|---|---|---|
| `POST /api/payments/ipn` | D7 | Server-to-server SSLCommerz IPN; would validate and finalise idempotently using the same claim/finalise helper, plus reconciliation for stale pending orders. Only if D7 option B is approved. |
| `POST /api/ai/batch-description` | D8 | `verifyToken`, `verifyVerifiedOperator`; body `{ cropName, district, keywords }` → `{ success:true, description }`; Gemini draft description for Add Batch form. Only if approved as optional enhancement. |
| Other optional features (rating/review, invoice PDF, Bangla/English toggle, dark mode) | D8 | Not part of this API contract; would require approval and (for reviews) careful treatment of the exactly-five-collections rule. |

---

## 12. Cross-Cutting Behaviour Checklist

- Every protected route runs `verifyToken` **before** parsing business rules; `401` is distinguishable from `403`.
- Batch writes enforce **verified operator** and **ownership**; batch order reads enforce operator role and ownership; buyer reads scope by `buyerEmail`; admin routes scope by role only.
- Zod strips unknown keys (`strict()` where appropriate) before services; services never accept `req.body` directly into Mongoose queries/filters.
- Batch `status` and stock only change through the conditional updates in §6.1, §7.4, §7.6 and §9.1; never `find → modify → save` for `availableKg`/`totalKg`.
- All success/error payloads match §1.2; all tests in `TASK_TRACKER.md` (permission matrix, C1–C4, payment states) are executed against this contract.
