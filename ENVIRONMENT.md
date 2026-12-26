# KrishiHaat — Environment & Deployment Guide

> **Version:** 1.1 (Approved 2026-12-26) · **Date:** 2026-12-26
> **Revision (v1.1):** repos `krishihaat-client/` and `krishihaat-server/`; deployment roots are each repo's root; D1–D10 recorded as approved (§10).
> **Status:** Documentation only — no app code, `.env` files, or deployments exist yet.
> **Companions:** [ARCHITECTURE](./ARCHITECTURE.md) (§11 deployment) · [SECURITY](./SECURITY.md) · [API_SPEC](./API_SPEC.md) · [TASK_TRACKER](./TASK_TRACKER.md)

---

## 1. Overview & Prerequisites

KrishiHaat is two apps in one workspace, each in its own GitHub repository:

| Folder | App | Local URL | Production host |
|---|---|---|---|
| `krishihaat-client/` | Next.js 16 App Router (React 19, TypeScript) | `http://localhost:3000` | Vercel (`https://krishihaat.vercel.app` target) |
| `krishihaat-server/` | Express 5 + TypeScript ESM + Mongoose 9 + Better Auth | `http://localhost:5000` | Render Web Service (`https://krishihaat-api.onrender.com` target) |
| docs (`*.md`) | These documents | — | — |

**Install / accounts needed before implementation starts:**

- Node.js **22 LTS** and npm 10+ (environment at planning: Node `v22.23.4`, npm `10.9.9`); Git; two empty GitHub repositories (`krishihaat-client`, `krishihaat-server` — D2).
- **MongoDB Atlas** account (free M0 replica set is enough) for both development and production. Local `mongod` is optional; if used, run it as a single-node replica set (see §4.4) because the Better Auth adapter is configured with `client` to support transactions.
- **Google Cloud** project with OAuth 2.0 Web client (for Google login).
- **SSLCommerz sandbox** merchant account (`store_id` + `store_passwd`); project stays in sandbox mode.
- **Google AI Studio** API key for Gemini (server-side only).
- Accounts on **Render** (API) and **Vercel** (client) for deployment.

> Package versions are pinned in lockfiles at implementation time after a final `npm view` check. Planning versions: `better-auth@1.7.32`, `@better-auth/mongo-adapter@1.7.32`, `express@5.3.0`, `mongoose@9.13.6`, `jose@6.3.1`, `@google/genai@3.12.0`, `next@16.5.3`, `react@19.3.1`.

---

## 2. Environment Variables

Server variables live in `krishihaat-server/.env` (local) and Render → Environment (production). Client variables live in `krishihaat-client/.env.local` (local) and Vercel → Project Settings → Environment Variables (production). `.env` and `.env.local` are gitignored; `.env.example` files are committed with placeholder values only.

`krishihaat-server/src/config/env.ts` validates every variable below with Zod at boot and exits with a clear message listing missing/invalid names. The client validates `NEXT_PUBLIC_API_URL` at startup/build (`krishihaat-client/src/lib/api-client.ts` / `auth-client.ts`). URL variables must be **absolute, `http(s)://`, and have no trailing slash**.

### 2.1 Server (`krishihaat-server/.env` / Render)

