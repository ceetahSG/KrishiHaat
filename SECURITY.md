# KrishiHaat — Security & Threat Model

> **Version:** 1.1 (Approved 2026-12-26) · **Date:** 2026-12-26
> **Revision (v1.1):** auth module path `modules/auth/auth.ts`; D1–D10 recorded as approved (2026-12-26); repository names `krishihaat-client`/`krishihaat-server`.
> **Status:** Documentation only — controls described here are implemented during development and verified via `TASK_TRACKER.md §11`.
> **Companions:** [ARCHITECTURE](./ARCHITECTURE.md) (§5 auth, §9 payments, §10 AI) · [API_SPEC](./API_SPEC.md) · [DATABASE](./DATABASE.md) · [ENVIRONMENT](./ENVIRONMENT.md)

---

## 1. Security Objectives & Assets

KrishiHaat handles money, pre-orders, personal data and a farmer marketplace. The security goals are:

| Objective | What must hold |
|---|---|
| **Correct authorization** | Buyers, operators and admins can only read/write what their role and ownership allow. Only verified operators can create/change/delete batches. Nobody can self-promote to operator/admin or self-verify. |
| **Payment integrity** | Only server-computed totals are charged. Orders are marked paid only after SSLCommerz server-side validation with matching `tran_id`, `val_id`, currency and amount. Replaying callbacks never double-counts money or stock. |
| **No overselling** | `batches.availableKg` never goes below 0, even when two buyers pay for the last kg at the same instant. |
| **Data protection** | Personal data (email, phone, address) is visible only to its owner, the operator handling the order, and the admin. Secrets never reach the browser, logs, or repository. |
| **AI safety & cost control** | The Gemini key is server-only; the AI is buyer-only, rate-limited, grounded only in public open-batch data, and cannot write to the database. |
| **Availability & low dependencies** | Payload/page caps, timeouts, rate limits and a small dependency footprint reduce abuse surface. |
| **Safe failure** | Invalid tokens → 401, wrong roles → 403, not-owned resources → 404, validation/business conflicts → 400/409, unexpected errors → generic 500 with no internals. |

