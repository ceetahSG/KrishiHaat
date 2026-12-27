# KrishiHaat — Environment & Deployment Guide

> **Version:** 1.2 · **Date:** 2026-12-27
> **Status:** App code, seed tooling, and local integration tests exist. No cloud deployment, production domain, production Atlas database, or public test accounts have been configured or verified.
> **Repository:** `krishihaat-client/` and `krishihaat-server/` are subdirectories of the single GitHub project [ceetahSG/KrishiHaat](https://github.com/ceetahSG/KrishiHaat), not separate repositories.
> **Companions:** [ARCHITECTURE](./ARCHITECTURE.md) (§11 deployment) · [SECURITY](./SECURITY.md) · [API_SPEC](./API_SPEC.md) · [TASK_TRACKER](./TASK_TRACKER.md)

---

## 1. Overview & Prerequisites

KrishiHaat is two apps in one GitHub project:

| Folder | App | Local URL | Production host |
|---|---|---|---|
| `krishihaat-client/` | Next.js 16 App Router (React 19, TypeScript) | `http://localhost:3000` | Vercel recommended; URL not assigned |
| `krishihaat-server/` | Express 5 + TypeScript ESM + Mongoose 9 + Better Auth | `http://localhost:5000` | Vercel Function ready; deployment not verified |
| docs (`*.md`) | These documents | — | — |

**Install / accounts needed before implementation starts:**

- Node.js **22 LTS** and npm 10+; Git.
- **MongoDB Atlas** account (free M0 replica set is enough) for both development and production. Local `mongod` is optional; if used, run it as a single-node replica set (see §4.4) because the Better Auth adapter is configured with `client` to support transactions.
- **Google Cloud** project with OAuth 2.0 Web client (for Google login).
- **SSLCommerz sandbox** merchant account (`store_id` + `store_passwd`); project stays in sandbox mode.
- **Google AI Studio** API key for Gemini (server-side only).
- A **Vercel** account for the client and optionally the API, or **Render** for the API.

Package versions are recorded in each app's `package.json` and lockfile. The client and server package manifests and lockfiles are in their respective folders.

---

## 2. Environment Variables

Server variables live in `krishihaat-server/.env` (local) and the selected server host's environment settings (production). Client variables live in `krishihaat-client/.env.local` (local) and Vercel → Project Settings → Environment Variables (production). `.env` and `.env.local` are gitignored; `.env.example` files are committed with placeholder values only.

`krishihaat-server/src/config/env.ts` validates every variable below with Zod at boot and exits with a clear message listing missing/invalid names. The client validates `NEXT_PUBLIC_API_URL` at startup/build (`krishihaat-client/src/lib/api-client.ts` / `auth-client.ts`). URL variables must be **absolute, `http(s)://`, and have no trailing slash**.

### 2.1 Server (`krishihaat-server/.env` / production server)

| Variable | Required | Local example | Production example | Validation / notes |
|---|---|---|---|---|
| `NODE_ENV` | yes | `development` | `production` | enum `development \| production \| test`; drives secure cookies, Better Auth limiter, error verbosity |
| `PORT` | no | `5000` | Not used by Vercel Functions | Optional integer 1–65535; defaults to `5000` for local and traditional Node hosting |
| `MONGODB_URI` | yes | `mongodb+srv://krishihaat_app:…@cluster0.xxxxx.mongodb.net/krishihaat?retryWrites=true&w=majority` | Atlas SRV URI for production DB | Must include database name `krishihaat`; Atlas replica set (transactions). Never commit. |
| `CLIENT_URL` | yes | `http://localhost:3000` | Final HTTPS frontend origin (not assigned) | Exact client origin. Used in CORS allowlist, Better Auth `trustedOrigins`, payment callback redirects, Google callback target. No trailing slash. |
| `SERVER_URL` | yes | `http://localhost:5000` | Final HTTPS API origin (not assigned) | Public API origin; used to build SSLCommerz `success_url`/`fail_url`/`cancel_url`. No trailing slash. |
| `BETTER_AUTH_URL` | yes | `http://localhost:5000` | Same as `SERVER_URL` | Must **equal** `SERVER_URL`; Better Auth `baseURL`, JWT `iss`/`aud`, JWKS/token/Google callback base. |
| `BETTER_AUTH_SECRET` | yes | 32+ random chars | different 32+ random chars | min 32 chars; generate with `openssl rand -base64 32`; signs/encrypts Better Auth internals; never reuse across envs |
| `GOOGLE_CLIENT_ID` | yes | `xxxxx.apps.googleusercontent.com` | production OAuth client id | from Google Cloud OAuth Web client |
| `GOOGLE_CLIENT_SECRET` | yes | `GOCSPX-…` | production secret | server-only |
| `SSLCOMMERZ_STORE_ID` | yes | sandbox store id | sandbox store id | from SSLCommerz sandbox merchant panel; never client-side |
| `SSLCOMMERZ_STORE_PASSWD` | yes | sandbox store password | sandbox store password | server-only; used in init + Validation API |
| `SSLCOMMERZ_IS_SANDBOX` | yes | `true` | `true` | boolean; must remain `true` for this assignment (sandbox endpoints only) |
| `GEMINI_API_KEY` | yes | AI Studio key | AI Studio key | server-only; never prefix with `NEXT_PUBLIC_`; never log |
| `GEMINI_MODEL` | yes | `gemini-4-neon` | `gemini-4-neon` | Google Gemini model code; can be changed without code changes |

No other server secrets are required. `config/env.ts` should reject unknown/missing required keys and never print secret values. Optional operational variables (e.g. `LOG_LEVEL`) are not needed for MVP.

### 2.2 Client (`krishihaat-client/.env.local` / Vercel)

| Variable | Required | Local example | Production example | Notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | `http://localhost:5000` | Final HTTPS API origin (not assigned) | Base URL for `authClient`, `apiFetch`, `publicFetch`, and server-side fetch. Public by design. No trailing slash. Must equal `SERVER_URL`/`BETTER_AUTH_URL`. |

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
GEMINI_MODEL=gemini-4-neon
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
3. Network Access → allow egress from the selected API host. If that host does not provide a stable outbound IP, a broader Atlas IP rule may be necessary; document the trade-off and rely on strong credentials + Atlas alerts. For local dev, add your current IP.
4. Copy the SRV connection string, include database name `/krishihaat` before `?`, set as `MONGODB_URI`.
5. Collections and indexes are created during API startup (`Model.init()` + Better Auth). Demo records are optional and created only when the seed script is explicitly run.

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
   - Add the final deployed HTTPS frontend origin after it is assigned.
4. **Authorized redirect URIs**
   - `http://localhost:5000/api/auth/callback/google`
   - Add the deployed API callback only after its HTTPS origin is assigned.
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
   In production `SERVER_URL` must be the final deployed HTTPS API origin (never `localhost`).
4. Local testing: with `SERVER_URL=http://localhost:5000`, SSLCommerz posts the browser back to `http://localhost:5000/api/payments/*`; the buyer's browser must be able to reach localhost (normal local checkout in the same browser). If a tunnel is needed for callback testing, set `SERVER_URL` to the public tunnel URL for that session (and update `BETTER_AUTH_URL`/Google redirect if testing auth through it).
5. Use the sandbox test cards / mobile-banking test numbers provided in the SSLCommerz sandbox portal for bKash, Nagad, cards etc. Never use real card data.
6. The official SSLCommerz documentation site returned `403` to scripted fetches during planning; the live sandbox validator was probed successfully. **Re-verify the exact init field list against the sandbox portal at implementation time** before finalizing `sslcommerz.client.ts`.
7. IPN is optional and deferred (**D7**); if approved, it would call the same idempotent finalisation helper and use `SERVER_URL/api/payments/ipn`.

### 3.5 Google Gemini (AI Studio)

1. Create an API key in Google AI Studio → `GEMINI_API_KEY` (server env only).
2. Choose a model available to your key and quota; default `GEMINI_MODEL=gemini-4-neon`. The server uses the `@google/genai` Interactions API with stateless interactions (`store: false`) and a request timeout.
3. Free-tier 429/RESOURCE_EXHAUSTED is expected under load: API maps to `503` with friendly copy; the UI shows a friendly error bubble. Do not log the key.
4. Never create a `NEXT_PUBLIC_GEMINI_*` variable; the Gemini SDK is never imported in `krishihaat-client/`.

---

## 4. Local Development Setup

These commands apply to the current app implementation.

### 4.1 Server

```bash
cd krishihaat-server
npm ci
cp .env.example .env        # fill with real local values (§2.1, §3)
npm run dev                 # tsx watch src/server.ts → http://localhost:5000
curl http://localhost:5000/api/health
# → {"success":true,"status":"ok"}
```

The server uses ESM and provides `dev`, `build`, `start`, `seed`, `typecheck`, `lint`, and `test` scripts. Set all four distinct seed account emails/passwords in the process environment before running `npm run seed`; see the server README. The seed is idempotent and does not provide a destructive reset option.

### 4.2 Client

```bash
cd krishihaat-client
npm ci
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev                 # Next.js 16 → http://localhost:3000
```

The client provides `dev`, `build`, `start`, `lint`, and `typecheck` scripts. `better-auth` uses `NEXT_PUBLIC_API_URL` and sends the session cookie on auth calls. The two localhost ports are different origins, so CORS still applies.

### 4.3 Seed & test accounts

`npm run seed` creates 8 crops, 11 batches, 2 verified operators, 1 admin, 1 buyer, and 6 order/payment fixture pairs. Provide account credentials through `SEED_ADMIN_*`, `SEED_OPERATOR_A_*`, `SEED_OPERATOR_B_*`, and `SEED_BUYER_*` process variables. Passwords are never embedded in the script or printed. Fixtures cover paid, failed, cancelled, and refund-pending histories, but are not real SSLCommerz payments and are excluded from revenue. The seed updates stable records idempotently; it does not wipe collections.

### 4.4 Local MongoDB without Atlas

Atlas M0 is recommended to match production. If running local MongoDB, use a replica set so Better Auth transactions work:

```bash
mongod --replSet rs0 --dbpath /path/to/data --port 27017
# in mongosh:
rs.initiate()
```

`MONGODB_URI=mongodb://127.0.0.1:27017/krishihaat?replicaSet=rs0`. A standalone `mongod` will break adapter operations that use transactions because the code passes `client` to `mongodbAdapter(db, { client })` (see ARCHITECTURE §12). Do not silently remove `client` in production.

### 4.5 Verification scope

The local server integration suite passed 36 tests with a disposable MongoDB replica set, covering auth/JWT roles, CORS, crop/batch APIs, database search/filter/sort/pagination, payment callbacks, and inventory concurrency. Tests inject a fake gateway; no genuine SSLCommerz transaction is made. Real Google/Gemini provider calls, full browser role journeys, and deployed-route reloads still need verification.

---

## 5. Environment Matrix

| Setting | Local | Production |
|---|---|---|
| Client origin (`CLIENT_URL`) | `http://localhost:3000` | Final HTTPS origin (not assigned) |
| Server origin (`SERVER_URL` = `BETTER_AUTH_URL`) | `http://localhost:5000` | Final HTTPS API origin (not assigned) |
| Client env | `NEXT_PUBLIC_API_URL=http://localhost:5000` | `NEXT_PUBLIC_API_URL=<API origin>` |
| `NODE_ENV` | `development` | `production` |
| Cookie attributes (Better Auth defaults + `advanced.defaultCookieAttributes`) | `httpOnly: true`, `secure: false`, `sameSite: "lax"`, `path: "/"` | `httpOnly: true`, `secure: true`, `sameSite: "none"`, `path: "/"` |
| CORS allowed origin / `trustedOrigins` | `http://localhost:3000` | Exact deployed frontend origin only |
| Google OAuth redirect URI | `http://localhost:5000/api/auth/callback/google` | `${BETTER_AUTH_URL}/api/auth/callback/google` after assigning the API origin |
| SSLCommerz callbacks | `http://localhost:5000/api/payments/{success,fail,cancel}` | `${SERVER_URL}/api/payments/{success,fail,cancel}` after assigning the API origin |
| MongoDB | local replica set or dev Atlas cluster | production Atlas cluster (`krishihaat` DB, least-privilege user) |
| Seed | run locally after setup | run once against production Atlas before submission |
| API host | local Node process | Vercel Function (Node 22; prepared, not deployed) or Render Web Service |
| Client host | local Next dev | Vercel (Next.js 16) |

There is no production deployment configured. Preview deployments require explicit CORS and Better Auth trusted-origin configuration; wildcard origins are not allowed.

---

## 6. Deployment Runbook

### 6.1 Order of provisioning

1. **Atlas:** create production cluster/DB/user/network rule → `MONGODB_URI`.
2. **Server:** choose a provider. For Vercel, import the `ceetahSG/KrishiHaat` project and set Root Directory to `krishihaat-server`; `src/app.ts` is the Express Function entry, with `npm run build` as the build command and no custom start command or `PORT`. For Render, use the root `render.yaml` blueprint. Add all required values from §2.1; `CLIENT_URL`, `SERVER_URL`, and `BETTER_AUTH_URL` must use the final HTTPS origins and the latter two must match.
3. **Vercel (client):** import the same GitHub project; set Root Directory to `krishihaat-client`; framework Next.js; add `NEXT_PUBLIC_API_URL` with the deployed API origin before build.
4. **Google Cloud:** add production JavaScript origin (`CLIENT_URL`) and redirect URI (`${BETTER_AUTH_URL}/api/auth/callback/google`); add test users if consent screen is in Testing.
5. **Server env fix-up:** update `CLIENT_URL` on the selected server host and redeploy (CORS/trustedOrigins/callbacks read env at boot).
6. **Production seed:** do not seed production by default. Only after explicit authorization, provide unique test-only credentials through secure process environment variables, set `SEED_CONFIRMATION=SEED_DEMO_DATA`, run the seed against the intended database, and verify fixture markers and account access. Never copy those passwords into docs or source.
7. **SSLCommerz sandbox test on production:** place a test order; verify callback hits `https://<server>/api/payments/success`, redirects to `https://<client>/payment/success?orderId=…&result=…`, order/payment/stock update; repeat fail and cancel; test sold-out and concurrency path (see `DEVELOPMENT_PLAN.md §6`).
8. **Hard reload / deep-link test:** login and reload every route (`/dashboard/user/orders`, `/batches/[id]`, filtered `/batches?...`, `/payment/success?...`, etc.) — no bounce to login on private reload; unknown route shows custom 404.
9. **Documentation finalize:** record verified production URLs and securely distribute approved demo credentials; do not place passwords in the repository.

### 6.2 Render details

- Environment: Node 22; `npm ci` uses the committed lockfile in `krishihaat-server/`.
- Port: server must listen on `process.env.PORT || 5000` and `0.0.0.0`.
- `app.set("trust proxy", 1)` is required for correct secure cookies and client IP behind Render's proxy.
- Free tier spins down after inactivity; first request can be slow. Client skeletons + SSR timeouts/fallbacks handle it; optional uptime ping to `/api/health` keeps it warm (ops choice).
- Logs: keep only sanitized logs; never log env/secrets/cookies/payment card fields.
- Build must compile TypeScript to `dist/` ESM and start `node dist/server.js`; no dev dependencies required at runtime (`tsx` is dev-only).

### 6.3 Vercel details

- Root Directory = `krishihaat-client`; framework Next.js (App Router); Node 22.x.
- Environment variable `NEXT_PUBLIC_API_URL` must be set for Production **before** build; redeploy if changed.
- No server-only secrets in Vercel env.
- `next.config.ts`: images remote patterns for stock/demo image hosts used in seed and allowed profile/batch/crop image URLs, or use plain `<img>` with `eslint-disable` as needed; consistent rendering. (No file uploads or image optimization service required; D6.)
- Vercel domain must exactly match `CLIENT_URL` on the server (no `www` mismatch unless both configured deliberately).

### 6.4 Vercel backend details

- Create a separate Vercel project from the same GitHub repository with Root Directory `krishihaat-server`; use Node.js 22.x.
- The default Express Function is `src/app.ts`; use `npm run build` and leave the start command unset. `PORT` is not needed for function execution.
- Configure every required variable from §2.1 in the backend project's environment. `SERVER_URL` and `BETTER_AUTH_URL` must be the deployed backend origin; `CLIENT_URL` must be the deployed frontend origin.
- MongoDB connections and the application bootstrap are reused within a warm function instance. Atlas must allow connections from the selected Vercel deployment; confirm networking and database transaction support.
- This repository change prepares the Express adapter but does not verify a Vercel deployment. Test function duration limits, cold starts, authentication callbacks, and SSLCommerz sandbox redirects after deployment.

### 6.5 Domain change checklist

Whenever the client origin changes: update `CLIENT_URL` on the selected server host and redeploy; update Google OAuth JS origin; verify CORS/trustedOrigins/Google login and payment redirects. Whenever the server origin changes: update `SERVER_URL` and `BETTER_AUTH_URL` on the server host; update `NEXT_PUBLIC_API_URL` on Vercel and redeploy; update Google OAuth redirect URI; callbacks automatically use the new `SERVER_URL`; existing JWTs become invalid (issuer/audience changed) — log in again.

---

## 7. Post-Deployment Verification Checklist

**Not run:** no production deployment or production domains are available. Each item must be verified after authorized deployment; do not treat this list as evidence of completion.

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
| Seed fails | Missing/invalid `SEED_*` environment values, account email collision, or database connectivity | Correct the validation error and re-run the idempotent seed; it does not wipe collections |

---

## 9. Secret & Repository Hygiene

- Commit `.env.example` files with placeholders; never commit `.env`, `.env.local`, `.env.production`, or real credentials.
- The client and server are folders in the same Git project. Keep `.env` files and all real credentials untracked; never commit server secrets.
- Only `NEXT_PUBLIC_API_URL` is exposed to the browser. Before submission, inspect built client output (`grep` for key names/values) to confirm no server secret leaked.
- Production and local use different `BETTER_AUTH_SECRET`; use sandbox SSLCommerz only; Gemini key restricted to server env.
- If a secret is ever committed or pasted into a shared log, rotate it in the provider and redeploy.
- Demo credentials are injected through `SEED_*` environment variables and are not published in the repository. Never reuse them for real accounts.

---

## 10. Environment-Related Decisions (Approved 2026-12-26)

> All decisions D1–D10 are recorded as approved in `ARCHITECTURE.md §14.2`. This table lists their environment consequences only.

| Decision | Impact on environment |
|---|---|
| Better Auth on Express with cross-origin cookies | Production requires `BETTER_AUTH_URL=SERVER_URL`, HTTPS origins, `SameSite=None; Secure` cookies, and `trustedOrigins=[CLIENT_URL]`. Browser behavior still needs verification on the final production domains. |
| **Repository layout** One monorepo | App folders are `krishihaat-client/` and `krishihaat-server/`; Vercel and Render connect to the same GitHub project and set the appropriate folder as the root directory. |
| **D7-A** No IPN/reconciliation in MVP | No IPN URL env var or callback configuration; only `${SERVER_URL}/api/payments/{success,fail,cancel}` are built. Adopting D7-B later would add `POST /api/payments/ipn` (URL derived from `SERVER_URL`) and optional SSLCommerz IPN settings. |
| **D10-A** Gemini model default | `GEMINI_MODEL=gemini-4-neon`; override with another supported model in server environment when needed. |
| **D9-A** No email verification/password reset | No mail-provider env vars; add them only if email flows are introduced later. |
| **D6-A** Image URLs only | No upload-service env vars or SDK (no `IMGBB_API_KEY`); image URLs are stored as `https://…` strings. |