| Variable | Required | Local example | Production example | Validation / notes |
|---|---|---|---|---|
| `NODE_ENV` | yes | `development` | `production` | enum `development \| production \| test`; drives secure cookies, Better Auth limiter, error verbosity |
| `PORT` | yes | `5000` | Render-provided (fallback `10000`) | integer 1–65535; server listens on `0.0.0.0` |
| `MONGODB_URI` | yes | `mongodb+srv://krishihaat_app:…@cluster0.xxxxx.mongodb.net/krishihaat?retryWrites=true&w=majority` | Atlas SRV URI for production DB | Must include database name `krishihaat`; Atlas replica set (transactions). Never commit. |
| `CLIENT_URL` | yes | `http://localhost:3000` | `https://krishihaat.vercel.app` | Exact client origin. Used in CORS allowlist, Better Auth `trustedOrigins`, payment callback redirects, Google callback target. No trailing slash. |
| `SERVER_URL` | yes | `http://localhost:5000` | `https://krishihaat-api.onrender.com` | Public API origin; used to build SSLCommerz `success_url`/`fail_url`/`cancel_url`. No trailing slash. |
| `BETTER_AUTH_URL` | yes | `http://localhost:5000` | `https://krishihaat-api.onrender.com` | Must **equal** `SERVER_URL`; Better Auth `baseURL`, JWT `iss`/`aud`, JWKS/token/Google callback base. |
| `BETTER_AUTH_SECRET` | yes | 32+ random chars | different 32+ random chars | min 32 chars; generate with `openssl rand -base64 32`; signs/encrypts Better Auth internals; never reuse across envs |
| `GOOGLE_CLIENT_ID` | yes | `xxxxx.apps.googleusercontent.com` | production OAuth client id | from Google Cloud OAuth Web client |
| `GOOGLE_CLIENT_SECRET` | yes | `GOCSPX-…` | production secret | server-only |
| `SSLCOMMERZ_STORE_ID` | yes | sandbox store id | sandbox store id | from SSLCommerz sandbox merchant panel; never client-side |
| `SSLCOMMERZ_STORE_PASSWD` | yes | sandbox store password | sandbox store password | server-only; used in init + Validation API |
| `SSLCOMMERZ_IS_SANDBOX` | yes | `true` | `true` | boolean; must remain `true` for this assignment (sandbox endpoints only) |
| `GEMINI_API_KEY` | yes | AI Studio key | AI Studio key | server-only; never prefix with `NEXT_PUBLIC_`; never log |
| `GEMINI_MODEL` | yes | `gemini-3.5-flash-lite` | `gemini-3.5-flash-lite` | default candidate at doc time (**D10**); verify availability with the project's key at implementation; change is a one-line env edit isolated in `modules/ai/gemini.client.ts` |

No other server secrets are required. `config/env.ts` should reject unknown/missing required keys and never print secret values. Optional operational variables (e.g. `LOG_LEVEL`) are not needed for MVP.

### 2.2 Client (`krishihaat-client/.env.local` / Vercel)

| Variable | Required | Local example | Production example | Notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | `http://localhost:5000` | `https://krishihaat-api.onrender.com` | Base URL for `authClient` (`baseURL`), `apiFetch`, `publicFetch` and server-side `fetch`. Public by design (visible in browser bundle). No trailing slash. Must equal `SERVER_URL`/`BETTER_AUTH_URL` of the target server. |

**Only `NEXT_PUBLIC_API_URL` belongs in the client app.** Never put `GEMINI_API_KEY`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `SSLCOMMERZ_*`, `MONGODB_URI`, or any server-only value in `krishihaat-client/.env.local` or Vercel. Vercel env changes require a redeploy because `NEXT_PUBLIC_*` is inlined at build time.

### 2.3 `.env.example` templates

**`krishihaat-server/.env.example`**

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/krishihaat?retryWrites=true&w=majority
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_SECRET=replace-with-openssl-rand-base64-32
GOOGLE_CLIENT_ID=replace-with-google-client-id
GOOGLE_CLIENT_SECRET=replace-with-google-client-secret
SSLCOMMERZ_STORE_ID=replace-with-sandbox-store-id
SSLCOMMERZ_STORE_PASSWD=replace-with-sandbox-store-password
SSLCOMMERZ_IS_SANDBOX=true
GEMINI_API_KEY=replace-with-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

**`krishihaat-client/.env.example`**

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
```

`.gitignore` (both repos): `node_modules/`, `.next/`, `dist/`, `.env`, `.env.local`, `.env.*.local`, logs, editor files. Keep `.env.example` tracked; **never** commit real `.env` files.

---

## 3. Obtaining Credentials & Configuring Services

### 3.1 MongoDB Atlas

1. Create a free M0 cluster (replica set; required for Better Auth transactions when `client` is passed to `mongodbAdapter`).
2. Database Access → add a dedicated user with **Read and write to any database** restricted to the `krishihaat` database (or `readWrite` on `krishihaat`); use a strong random password.
3. Network Access → allow Render egress. Render free instances do not guarantee a static outbound IP, so `0.0.0.0/0` is often necessary; document this trade-off and rely on strong credentials + Atlas alerts (use Render static outbound IPs if available). For local dev, add your current IP.
4. Copy the SRV connection string, include database name `/krishihaat` before `?`, set as `MONGODB_URI`.
5. Collections (5 application + auth-managed) and indexes are created by the seed script / first boot (`Model.init()` + Better Auth). Verify with `npm run seed` against Atlas.

### 3.2 Better Auth secret

```bash
openssl rand -base64 32
```

Use a distinct value for local and production. Rotating it invalidates existing sessions/JWT signing setup as applicable; re-login is expected.

### 3.3 Google OAuth (Google Cloud Console)

1. Create/select a project → **APIs & Services → OAuth consent screen** (External; add test users while in testing mode).
2. **Credentials → Create credentials → OAuth client ID → Web application**.
3. **Authorized JavaScript origins**
   - `http://localhost:3000`
   - `https://krishihaat.vercel.app` (or final client origin)