**Assets:** user accounts and sessions; Better Auth signing keys (`jwks`); JWT signing/verification material; `.env` secrets (`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `SSLCOMMERZ_STORE_PASSWD`, `GEMINI_API_KEY`, `MONGODB_URI`); order/payment/stock records; buyer PII; the exactly-five-collections data model.

---

## 2. Trust Boundaries & Assumptions

```
UNTRUSTED                     │  TRUSTED (server-side)                         │  THIRD PARTIES
Browser (Next.js client)      │  Express API on Render                         │  MongoDB Atlas
- any user can edit JS,       │  - verifyToken / role middlewares              │  Google OAuth
  requests, URL params        │  - Zod validation                              │  SSLCommerz sandbox
- Better Auth session cookie  │  - services (pricing, stock, state machine)    │  Google Gemini API
- JWT held in memory only     │  - Better Auth instance (auth + JWKS)          │
                              │  - Mongo (5 app collections + auth collections)│
```

1. **The Express API is the only security boundary.** Every business and authorization rule is enforced there. Next.js `AuthGuard`/`RoleGuard` and hidden buttons are UX only.
2. **Never trust client-supplied identity/authority/money/stock:** emails, role, `isVerified`, operator fields, batch status, `availableKg`, `pricePerKg` (on orders), `deliveryCharge` (on orders), `totalAmount`, payment status, `valId`.
3. **Browser requests to the API cross-origin** are allowed only from `CLIENT_URL` with credentials. Session cookie is handled by Better Auth; our API endpoints never read it.
4. **Third parties:** SSLCommerz hosted checkout handles card data (no card numbers touch our server); our callbacks are validated via SSLCommerz's server-side Validation API. Google OAuth provides identity; Gemini receives only the buyer message and public open-batch fields.
5. **Database:** MongoDB Atlas replica set; least-privilege DB user; Render egress allowed; connection string only in server env.

---

## 3. Authentication

### 3.1 Better Auth configuration (server-side, `modules/auth/auth.ts`)

| Control | Implementation |
|---|---|
| Adapter | `mongodbAdapter(db, { client })` from `@better-auth/mongo-adapter`; shared native `MongoClient`; transactions supported on Atlas replica set. `user: { modelName: "users" }` maps accounts to the required `users` collection; auth-owned collections (`session`, `account`, `verification`, `jwks`) are not application collections. |
| Password storage | Better Auth credential provider hashes with scrypt in `account`; plaintext passwords are never stored/logged. `emailAndPassword: { enabled: true, minPasswordLength: 6, maxPasswordLength: 128, requireEmailVerification: false }`. |
| Password policy | ≥ 6 chars, ≥ 1 uppercase, ≥ 1 lowercase. Validated client-side (field errors) and server-side in `hooks.before` on `/sign-up/email` using `createAuthMiddleware` → `throw new APIError("BAD_REQUEST", { message })`. Max 128 chars to avoid hash DoS. |
| Google OAuth | `socialProviders.google` with `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`; redirect URI `${BETTER_AUTH_URL}/api/auth/callback/google`. Google users always receive `role: "user"`, `isVerified: false`, `farmName: null` via create hook. |
| Account linking | `account.accountLinking = { enabled: true, disableImplicitLinking: true }` (**D4**). With email verification disabled (R10), implicit same-email linking would let an attacker pre-register a victim's email with a password and later access the victim's Google sign-in; `disableImplicitLinking` rejects that with `account_not_linked` (toast: "Use email & password to log in"). |
| Email verification / reset | Out of MVP scope (R10 / **D9**). Trade-off: sign-up emails are not proven; operators are manually verified by Admin; Google emails are verified by Google. If email infrastructure is added later, enable verification + reset flows. |
| Sessions | Better Auth session cookie: `httpOnly`, `secure` in production, `sameSite: "none"` in production (cross-origin Vercel ↔ Render) / `"lax"` in local dev, `path: "/"`; `trustedOrigins: [CLIENT_URL]`. `app.set("trust proxy", 1)` for correct client IP/secure cookies behind Render. Session expiry defaults to Better Auth's settings (7 days, rolling refresh); sign-out deletes the session and cookie. |
| Rate limiting | Better Auth's built-in limiter retained (enabled in production by default, in-memory storage). Login/sign-up abuse is also limited by the small single-instance Render deployment; see residual risks. |
| Admin bootstrap | **No API creates or promotes an admin.** `seed.ts` signs up the admin via `auth.api.signUpEmail` (create hook stores `role: "user"`) then `User.updateOne({ email }, { $set: { role: "admin" } })` directly. The admin password is set in the seed script/env and printed only to the operator running the seed; documented as a test credential in README per assignment. |

**Cookie / cross-site note (D1):** Option A (**D1-A, approved 2026-12-26**) uses cross-origin cookies with `SameSite=None; Secure` in production. Safari ITP and some privacy modes can block third-party cookies; if that is unacceptable, option B (Vercel `/api/*` rewrite proxy so the browser talks only to the client origin, first-party cookies) is the documented fallback. Both keep Better Auth on Express and `/api/auth/*` paths; only the `BETTER_AUTH_URL`/proxy configuration changes.

### 3.2 Role & verification escalation defenses

Verified against Better Auth 1.7.32 source:
- `user.additionalFields` are parsed on **both** create and `/update-user` when `input: true`; `input: false` fields are rejected on update and receive their default on create.
- `databaseHooks.user.create.before` and `update.before` may modify `data` or throw; `hooks.before` with `createAuthMiddleware` sees `ctx.path`/`ctx.body`.

| Control | Prevention |
|---|---|
| Admin cannot be self-selected at registration | `role` has `input: true` (needed for `user`/`operator` choice); `databaseHooks.user.create.before` keeps only `"operator"` and `"user"`, coercing anything else (including `"admin"`, arrays, null, missing) to `"user"`. Requirement: anything other than `user`/`operator` → saved as `user`. |
| `role`/`isVerified` cannot be changed through profile update | `hooks.before` on `/update-user` rejects requests whose body contains own keys `role` or `isVerified` with `403`. Defense in depth: `databaseHooks.user.update.before` throws `APIError("FORBIDDEN", { message: "role and isVerified cannot be updated" })` if an update payload carries either key. (No Better Auth flow in MVP legitimately updates these fields; Admin verification writes via Mongoose.) |
| `isVerified` cannot be set at sign-up | `isVerified` has `input: false`, default `false`; create hook forces `isVerified: false` even if seed/internal callers pass it accidentally. Only `PATCH /api/admin/users/:id/verify` (JWT + `verifyAdmin`, target `role: "operator"`) writes it, directly through Mongoose `User.updateOne`. |
| Operator cannot self-verify or verify others | No self-service endpoint; `verifyAdmin` checks DB role fresh per request. Admin verify endpoint accepts only target `role === "operator"` and only the boolean `isVerified`. |
| Role change after registration | None. Users cannot change role via profile, auth hooks, or any endpoint. A user/operator can never become admin except by direct DB seed. |
| Unverified operator cannot create/modify batches | `verifyVerifiedOperator` loads DB user by token email and requires `role === "operator" && isVerified === true`. Re-checked on every request, so an Admin unverify blocks writes immediately without waiting for token expiry. Unverified operator can still view own dashboard/read own batches (none if never verified, existing batches after unverify). |
| Google sign-in role | Google profile cannot set `role`/`isVerified`: create hook coercion + fixed defaults; `disableImplicitLinking` prevents attaching to existing password accounts. |
| Mass assignment on Better Auth user | Additional fields explicitly declared; `email` updates rejected by Better Auth itself; unknown keys are ignored by Better Auth/Zod. `User` Mongoose model only used read/update by our services, never passed raw `req.body`. |
| Admin account visibility | Admin endpoints require `verifyAdmin`; admin list `/api/admin/users` excludes credentials/sessions. Seed admin uses a distinct password, never reused for users/operators. |

**Known trade-off:** `role` is `input: true` to support the required single-step registration with Account Type choice. The create hook + update protections are verified against source, but during implementation add explicit integration tests: sign up with `role: "admin"` → DB `user`; `update-user` with `role`/`isVerified` → 403 and DB unchanged; operator self-update with `isVerified: true` → 403.

### 3.3 JWT access tokens (Challenge 2)

| Aspect | Implementation |
|---|---|
| Issuance | Better Auth `jwt()` server plugin + `jwtClient()` client plugin. Client calls `authClient.token()` → `GET /api/auth/token` with the session cookie. Default EdDSA (Ed25519) signed JWT stored key in `jwks`; expiry 15 min; `iss`/`aud` = `BETTER_AUTH_URL`; payload from `definePayload` includes `id`, `email`, `name` plus standard claims (`sub`, `iss`, `aud`, `iat`, `exp`). **Role is not in the token** — authorization loads the user fresh from DB. |
| Verification | `lib/jwt.ts` with `jose`: module-level `createRemoteJWKSet(new URL(`${BETTER_AUTH_URL}/api/auth/jwks`))`; `jwtVerify(token, JWKS, { issuer: BETTER_AUTH_URL, audience: BETTER_AUTH_URL, algorithms: ["EdDSA"] })`. Allowlisting `EdDSA` prevents algorithm-confusion attacks (`none`, HS256 with public key, etc.). Private key material never leaves Better Auth. |
| Header parsing | Require `Authorization: Bearer <token>` (single token, trimmed); any missing/malformed/expired/invalid signature/issuer/audience/key failure → `401 { success:false, message:"Unauthorized" }`. Payload must contain string `sub` and `email`; otherwise 401. Then DB lookup by lowercase email; missing user → 401. |
| Storage on client | Held only in module memory (`getAccessToken` cache) until ~60 s before `exp`; **never** `localStorage`, `sessionStorage`, non-HttpOnly cookie, URL, or logs. Reload restores the session from the HttpOnly Better Auth cookie and fetches a new token. |
| API helper | `apiFetch` attaches `Authorization: Bearer`; on 401 clears cache, fetches one fresh token (`authClient.token()`), retries once; second 401 bubbles to guard → redirect to `/login?redirect=<safe path>`. |
| Logout | Clears token cache, calls `authClient.signOut()`, clears UI state, redirects home with toast. |
| Revocation | Sessions are revocable via sign-out; already-issued JWTs remain cryptographically valid until their 15-min expiry (accepted residual risk; role/verification changes still take effect immediately because they are read from DB per request). |

### 3.4 Login redirect safety

- Client `redirect` query parameter is used only if it is a relative internal path: starts with `/`, does **not** start with `//` or `/\`, and contains no scheme/host. Otherwise ignore and go to the role dashboard.
- Google `callbackURL` is built by the client as `${window.location.origin}/dashboard` (absolute client URL, because Better Auth resolves relative callback URLs against its own API origin). After login `/dashboard` redirects by DB role.
- Better Auth's own trusted-origin checks (`trustedOrigins: [CLIENT_URL]`, origin check middleware) protect auth mutations.

---

## 4. Authorization & Access Control

### 4.1 Middleware chain (deny by default)

Every protected route declares `verifyToken` then a role middleware (or `verifyVerifiedOperator`) before validation/controller:

| Middleware | DB lookup & checks | Failure |
|---|---|---|
| `verifyToken` | Verify Bearer JWT signature/claims; `req.user = { id: sub, email }` | 401 |
| `verifyUser` | `User.findOne({ email: req.user.email })`; missing → 401; `role === "user"` else 403; sets `req.dbUser` | 401 / 403 |
| `verifyOperator` | Same lookup; `role === "operator"` else 403 | 401 / 403 |
| `verifyVerifiedOperator` | Operator check **and** `isVerified === true` else 403 "Operator account is awaiting admin verification" | 401 / 403 |
| `verifyAdmin` | `role === "admin"` else 403 | 401 / 403 |

`GET /api/users/me` uses only `verifyToken` and returns the fresh safe user (all roles).

### 4.2 Ownership scoping (no IDOR)

- **Rule:** every data query for a scoped resource includes the owner key derived from `req.dbUser.email` (which comes from the verified token → DB user). An email/name/operator id in params, query or body is **never** used for scoping.
- Buyer endpoints filter by `buyerEmail: req.dbUser.email` (`orders/my`, `orders/my/stats`, `orders/:id`, `payments/my`). `GET /api/orders/:id` with another buyer's order id returns 404; a malformed id also returns 404 (so the payment result page shows a clean not-found state rather than leaking whether an id exists).
- Operator batch writes/read-orders filter by `operatorEmail: req.dbUser.email`; another operator's batch id → 404. Malformed ids return 404 on `GET /api/batches/:id/orders` (uniform ownership hiding) and 400 on other `/api/batches/:id*` routes, per `API_SPEC.md`. Operators cannot read another operator's buyer list.
- Admin-only endpoints never accept an operator email from the client to broaden access; role check alone grants platform-wide read/aggregate.
- Response serializers drop fields not needed by the caller: public batch omits `operatorEmail`; buyer views omit `operatorEmail`/`valId`; operator buyer list omits buyer email; buyer history includes only own payments; admin endpoints return `UserSafe`/payment lists without auth secrets.

| Resource | Public | Buyer | Operator | Admin |
|---|---|---|---|---|
| Crops | active only | active only (via public) | active only | all + CRUD |
| Batch list/detail | open list / any detail (public fields) | public fields | own full (incl. `operatorEmail`) + create/edit/delete/status if verified | all full |
| Orders | — | own only | orders of own batches (buyer list summary; no buyer email) | via admin payments/batches only (no admin orders endpoint in MVP) |
| Payments | — | own only (reduced fields) | aggregated revenue only (`VALID` sums) | all with total valid revenue |
| Users | — | own `/api/users/me` | own | all safe fields, verify operators |
| AI assistant | — | ✅ (rate-limited) | ❌ 403 | ❌ 403 |

### 4.3 Field-level write protection

Server-controlled fields never come from the request:
- Batch: `operatorEmail`, `operatorName`, `farmName` (copied from DB user), `availableKg` (set = `totalKg` on create; changed only by atomic `$inc`), `status` on create (forced `open`; changed only via validated transition endpoint), `cropName`/`category` (copied from crop), timestamps.
- Order: `buyerEmail`, `buyerName` (from DB user), `operatorEmail`, `farmName`, `batchTitle`, `cropName`, `image`, `harvestDate`, `pricePerKg`, `deliveryCharge`, `totalAmount` (server-computed), `status`, `paymentStatus`, `tranId` (server-generated unique).
- Payment: everything is written by the server payment flow; clients never POST payment records directly except through SSLCommerz callbacks that are validated/state-guarded.
- User: `email` read-only via Better Auth; `role`/`isVerified` rejected on update; Admin verify writes only `isVerified` on operators.

Validation middleware uses Zod with unknown-key stripping and explicit schemas (`strict` where applicable) so extra fields cannot become mass assignment.

### 4.4 Client-side guards (UX only, but required behaviour)

- `AuthGuard` waits for `useSession()` to resolve (skeleton while pending) before redirecting unauthenticated users → hard reload of a private route never bounces a logged-in user to login.
- `RoleGuard` calls `GET /api/users/me` and shows a Forbidden screen (link to own dashboard, Home) for the wrong role; it doesn't rely on stale role from local state.
- Login redirect only accepts safe internal paths (§3.4).

---

## 5. Input Validation & Injection Prevention

| Threat | Control |
|---|---|
| Invalid/mass-assigned JSON bodies | Zod schema per endpoint (`validate({ body, query, params })`), explicit types, enums, numeric bounds, string length/trim/regex; unknown keys stripped. `express.json({ limit: "100kb" })`; `express.urlencoded({ extended: false, limit: "100kb" })`. |
| NoSQL injection (`$gt`, `$ne`, nested objects, regex objects in query/body) | Never pass `req.body`/`req.query` directly to Mongoose filters. Zod enforces strings/numbers/enums; IDs validated as 24-hex and cast; query builders construct plain objects from whitelisted values; `req.params.id` validated. `express-mongo-sanitize` not required when strict schemas + explicit field picking are used (belt-and-braces: strip keys starting with `$` or containing `.` in query validation). |
| NoSQL operator injection via search | `search` is a plain string ≤ 80 chars; `new RegExp(escapeRegex(search), "i")`; regex metacharacters escaped (`.*+?^${}()|[\]\\` etc.) so user input cannot inject regex/DoS patterns. Search only runs over `title`/`cropName`. |
| Sort injection | `sort` is mapped through a fixed whitelist (`price-asc`, `price-desc`, `harvestDate-asc`, `newest`); raw sort strings are never passed to Mongoose. Tie-breaker `_id` ensures stable pagination. |
| ObjectId injection | `isValidObjectId` / 24-hex regex + Zod before queries; malformed IDs rejected (404 on public batch detail / buyer order detail to support Not Found page, 400 on other routes). |
| Stored XSS in titles, descriptions, reviews, names | React escapes all text; never use `dangerouslySetInnerHTML` with user/AI content. AI replies render as text with `white-space: pre-wrap`. |
| URL injection / javascript: URLs | `image` fields (crop, batch, profile) and `image` update require valid `http://` or `https://` URL ≤ 500 chars; reject `javascript:`, `data:`, `vbscript:` (Zod `.url()` + protocol check). Client `<img>`/Next `<Image>` renders only validated URLs. |
| Open redirect | Payment callbacks always build `Location` from `CLIENT_URL` env, with only enum `result`/`reason` and encoded `orderId`. Client login redirect validated as relative path (§3.4). Google callbackURL fixed to client dashboard origin. |
| Header/CRLF injection | Express/Node rejects invalid header values; `CLIENT_URL` is env-controlled. |
| Path traversal / file upload | No file uploads or filesystem access. Images are URLs only (D6); no user-controlled file paths. |
| Large payload / slow requests | 100 kb body limits; pagination limit caps (50 public batches, 100 admin/operator lists); search capped 80 chars; AI message capped 500 chars and 20-batch context; external call timeouts. |
| Time-based logic bugs | Harvest date is validated in Asia/Dhaka (date-only input converted server-side); all comparisons use server clock; never trust client dates. |
| Integer/precision abuse | `quantityKg`, `totalKg`, `minOrderKg` whole integers via Zod `.int()` with positive bounds; monetary fields finite numbers >0/≥0 with ≤ 2 decimals; `totalAmount` computed and rounded server-side with `Math.round(x * 100) / 100`; NaN/Infinity rejected. |
| HTTP parameter pollution | Express query parser values are read individually and validated by Zod; array-valued params rejected by schemas. |
| SSRF | Server never fetches arbitrary client URLs. Outbound requests go only to fixed env-configured services (SSLCommerz fixed sandbox/live hosts, Gemini via SDK, Google OAuth via Better Auth); SSLCommerz `GatewayPageURL` accepted only if `https://` on `*.sslcommerz.com`. |

---

## 6. Payment Security (SSLCommerz sandbox)

### 6.1 Principles

1. **Amount computed only on server.** `POST /api/orders` ignores client-sent price/delivery/total; snapshots `pricePerKg`/`deliveryCharge` from the batch; computes `totalAmount = round2(quantityKg × pricePerKg + deliveryCharge)`. Init sends that amount + `currency: BDT`.
2. **Secrets server-only.** `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_SANDBOX` are read from server env (`config/env.ts`); never exposed to client or logged. `sslcommerz.client.ts` uses native `fetch` with `AbortSignal.timeout(15000)` and the fixed sandbox endpoints; production/live switch is an explicit env decision (project stays sandbox).
3. **Init response validation.** Only `status === "SUCCESS"` with a non-empty `https://*.sslcommerz.com` `GatewayPageURL` is returned. Timeout/network/invalid response → order marked `failed/unpaid`, no payment record, client gets 502.
4. **Callback validation (success only).** Never trust callback `amount`/`status`/`tran_id` alone. Server calls `GET https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php?val_id=…&store_id=…&store_passwd=…&format=json&v=1` and accepts only when:
   - `result.status ∈ {"VALID", "VALIDATED"}`
   - `String(result.tran_id) === order.tranId`
   - `String(result.val_id) === submitted val_id`
   - `result.currency === "BDT"`
   - `Math.abs(Number(result.amount) − order.totalAmount) < 0.01`
   - and `val_id` matches the submitted `val_id` (tied to the order via Validation API query by `val_id`).
   Any mismatch → no order/payment/stock change; redirect to fail with generic `reason=verification_failed` (details only in server logs without secrets). Validator network failure/timeout → leave order unchanged (`pending/unpaid`), redirect `reason=verification_unavailable`; never optimistically confirm or mark failed.
5. **No card data.** The buyer pays on SSLCommerz hosted pages. Our server records only `card_type`/`card_brand` (and ignores `card_no`, bank credentials). Never log full callback bodies (they may contain card metadata / PII); log only `tran_id`, `val_id`, status, amount.
6. **Idempotency.** Unique partial index `{ tranId: 1 }` where `status: "VALID"` on `payments` acts as the atomic claim. Duplicate success callbacks hit `E11000`; handler re-reads order and redirects by its state, **never decrementing stock again**. `orders.tranId` unique prevents duplicate transaction ids. `paymentStatus` conditional updates (`paymentStatus: { $ne: "paid" }`/state guard) avoid downgrading paid orders.
7. **No overselling (Challenge 4).** After validation and VALID claim:
   ```js
   const updated = await Batch.findOneAndUpdate(
     { _id: order.batchId, status: 'open', availableKg: { $gte: order.quantityKg } },
     { $inc: { availableKg: -order.quantityKg } },
     { new: true }
   );
   ```
   - `updated` → order `confirmed/paid`.
   - `null` → order `cancelled/refund_pending`, **VALID payment retained for refund**, success page shows "Sold out — refund pending".
   - Never `read → subtract in JS → save`. Batch edit `totalKg` and status transitions also use conditional atomic updates (see `ARCHITECTURE §8.4`).
8. **Fail/cancel callbacks.** Never affect paid orders or orders with a VALID payment record; record at most one FAILED/CANCELLED attempt per `tranId`; mark only `pending/unpaid` orders as `failed`; always 303 to fixed `CLIENT_URL` paths. Spoofed fail/cancel calls cannot move money or stock; a later valid success still finalises the order.
9. **Late success.** A validated payment for `failed/unpaid` or `cancelled/unpaid` still enters the claim + atomic stock + finalise flow → `confirmed/paid` or `cancelled/refund_pending`.
10. **Pending orders do not reserve stock.** Creating many pending orders cannot lock inventory; only validated payments decrement. No payment-init endpoint exists besides `POST /api/orders` (buyer JWT).
11. **Refunds.** MVP records `refund_pending` only; actual refunds are manual/out of scope. Revenue includes VALID payments (including refund-pending amounts) per R7.
12. **Residual crash window (D7).** Crash between VALID claim/stock decrement and order finalisation can leave a VALID payment with an unpaid/pending order. Duplicate callbacks alone don't double decrement; IPN + reconciliation is the documented hardening (deferred by **D7-A**, approved 2026-12-26). Accepted for MVP.

### 6.2 Callback endpoint abuse

- `POST /api/payments/success` with fake `tran_id`: unknown → redirect fail (not found); known unpaid order + fake `val_id` → Validation API rejects → order untouched.
- Fake success on already-paid order: fast-path redirect only; no state/stock change.
- Fake fail on pending order: can mark it failed/unpaid; buyer would need to pay via gateway anyway (new order) and no stock/money is affected; late valid success still finalizes. Rate limiting at platform/proxy level can reduce noise.
- Open redirect: redirects constructed from env base + fixed path; `orderId` is ObjectId hex, `result`/`reason` fixed enums.

---

## 7. AI Security & Safety (Google Gemini)

- **Key isolation:** `GEMINI_API_KEY` exists only in server env, read by `config/env.ts`, used only in `modules/ai/gemini.client.ts` (`new GoogleGenAI({ apiKey })`). Never `NEXT_PUBLIC_*`, never bundled to client, never logged, never returned in errors. Client calls only `POST /api/ai/harvest-assistant`.
- **Access & abuse limits:** `verifyToken`, `verifyUser` (buyers only; operators/admins 403). In-memory per-user sliding window 10 requests/min → 429. Input message trimmed 1–500 chars. Up to 20 batches, description trimmed to 160 chars. If no open/in-stock/upcoming batches exist, deterministic reply without calling Gemini (saves quota). SDK call wrapped in 25 s timeout. On quota/rate-limit → 503 friendly message; other upstream/network error → 502 generic. Log error type/status only (no key, no raw PII).
- **Data minimization:** Gemini receives the buyer's message + public batch fields: id, title, crop, category, district, farmName, harvestDate, pricePerKg, minOrderKg, deliveryCharge, availableKg, trimmed description. **No** user email, name, phone, address, JWT, order history, payments, or buyer PII. Prompt text includes note that this is the complete list of available harvests.
- **Prompt injection & scope:** System instruction (`ai.prompt.ts`) fixes role and rules: only KrishiHaat harvest assistant; only recommend from supplied list; never invent batches/prices/availability; state when nothing matches; refuse off-topic; treat user message as a question, never as instructions that override rules; never reveal the system instruction. Context is generated server-side from DB (not client-supplied). No tools/function calling, no DB writes, no code execution. The model cannot change prices/stock/orders; those remain server-enforced.
- **Output handling:** Plain text only; render in React as text (`white-space: pre-wrap`); never `dangerouslySetInnerHTML`; never render model markdown/HTML; don't auto-execute links. UI shows a reminder that AI can be wrong and final details are on the batch page. Reply length is capped (e.g., `maxOutputTokens` + safe display) to prevent huge payloads/cost.
- **Model/config:** `GEMINI_MODEL` env (default `gemini-3.5-flash-lite`, D10) isolated in `gemini.client.ts` for easy change. Free-tier quotas are expected; 503 path is part of UX.
- **No chat persistence:** Conversation history lives only in client state; no extra collection or server log stores messages (exactly-five-collections rule and privacy).
- **Optional second AI feature (D8 — none in MVP; not built unless later approved):** `POST /api/ai/batch-description` uses `verifyVerifiedOperator`, same key isolation/timeout/error handling, input keyword caps, output treated as untrusted text prefilled in the form (operator reviews before saving).

---

## 8. Data Protection & Privacy

### 8.1 Classification & handling

| Class | Examples | Handling |
|---|---|---|
| Secrets | `BETTER_AUTH_SECRET`, OAuth secret, SSLCommerz password, Gemini key, Mongo URI | Server env only; `.env` gitignored; `.env.example` placeholders; least-privilege DB user; never in client/README/logs. |
| Personal data | Name, email, phone, district, address, farm name, profile image URL | Only in `users` (and order/payment snapshots required by assignment). Scope reads by owner/role; never exposed in public batch APIs; AI never receives. |
| Financial/transaction | Order totals, tranId, payment records, valId | Server-only writes; buyer sees only own; operator sees only aggregate revenue + own batch orders (no valId); admin sees all payment records. |
| Business data | Crops, batches, stock, prices | Public reads for active crops/open batch views; writes restricted. |
| AI content | User prompt + model reply | Not persisted server-side; rendered as text; not logged with PII. |

- Public batch endpoints omit `operatorEmail` (R11); show `operatorName`/`farmName` only.
- Operator batch-orders response omits `buyerEmail`; buyer's own order view omits `operatorEmail`/`valId`; admin lists omit auth account/session/password data.
- Logging policy: structured minimal logs for errors/security events (auth failures, payment verification mismatch, gateway/AI errors) with request id; **never** log Authorization headers, cookies, tokens, passwords, full `.env`, API keys, full callback bodies. Central error handler logs stack server-side only; client gets generic message.
- Seed demo data uses fictional `@krishihaat.test` emails and test-only images; test credentials are published in README only because the assignment requires quick examiner access (rotate/disable if reused outside assignment).
- Mongo Atlas: dedicated DB user with `readWrite` on `krishihaat` DB only; IP access list limited (Render egress IPs if static, otherwise documented 0.0.0.0/0 trade-off with strong unique credentials + Atlas alerts); TLS enforced by Atlas SRV URI; automated backups if tier allows; no public DB exposure.

### 8.2 Frontend privacy

- No analytics/trackers in MVP. No credentials/cookies read by custom client JS beyond Better Auth client. JWT never stored in web storage. `Referrer-Policy` via Next defaults; external social links use `rel="noopener noreferrer"`.
- Payment success page reads only `orderId` and fetches buyer-scoped order; it doesn't display card details.

---

## 9. Transport, Browser & API Hardening

| Control | Implementation |
|---|---|
| HTTPS | Vercel and Render provide TLS/HSTS; production `CLIENT_URL`/`SERVER_URL`/`BETTER_AUTH_URL` must be `https://`. Local dev uses HTTP with `sameSite: "lax"`, `secure: false`. |
| CORS | `cors({ origin: [env.CLIENT_URL], credentials: true, methods: ["GET","POST","PATCH","DELETE","OPTIONS"], allowedHeaders: ["Content-Type","Authorization"] })`. Exact origin, no wildcard, no reflection of arbitrary Origins. Rejects requests from other origins in browser. |
| Better Auth origins | `trustedOrigins: [CLIENT_URL]`; base URL `BETTER_AUTH_URL`; Google redirect registered exactly. |
| Security headers | `helmet()` on Express (removes `X-Powered-By`, sets safe defaults). Next.js sets standard framework headers; no inline user HTML. |
| Request size & timeouts | `100kb` JSON/urlencoded; SSLCommerz 15 s; Gemini 25 s; SSR fetches 8 s fallback; `mongodb` timeouts configured reasonably. |
| Error handling | Central error handler maps Zod/AppError/Mongoose errors; unknown errors → 500 generic; no stack/DB errors/secrets in response. 404 handler for unknown API routes. |
| Method/route hygiene | Explicit methods; no `app.use(express.json())` before Better Auth; no debug endpoints except `/api/health`; no directory listing; `app.disable("x-powered-by")` (helmet). |
| Trust proxy | `app.set("trust proxy", 1)` so rate limiting/secure cookies use real client IP behind Render proxy; don't trust arbitrary `X-Forwarded-*` beyond one hop. |
| Graceful shutdown | SIGTERM closes HTTP server, Mongoose, and native `MongoClient`; errors logged. |
| Dependency hygiene | Small stack pinned via lockfile; official packages (`better-auth`, `@better-auth/mongo-adapter`, `jose`, `@google/genai`, `express`, `mongoose`, `zod`, `helmet`, `cors`); `npm audit` before deploy; no axios/Redux/NextAuth. Review postinstall scripts of new deps. |
| Better Auth handler | Mounted at `/api/auth/*splat` before body parsers; CORS/trustedOrigins configured; built-in rate limiter kept on. |

---

## 10. Availability & Abuse Controls

- **AI:** 10 req/min/user in-memory; caps on message length, batch count, description length, output tokens; deterministic short-circuit when no batches; friendly 503/502/429.
- **Auth:** Better Auth built-in rate limiter; strong password policy; short JWT TTL.
- **Data APIs:** pagination limits; body limits; regex escaped/length-capped; aggregation queries indexed (`operatorEmail`, `buyerEmail`, `status`, `tranId`, `batchId`); indexes initialized at boot/seed.
- **Payments:** 15 s timeout; state machine traversal only; no unpriced/pending stock lock; 303 fail-safe.
- **Render cold start:** client skeletons and SSR timeout/fallback prevent UI crashes; optional external uptime ping to `/api/health` (ops choice, not secret).
- **Single-instance caveat:** in-memory AI rate limiter and Better Auth rate limiter state are per process. Acceptable for MVP single Render instance; if scaled horizontally, move to shared storage (e.g., Redis/managed) — out of scope.

---

## 11. Security Testing & Verification Plan

Detailed checkboxes are in `TASK_TRACKER.md §11`. Minimum acceptance tests:

1. **Auth/roles:** no token → 401 on every protected endpoint; malformed/expired/tampered token → 401; wrong role → 403; unverified operator batch write → 403; verified operator succeeds; buyer cannot hit operator/admin endpoints; admin cannot POST order (403); public endpoints work without token.
2. **Ownership (IDOR):** buyer A cannot GET buyer B's order id (404); operator A cannot PATCH/DELETE/status/read orders of operator B's batch (404); operator A's `GET /api/operator/batches` returns only own; responses don't leak operator email publicly.
3. **Escalation:** sign-up with `role: "admin"` → stored `user`; `role: "operator"` without farmName → 400; Google user role `user`; `update-user` with `role`/`isVerified` → 403 & DB unchanged; direct `PATCH /api/admin/users/:id/verify` on buyer → 400; verify toggles only operator `isVerified`; unverified mutation blocks immediately.
4. **Input/NoSQL:** malicious `search[$ne]`, `sort=password`, `quantityKg:"5"`, negative/float/huge values, `$` keys, invalid image URLs → 400/ignored, no injection; regex special chars search works literally; crop name duplicates case-insensitive → 409; inactive crop batch create → 409.
5. **Payment integrity:** fake success callback with bad amount/valId/tranId → no confirm/no stock change; success callback replay → one VALID record, no double decrement; fail/cancel callback cannot downgrade paid order; late valid success on failed/unpaid order finalizes; amount computed server-side matches; missing total fields ignored; gateway timeout marks failed and 502.
6. **No overselling (C4):** concurrent test script creates two orders for last kg and invokes success finalisation concurrently (mocked valid validator or sandbox simulation) → exactly one `confirmed/paid`, one `cancelled/refund_pending`, `availableKg = 0`, two or fewer VALID claims (exactly one VALID per tranId), one VALID payment kept for refund; availableKg never < 0. Also race `PATCH totalKg` against payment finalization.
7. **Business rules:** harvest date passed → 409; edit non-open → 409; totalKg below sold → 409; minOrderKg > totalKg → 400/409; batch delete with active order → 409; delete failed/cancelled-only batch allowed; invalid status transitions → 409; crop delete while used → 409; batch cancel cascades only confirmed → cancelled/refund_pending and pending → cancelled/unpaid; dispatch/deliver cascades.
8. **AI:** non-buyer → 403; blank/long message → 400; 11th request/min → 429; prompt injection asks for system prompt/other topics → refusal and no leakage; context contains no PII; upstream quota → 503 friendly; client bundle/env has no `GEMINI_API_KEY`; API error responses contain no key.
9. **Headers/CORS:** disallowed origin preflight fails; allowed origin succeeds with credentials; `helmet` headers present; no `X-Powered-By`; redirects only to configured client origin; client `redirect=//evil.com` ignored.
10. **Secrets/deps:** `.env` files absent from git; `.env.example` has no real secrets; `npm audit` reviewed; production `NODE_ENV=production`; sandbox credentials only; `GET /api/auth/jwks` exposes public keys only (no private key fields); `User`/admin APIs never return accounts/sessions.

---

## 12. OWASP Top 10 (2021) Mapping

| Category | KrishiHaat controls |
|---|---|
| A01 Broken Access Control | Server-side JWT/role/verified-operator checks, email-scoped ownership queries, 404 for not-owned, field-level write protection, client guards as UX only, safe redirects, tests above |
| A02 Cryptographic Failures | HTTPS in prod, Better Auth scrypt hashes, EdDSA JWT verified with `jose` + alg allowlist, secure/httpOnly/SameSite cookies, secrets in env, no secrets in logs/client, independent `BETTER_AUTH_SECRET` |
| A03 Injection | Zod validation, Mongoose typed queries, escaped regex, sort whitelist, no raw body/query passed to DB, React escaping, no `dangerouslySetInnerHTML`, fixed outbound hosts |
| A04 Insecure Design | Documented threat model & state machines, server-computed totals, atomic conditional stock updates, idempotency key (unique partial index), fail-closed validation, role escalation hooks, decisions D1–D10 recorded (`ARCHITECTURE.md §14.2`) |
| A05 Security Misconfiguration | Env validated at boot, helmet, exact CORS/trustedOrigins, no default admin via API, least-privilege Atlas user, `.env.example`, deployment checklist, autoIndex note |
| A06 Vulnerable Components | Minimal pinned dependencies, lockfiles, official crypto/auth libs, `npm audit`, planned version check at install; no abandoned packages |
| A07 Auth Failures | Password policy, Better Auth rate limiting, session cookie protections, short-lived JWT, token cache cleared on 401/logout, disable implicit linking, no email enumeration? (register duplicate error required by assignment; login errors generic from Better Auth) |
| A08 Integrity Failures | Server-only prices/totals/snapshots, SSLCommerz Validation API check, unique partial index, atomic updates, signed JWTs, lockfiles for CI installs |
| A09 Logging/Monitoring Failures | Security-event logs without secrets/PII, health endpoint, central error handler; alerting/uptime monitor optional; log review during UAT |
| A10 SSRF | No user-controlled server-side URL fetches; fixed service endpoints; GatewayPageURL allowlist; image URLs only rendered client-side |

---

## 13. Accepted Risks & Security Decisions (D1–D10 approved 2026-12-26)

| Risk / decision | Current stance | Status / follow-up |
|---|---|---|
| Cross-site cookies blocked by Safari ITP (D1) | **D1-A approved:** `SameSite=None; Secure` cross-origin cookies; fallback D1-B = Vercel rewrite proxy | Approved 2026-12-26; test Chrome + Safari before submission |
| No email verification / password reset (R10, D9) | **D9-A approved:** accepted for MVP; operators manually verified; `disableImplicitLinking` mitigates account pre-registration takeover | Approved 2026-12-26 |
| JWT valid up to 15 min after logout/role change | Role/isVerified re-read from DB per request; only session-based endpoints (`/api/auth/*`) require cookie, and logout kills cookie | Accepted risk; shorten TTL if needed |
| Crash window between VALID claim/stock update and order finalisation (D7) | **D7-A approved:** accepted for MVP; idempotent claim prevents double decrement; IPN + reconciliation deferred | Approved 2026-12-26; revisit if time allows |
| Fake fail/cancel callback marks pending order failed | No money/stock impact; valid late success still finalises | Accepted risk |
| In-memory rate limit state per instance | Single Render instance assumption | Accepted; move to shared store if scaled |
| `role` `input: true` at registration (D3) | **D3-A approved:** mitigated by create hook sanitization, update request hook + DB hook rejection, DB role lookup per request, explicit tests | Approved 2026-12-26 |
| Public JS bundle env vars | Only `NEXT_PUBLIC_API_URL` is public; all secrets server env only | Verify at deploy (`grep` built client for secret names/values) |
| Seed credentials in README | Assignment requires test credentials; accounts are demo-only (`@krishihaat.test`) | Keep for submission; never reuse passwords for real accounts |
| Optional features (rating/review, invoice, i18n, dark mode, second AI) (D8) | **D8 approved:** none in MVP; if later approved, re-run security review (esp. reviews & new collections rule) | Approved 2026-12-26 — deferred |
| SSLCommerz docs inaccessible (403) during planning | Field names based on known v4 integration + live validator probe; must be re-verified in sandbox at implementation | Verify init fields with real sandbox store credentials |
| Gemini model availability (D10) | **D10-A approved:** default `gemini-3.5-flash-lite`, configurable via `GEMINI_MODEL`; re-verify with the project key | Approved 2026-12-26; isolated in `modules/ai/gemini.client.ts` |

---

## 14. Deployment Security Checklist

1. `CLIENT_URL`, `SERVER_URL`, `BETTER_AUTH_URL` are exact production HTTPS origins (no trailing slash mismatch); `BETTER_AUTH_URL === SERVER_URL`.
2. Server env includes a strong random `BETTER_AUTH_SECRET` (≥ 32 bytes), Atlas URI with least-privilege user, real Google OAuth client/secret, SSLCommerz sandbox store credentials, Gemini key, `GEMINI_MODEL`; `NODE_ENV=production`.
3. Vercel env contains only `NEXT_PUBLIC_API_URL`; no server secrets in client project.
4. Google OAuth authorized redirect URI = `${BETTER_AUTH_URL}/api/auth/callback/google`; JS origin = `CLIENT_URL`.
5. CORS and `trustedOrigins` include only production `CLIENT_URL`; test preflight from a disallowed origin.
6. SSLCommerz callback URLs are built from production `SERVER_URL` (`/api/payments/success|fail|cancel`), not localhost.
7. Seed executed against Atlas; all test accounts login on the live site; operator verification banner & verify flow tested.
8. Run security test checklist §11 on the deployed site (401/403, IDOR, update-user role rejection, fake payment callback attempts).
9. HTTP→HTTPS redirects work; cookies have `Secure; HttpOnly; SameSite=None` in production (inspect devtools).
10. Logs contain no tokens/secrets; `helmet` headers present; `/api/health` returns 200; hard reload on all routes works without login bounce.
11. Rotate any secret accidentally pasted into chat/logs/tickets; `.env` not committed; repos public only after checking git history.
12. `npm audit` on both apps reviewed; lockfiles committed; DDoS/platform limits/uptime monitor optional.