4. **Authorized redirect URIs**
   - `http://localhost:5000/api/auth/callback/google`
   - `https://krishihaat-api.onrender.com/api/auth/callback/google`
   - General rule: `${BETTER_AUTH_URL}/api/auth/callback/google`
5. Copy Client ID → `GOOGLE_CLIENT_ID`, Client Secret → `GOOGLE_CLIENT_SECRET` (server env only).
6. Google sign-in always creates a `user` (buyer) account; operators register with email/password (R9).

### 3.4 SSLCommerz sandbox

1. Create/log in to a SSLCommerz **sandbox** merchant account and note `store_id` and `store_passwd` → `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`; keep `SSLCOMMERZ_IS_SANDBOX=true`.
2. Endpoints used by `modules/payment/sslcommerz.client.ts`:
   - Init (POST form-encoded): `https://sandbox.sslcommerz.com/gwprocess/v4/api.php`
   - Validate (GET): `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php?val_id=…&store_id=…&store_passwd=…&format=json&v=1`
3. Callback URLs are **not** hardcoded; built from `SERVER_URL` per request:
   - `${SERVER_URL}/api/payments/success`
   - `${SERVER_URL}/api/payments/fail`
   - `${SERVER_URL}/api/payments/cancel`
   In production `SERVER_URL` must be `https://krishihaat-api.onrender.com` (never `localhost`, per assignment deployment guideline).
4. Local testing: with `SERVER_URL=http://localhost:5000`, SSLCommerz posts the browser back to `http://localhost:5000/api/payments/*`; the buyer's browser must be able to reach localhost (normal local checkout in the same browser). If a tunnel is needed for callback testing, set `SERVER_URL` to the public tunnel URL for that session (and update `BETTER_AUTH_URL`/Google redirect if testing auth through it).
5. Use the sandbox test cards / mobile-banking test numbers provided in the SSLCommerz sandbox portal for bKash, Nagad, cards etc. Never use real card data.
6. The official SSLCommerz documentation site returned `403` to scripted fetches during planning; the live sandbox validator was probed successfully. **Re-verify the exact init field list against the sandbox portal at implementation time** before finalizing `sslcommerz.client.ts`.
7. IPN is optional and deferred (**D7**); if approved, it would call the same idempotent finalisation helper and use `SERVER_URL/api/payments/ipn`.

### 3.5 Google Gemini (AI Studio)

1. Create an API key in Google AI Studio → `GEMINI_API_KEY` (server env only).
2. Confirm the chosen model is available to your key and free-tier quota; default `GEMINI_MODEL=gemini-3.5-flash-lite` (**D10**; at doc time current docs use the Interactions API `ai.interactions.create({ model, input, system_instruction })` and `interaction.output_text` via `@google/genai`, isolated in `modules/ai/gemini.client.ts`).
3. Free-tier 429/RESOURCE_EXHAUSTED is expected under load: API maps to `503` with friendly copy; the UI shows a friendly error bubble. Do not log the key.
4. Never create a `NEXT_PUBLIC_GEMINI_*` variable; the Gemini SDK is never imported in `krishihaat-client/`.

---

## 4. Local Development Setup

These commands describe the **planned** setup; they become runnable after implementation (Phase 1–2 of `DEVELOPMENT_PLAN.md`).

### 4.1 Server

```bash
cd krishihaat-server
npm install
cp .env.example .env        # fill with real local values (§2.1, §3)
npm run seed                # seeds 5 collections + auth accounts (idempotent; --reset to wipe)
npm run dev                 # tsx watch src/server.ts → http://localhost:5000
curl http://localhost:5000/api/health
# → {"success":true,"status":"ok"}
```

Planned scripts: `dev`, `build` (`tsc`), `start` (`node dist/server.js`), `seed` (`tsx src/seed/seed.ts`), `seed:reset` (`tsx src/seed/seed.ts -- --reset`), `typecheck`, `lint`. Server uses ESM (`"type": "module"`, TS `module: NodeNext`) — required by Better Auth's Express integration.

### 4.2 Client

```bash
cd krishihaat-client
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev                 # Next.js 16 → http://localhost:3000
```

Planned scripts: `dev`, `build`, `start`, `lint`, `typecheck`. `better-auth` client uses `baseURL = NEXT_PUBLIC_API_URL`; `fetchOptions.credentials = "include"` so the session cookie flows on auth calls. On localhost, `http://localhost:3000` and `http://localhost:5000` are same-site (ports don't change site), so dev `SameSite=Lax` cookies work; CORS still applies because origins differ by port.

### 4.3 Seed & test accounts

`npm run seed` creates the demo dataset documented in `DATABASE.md §10` (8 crops, 2 verified operators, 1 unverified operator, 3 buyers, 1 admin, 12 batches across open/sold-out/dispatched/delivered/cancelled, paid/failed/cancelled orders & payments). Credentials are printed by the seed and copied to README (assignment requires admin/operator/user test credentials). Seed uses `auth.api.signUpEmail` for real password hashing, then patches roles/verification through Mongoose. `-- --reset` clears the five application collections and Better Auth collections before reseeding. Use only demo `@krishihaat.test` emails and sandbox payments.

### 4.4 Local MongoDB without Atlas

Atlas M0 is recommended to match production. If running local MongoDB, use a replica set so Better Auth transactions work:

```bash
mongod --replSet rs0 --dbpath /path/to/data --port 27017
# in mongosh:
rs.initiate()
```

`MONGODB_URI=mongodb://127.0.0.1:27017/krishihaat?replicaSet=rs0`. A standalone `mongod` will break adapter operations that use transactions because the code passes `client` to `mongodbAdapter(db, { client })` (see ARCHITECTURE §12). Do not silently remove `client` in production.

### 4.5 Local smoke checks (after implementation)

- `GET /api/health` → 200.
- Register a buyer and an operator (farm name required); operator dashboard shows the exact verification banner; Add Batch blocked until Admin verifies.
- Login as seeded admin → verify operator → operator can create an open batch from an active crop.
- On `/batches`, search/filter/sort/pagination update the URL, survive reload, and reset to page 1 on filter change.
- Place an order with a sandbox card/mobile-banking test credential → success callback finalises order + decrements `availableKg`; check `payments` has `VALID`; fail/cancel paths record `FAILED`/`CANCELLED`.
- Test Google login, buyer dashboard, operator dashboard, admin dashboard/chart, profile update (navbar refreshes without logout), AI assistant, custom 404, toasts and empty states.

---

## 5. Environment Matrix

| Setting | Local | Production |
|---|---|---|
| Client origin (`CLIENT_URL`) | `http://localhost:3000` | `https://krishihaat.vercel.app` |
| Server origin (`SERVER_URL` = `BETTER_AUTH_URL`) | `http://localhost:5000` | `https://krishihaat-api.onrender.com` |
| Client env | `NEXT_PUBLIC_API_URL=http://localhost:5000` | `NEXT_PUBLIC_API_URL=https://krishihaat-api.onrender.com` |
| `NODE_ENV` | `development` | `production` |
| Cookie attributes (Better Auth defaults + `advanced.defaultCookieAttributes`) | `httpOnly: true`, `secure: false`, `sameSite: "lax"`, `path: "/"` | `httpOnly: true`, `secure: true`, `sameSite: "none"`, `path: "/"` |
| CORS allowed origin / `trustedOrigins` | `http://localhost:3000` | `https://krishihaat.vercel.app` only |
| Google OAuth redirect URI | `http://localhost:5000/api/auth/callback/google` | `https://krishihaat-api.onrender.com/api/auth/callback/google` |
| SSLCommerz callbacks | `http://localhost:5000/api/payments/*` (from `SERVER_URL`) | `https://krishihaat-api.onrender.com/api/payments/*` (from `SERVER_URL`) |
| MongoDB | local replica set or dev Atlas cluster | production Atlas cluster (`krishihaat` DB, least-privilege user) |
| Seed | run locally after setup | run once against production Atlas before submission |
| API host | local Node process | Render Web Service (Node 22) |
| Client host | local Next dev | Vercel (Next.js 16) |

Preview deployments are not planned. If Vercel preview URLs are used, each preview origin would need explicit CORS/`trustedOrigins`/Google configuration; wildcard origins are not allowed. Use production or local for testing.

---

## 6. Deployment Runbook

### 6.1 Order of provisioning

1. **Atlas:** create production cluster/DB/user/network rule → `MONGODB_URI`.
2. **Render (server):** create Web Service from the `krishihaat-server` GitHub repo (repository root).
   - Runtime: Node 22; Root Directory = repository root (blank or `.`); Build Command `npm ci && npm run build`; Start Command `npm start`; Health Check Path `/api/health`.
   - Add all server env vars from §2.1 with production values (`CLIENT_URL` = final Vercel URL, `SERVER_URL` = Render URL, `BETTER_AUTH_URL` = same Render URL, `NODE_ENV=production`, `SSLCOMMERZ_IS_SANDBOX=true`).
   - Deploy → confirm `https://<server>/api/health` returns 200 and logs show Mongo + Better Auth connected and indexes initialized.
3. **Vercel (client):** import the `krishihaat-client` GitHub repo (repository root); framework Next.js; add `NEXT_PUBLIC_API_URL=https://<server>` for Production; deploy → confirm site loads.
4. **Google Cloud:** add production JavaScript origin (`CLIENT_URL`) and redirect URI (`${BETTER_AUTH_URL}/api/auth/callback/google`); add test users if consent screen is in Testing.
5. **Server env fix-up:** if Vercel assigned a different final domain, update `CLIENT_URL` on Render and redeploy (CORS/trustedOrigins/callbacks read env at boot).
6. **Seed production Atlas:** run `npm run seed` in Render Shell (or locally with production `MONGODB_URI` and the production server `.env`). Verify collections/indexes in Atlas: 5 application collections + Better Auth collections (`session`, `account`, `verification`, `jwks`, `users`); no extras.
   - If using Render Shell, confirm it loads the service's env (`NODE_ENV=production`, all vars) so the seed uses the same secret and DB.
7. **SSLCommerz sandbox test on production:** place a test order; verify callback hits `https://<server>/api/payments/success`, redirects to `https://<client>/payment/success?orderId=…&result=…`, order/payment/stock update; repeat fail and cancel; test sold-out and concurrency path (see `DEVELOPMENT_PLAN.md §6`).
8. **Hard reload / deep-link test:** login and reload every route (`/dashboard/user/orders`, `/batches/[id]`, filtered `/batches?...`, `/payment/success?...`, etc.) — no bounce to login on private reload; unknown route shows custom 404.
9. **README finalize:** live URL, repo URLs, admin/operator/user credentials, features, AI feature description, packages, setup, payment test note.

### 6.2 Render details

- Environment: Node 22; `npm ci` uses committed `package-lock.json`.
- Port: server must listen on `process.env.PORT || 5000` and `0.0.0.0`.
- `app.set("trust proxy", 1)` is required for correct secure cookies and client IP behind Render's proxy.
- Free tier spins down after inactivity; first request can be slow. Client skeletons + SSR timeouts/fallbacks handle it; optional uptime ping to `/api/health` keeps it warm (ops choice).
- Logs: keep only sanitized logs; never log env/secrets/cookies/payment card fields.
- Build must compile TypeScript to `dist/` ESM and start `node dist/server.js`; no dev dependencies required at runtime (`tsx` is dev-only).

### 6.3 Vercel details

- Root Directory = repository root (`.` or blank — the repo root **is** the Next.js app); framework Next.js (App Router); Node 22.x.
- Environment variable `NEXT_PUBLIC_API_URL` must be set for Production **before** build; redeploy if changed.
- No server-only secrets in Vercel env.
- `next.config.ts`: images remote patterns for stock/demo image hosts used in seed and allowed profile/batch/crop image URLs, or use plain `<img>` with `eslint-disable` as needed; consistent rendering. (No file uploads or image optimization service required; D6.)
- Vercel domain must exactly match `CLIENT_URL` on the server (no `www` mismatch unless both configured deliberately).

### 6.4 Domain change checklist

Whenever the client origin changes: update `CLIENT_URL` on Render → redeploy server; update Google OAuth JS origin; update SSLCommerz nothing (callbacks are on server); verify CORS/trustedOrigins/Google login and payment redirects. Whenever the server origin changes: update `SERVER_URL` and `BETTER_AUTH_URL` on Render; update `NEXT_PUBLIC_API_URL` on Vercel and redeploy; update Google OAuth redirect URI; callbacks automatically use the new `SERVER_URL`; existing JWTs become invalid (issuer/audience changed) — log in again.

---

## 7. Post-Deployment Verification Checklist

- [ ] `GET https://<server>/api/health` → 200 `{success:true,status:"ok"}`.
- [ ] Home loads with 6 open in-stock batches, crops section, images, no console/CORS errors.
- [ ] `/batches` search/filter/sort/pagination persist in URL across reload (C1, C3).
- [ ] Register buyer + operator; operator sees verification banner and blocked Add Batch; admin verifies operator; operator can create batch without re-login; unverified writes return 403 (C2).
- [ ] Admin seeds/credentials from README work; admin dashboard cards + chart render from aggregations; crops CRUD + delete guard; users role filter + verify/unverify; batches + transactions filters and total valid revenue.
- [ ] Buyer order → SSLCommerz sandbox → success page shows details; buyer My Orders + Payment History show records; operator Batch Orders shows buyer details and summary; admin transactions include payment.
- [ ] Fail/cancel sandbox flows create `FAILED`/`CANCELLED` records and show clear messages with return-to-batch button.
- [ ] C4 concurrency check on production or staging-like environment: last kg paid twice → one `confirmed/paid`, one `cancelled/refund_pending`, `availableKg >= 0`, success page shows "Sold out — refund pending", VALID payment kept.
- [ ] Google login works on production domain and returns role `user`; logged-in redirect to correct dashboard.
- [ ] Hard reload on all dashboard routes and `/batches/[id]` keeps session and renders (no login bounce); unknown route shows custom 404 with Back to Home.
- [ ] Profile update refreshes navbar/top bar instantly; email/role read-only.
- [ ] AI assistant returns grounded reply using seeded open batches, shows loading/error states, works only for buyers, 503 copy on quota.
- [ ] Every mutating action fires a toast; destructive actions show confirmation modal; empty states render.
- [ ] No `alert()`/`confirm()`, no secret in client bundle, `.env` not tracked, footer has new X logo, fully responsive (mobile/tablet/desktop), loading skeletons present.
- [ ] README contains live URL, repo URLs, test credentials, features, AI description, packages, setup.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Browser CORS error on any API call | `CLIENT_URL` not exact origin (scheme/host/port/www/trailing slash) | Match `CLIENT_URL` to browser `Origin`; redeploy server; no wildcard |
| `401` right after login / `authClient.token()` fails | Missing credentials on auth client (`credentials: "include"`), wrong `NEXT_PUBLIC_API_URL`, cookie blocked | Check `baseURL`, `credentials: "include"`; production cookies need `secure: true`, `sameSite: "none"` over HTTPS; confirm `trustedOrigins` includes `CLIENT_URL` |
| Cookie not set / not sent in production | Mixed content, `SERVER_URL` http, proxy or Safari ITP | Use HTTPS both sides, `app.set("trust proxy", 1)`, test Chrome; if ITP blocks, evaluate D1 option B (Vercel rewrite proxy) |
| Google login `redirect_uri_mismatch` | Redirect URI differs from registered | Register exact `${BETTER_AUTH_URL}/api/auth/callback/google`; check `BETTER_AUTH_URL` has no trailing slash |
| Google login fails with `account_not_linked` | Existing password account with same email + `disableImplicitLinking: true` (expected) | Log in with email/password; toast instructs this (D4) |
| Better Auth sessions work but JWT verify fails | `BETTER_AUTH_URL` differs from server URL used by JWKS/issuer; server clock skew; token expired | Keep `BETTER_AUTH_URL === SERVER_URL`; `createRemoteJWKSet(new URL(BETTER_AUTH_URL + "/api/auth/jwks"))`; check `iss`/`aud`/`algorithms: ["EdDSA"]` |
| Mongo `Transaction numbers are only allowed on a replica set member or mongos` | Local standalone mongod with `client` passed to adapter | Use Atlas M0 or single-node replica set (§4.4) |
| Atlas connection fails on Render | Network access list / bad URI / password encoding | Add Render egress/IP rule; URL-encode password; include `/krishihaat` DB name |
| SSLCommerz init fails (502) | Wrong store credentials, missing sandbox flag, field mismatch, network timeout | Check server logs (no secrets), verify sandbox `store_id`/`passwd`, re-verify v4 field list with portal; 15 s timeout |
| Payment callback hits `localhost` in production | `SERVER_URL`/`BETTER_AUTH_URL` left as localhost | Set production HTTPS server URL and redeploy; callback URLs built from `SERVER_URL` |
| Payment success page says not confirmed | Validator timeout or mismatch; order remains pending/unpaid | Check Render logs for validator response status; re-test; optional IPN/reconciliation D7 |
| Gemini returns 404 model error | `GEMINI_MODEL` unavailable on key/region or renamed | Check available models in AI Studio; update `GEMINI_MODEL` in Render env; code isolated in `gemini.client.ts` |
| AI returns 503 / 429 | Free-tier quota exhausted or per-user 10/min limiter | Wait/retry; user sees friendly message; adjust limiter if needed |
| Render cold start slow / SSR empty section | Free instance spin-up + SSR fetch timeout | Skeleton/fallback expected; optional uptime ping; paid/always-on instance if needed |
| Vercel still calls old API | `NEXT_PUBLIC_API_URL` changed without redeploy | Redeploy client (build-time inlined) |
| Protected build fails env validation | Missing env var in Render/local `.env` | Add variable per §2.1; config exits listing missing names (never prints values) |
| Seed fails halfway | Existing unique emails/crops or reset flag missing | Re-run idempotent seed; use `npm run seed -- --reset` on disposable DB only |

---

## 9. Secret & Repository Hygiene

- Commit `.env.example` files with placeholders; never commit `.env`, `.env.local`, `.env.production`, or real credentials.
- Keep client and server in separate Git repos (`krishihaat-client`, `krishihaat-server` — D2-A). The docs workspace folder is not pushed into either app repo; never commit server secrets or `.env` files.
- Only `NEXT_PUBLIC_API_URL` is exposed to the browser. Before submission, inspect built client output (`grep` for key names/values) to confirm no server secret leaked.
- Production and local use different `BETTER_AUTH_SECRET`; use sandbox SSLCommerz only; Gemini key restricted to server env.
- If a secret is ever committed or pasted into a shared log, rotate it in the provider and redeploy.
- README test credentials are demo-only (`@krishihaat.test`) and required by the assignment; never reuse those passwords for real accounts.

---

## 10. Environment-Related Decisions (Approved 2026-12-26)

> All decisions D1–D10 are recorded as approved in `ARCHITECTURE.md §14.2`. This table lists their environment consequences only.

| Decision | Impact on environment |
|---|---|
| **D1-A** Better Auth on Express with cross-origin cookies | Current env matrix stands: `BETTER_AUTH_URL=SERVER_URL` (Render), Google redirect on the Render domain, `SameSite=None; Secure` cookies, `trustedOrigins=[CLIENT_URL]`. If Safari ITP blocks cookies and the documented **D1-B** fallback is later adopted, Vercel rewrites `/api/:path*` → Render; `BETTER_AUTH_URL` becomes the client origin, the Google redirect URI moves to the Vercel domain, cookies become first-party; server CORS/trustedOrigins adjust accordingly. |
| **D2-A** Two repositories | App folders are `krishihaat-client/` and `krishihaat-server/`; Vercel imports the client repo root and Render imports the server repo root; each repo has its own `.env.example` and host env settings. |
| **D7-A** No IPN/reconciliation in MVP | No IPN URL env var or callback configuration; only `${SERVER_URL}/api/payments/{success,fail,cancel}` are built. Adopting D7-B later would add `POST /api/payments/ipn` (URL derived from `SERVER_URL`) and optional SSLCommerz IPN settings. |
| **D10-A** Gemini model default | `GEMINI_MODEL=gemini-3.5-flash-lite` in server env; confirm the model is available to the project's key at implementation — only this env value changes. |
| **D9-A** No email verification/password reset | No mail-provider env vars; add them only if email flows are introduced later. |
| **D6-A** Image URLs only | No upload-service env vars or SDK (no `IMGBB_API_KEY`); image URLs are stored as `https://…` strings. |
