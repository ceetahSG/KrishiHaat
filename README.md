# KrishiHaat · কৃষিহাট

**Farm-to-home harvest pre-order marketplace for Bangladesh.**

KrishiHaat connects buyers directly with Bangladeshi grower groups before crops are harvested. Growers list upcoming harvest batches by crop, district, harvest date, kilograms and price per kg; buyers reserve whole-kilogram shares, pay through SSLCommerz sandbox, and receive packed harvests near picking day. An administrator curates crops, verifies growers, and monitors platform activity, while a buyer-only Gemini Harvest Assistant helps buyers explore open batches.

> **Project status:** The client and API are implemented and pass local checks and MongoDB-backed integration tests. No production deployment, live domain, Atlas cluster, or public demo credentials are configured or verified yet. SSLCommerz runs in **sandbox mode only**.

---

## Highlights

- **Public marketplace** — search, category/district filters, price and harvest-date sorting, URL-backed state, and pagination.
- **Authentication** — Better Auth email/password login and Google OAuth, session cookies, JWKS-verified short-lived JWTs for API requests, and role enforcement.
- **Buyer workflow** — reserve harvests by the kilogram, view orders and payment history, and ask the buyer-only AI Harvest Assistant about open batches.
- **Grower (operator) workflow** — manage own harvest batches and review their orders; new grower accounts require administrator verification before managing batches.
- **Administrator workflow** — manage crops and users, verify operators, inspect batches and payment records, and view dashboard summaries.
- **Safe payments and inventory** — server-calculated totals, SSLCommerz validation, duplicate-callback protection, and transactional stock deduction that prevents overselling.
- **Harvest Ledger design** — responsive public and dashboard interfaces with **Light**, **Dark**, and **System** themes, persisted across reloads without a flash.

---

## Architecture

```text
┌──────────────────────────────┐          HTTPS / JSON          ┌──────────────────────────────────┐
│ krishihaat-client/           │  Authorization: Bearer JWT     │ krishihaat-server/               │
│ Next.js App Router           │ ─────────────────────────────▶ │ Express 5 · TypeScript (ESM)     │
│ React 19 · Tailwind CSS 4    │ ◀───────────────────────────── │ Better Auth · Mongoose · Zod     │
│ Public pages + role dashboards│      CORS (CLIENT_URL)        │ 8 feature modules under /api     │
└──────────────┬───────────────┘                                └───────┬────────────────┬─────────┘
               │                                                        │                │
               │ Better Auth session cookie + Bearer JWT                │                │
               ▼                                                        ▼                ▼
      Browser (buyer / operator / admin)                    MongoDB replica set   External services
                                                           5 app collections     Google OAuth
                                                           + auth collections    SSLCommerz sandbox
                                                                                 Google Gemini API
```

- **`krishihaat-client/`** — Next.js 16 App Router frontend using React 19, TypeScript, Tailwind CSS 4, Radix UI/shadcn primitives, Better Auth React client, Motion, Recharts, Sonner, and `next-themes`.
- **`krishihaat-server/`** — Express 5 + TypeScript ESM API with eight feature modules (`auth`, `user`, `crop`, `batch`, `order`, `payment`, `ai`, `dashboard`), Mongoose 9 for application data, MongoDB Node.js driver for Better Auth, and Zod validation.
- **MongoDB** — exactly five application collections (`users`, `crops`, `batches`, `orders`, `payments`) plus Better Auth-managed collections (`session`, `account`, `verification`, `jwks`). Must run as a **replica set** for payment transactions.

The API is the only security and business-rule boundary. Client-side guards are UX only; the server verifies every JWT, reloads the user's current role from MongoDB, and enforces ownership, pricing, stock, and status transitions.

---

## Repository structure

```text
KrishiHaat/
├── krishihaat-client/       # Next.js frontend
│   ├── src/app/             # Public and dashboard routes
│   ├── src/components/      # Auth, public, dashboard, shared, theme, UI primitives
│   ├── src/lib/             # API/auth clients, validation, formatting
│   └── src/styles/          # Design tokens and component/dashboard styles
├── krishihaat-server/       # Express API
│   ├── src/config/          # Environment validation and MongoDB clients
│   ├── src/middlewares/     # JWT verification, roles, validation, errors
│   ├── src/modules/         # auth, user, crop, batch, order, payment, ai, dashboard
│   ├── scripts/seed.ts      # Idempotent demo seed
│   └── tests/               # Unit and MongoDB-backed integration tests
├── design-system/           # Interactive design-system specimen and tokens
├── API_SPEC.md              # API contracts and endpoint matrix
├── ARCHITECTURE.md          # System and application architecture
├── DATABASE.md              # Schemas, indexes, and data rules
├── DESIGN_SYSTEM.md         # Harvest Ledger design system
├── DEVELOPMENT_PLAN.md      # Phased implementation plan
├── ENVIRONMENT.md           # Environment variables and deployment guide
├── PROJECT_SPEC.md          # Product specification
├── SECURITY.md              # Threat model and security controls
├── TASK_TRACKER.md          # Requirements and verification tracker
└── render.yaml              # Prepared Render blueprint for the API
```

Each app also has its own setup and deployment notes:
[`krishihaat-client/README.md`](./krishihaat-client/README.md) and
[`krishihaat-server/README.md`](./krishihaat-server/README.md).

---

## Prerequisites

- **Node.js 22+** and npm
- **MongoDB replica set** — MongoDB Atlas (free tier works) or a local single-node replica set; standalone MongoDB is insufficient for transactions
- **Google Cloud OAuth 2.0 web client** for Google sign-in
- **SSLCommerz sandbox** store credentials
- **Google AI Studio** API key for Gemini (server-side only)

---

## Local development

### 1. Start the API

```bash
cd krishihaat-server
npm ci
cp .env.example .env
# Fill in the required values in .env — never commit real secrets.
npm run dev
```

The API runs at `http://localhost:5000`. Verify readiness with:

```bash
curl http://localhost:5000/api/health
# {"success":true,"status":"ok"}
```

### 2. Start the client

In a second terminal:

```bash
cd krishihaat-client
npm ci
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev
```

Open `http://localhost:3000`.

Google OAuth callback for local development:

```text
http://localhost:5000/api/auth/callback/google
```

### 3. Optional demo seed

The idempotent seed creates crops, batches across lifecycle states, demo users, and clearly marked test payment fixtures without calling SSLCommerz. Supply distinct account emails and strong passwords through process environment variables:

```bash
SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... \
SEED_OPERATOR_A_EMAIL=... SEED_OPERATOR_A_PASSWORD=... \
SEED_OPERATOR_B_EMAIL=... SEED_OPERATOR_B_PASSWORD=... \
SEED_BUYER_EMAIL=... SEED_BUYER_PASSWORD=... \
npm run seed
```

Production seeding additionally requires `SEED_CONFIRMATION=SEED_DEMO_DATA`. See the [server README](./krishihaat-server/README.md#seed-only-configuration) for details.

---

## Configuration

Server configuration is validated with Zod at startup; missing or invalid variables fail fast without printing secret values.

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Client | API origin used by the browser; non-secret and included in the bundle |
| `NODE_ENV`, `PORT` | Server | Runtime mode and standalone listener port (default `5000`) |
| `MONGODB_URI` | Server | Replica-set URI including database name `krishihaat` |
| `CLIENT_URL` | Server | Exact frontend origin for CORS and Better Auth trusted origins |
| `SERVER_URL`, `BETTER_AUTH_URL` | Server | Exact API origin; these two must match |
| `BETTER_AUTH_SECRET` | Server | Private signing secret, at least 32 characters |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Server | Google OAuth credentials |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_IS_SANDBOX` | Server | SSLCommerz sandbox credentials; `SSLCOMMERZ_IS_SANDBOX` must remain `true` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server | Gemini credentials and model (server-side only) |

Use `.env.example` templates and keep real values in local ignored files or hosting-provider secret stores. Full variable and credential guides: [ENVIRONMENT.md](./ENVIRONMENT.md).

---

## Roles and permissions

| Role | Capabilities |
|---|---|
| **Buyer (`user`)** | Default registration role. Browse and pre-order harvests, view own orders and payments, update profile, use the Harvest Assistant. |
| **Operator / grower (`operator`)** | Self-registers but starts unverified. Can view dashboard and own batches; creating, editing, changing status of, or deleting batches requires administrator verification. |
| **Admin** | Seeded or promoted out of band. Manages crops, batches, users, operator verification, payment records, and dashboard summaries. |

---

## API overview

Custom endpoints live under `/api`; Better Auth handles `ALL /api/auth/*`. Custom routes use JSON envelopes (`{ "success": true, ... }` or `{ "success": false, "message": ... }`). SSLCommerz callbacks are form posts that answer with `303` redirects to the client.

| Area | Example routes |
|---|---|
| Health | `GET /api/health` |
| Authentication | `ALL /api/auth/*`, `GET /api/users/me` |
| Public catalog | `GET /api/crops`, `GET /api/batches`, `GET /api/batches/:id` |
| Buyer | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `GET /api/payments/my`, `POST /api/ai/chat` |
| Operator | `GET /api/operator/stats`, `GET /api/operator/batches`, `/api/batches` create/edit/status/delete, `GET /api/batches/:id/orders` |
| Admin | Crop management, `GET /api/admin/users`, `PATCH /api/admin/users/:id/verify`, admin batch/payment lists, and `GET /api/admin/stats` |
| Payment callbacks | `POST /api/payments/success`, `/fail`, `/cancel` |

See [API_SPEC.md](./API_SPEC.md) for request/response shapes, query parameters, validation rules, and error codes.

---

## Checks and tests

### Client

Run from `krishihaat-client/`:

```bash
npm run lint
npm run typecheck
npm run build
```

There is currently no configured client unit-test script.

### Server

Run from `krishihaat-server/`:

```bash
npm run lint
npm run typecheck
npm run build
npm test
```

MongoDB-backed integration tests are opt-in and use disposable temporary databases:

```bash
AUTH_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0' npm test
```

Do not point integration tests at production data. They inject fake payment/AI clients and do not call SSLCommerz or Gemini.

---

## Deployment

Deployment is **prepared but not applied or verified**. No live URL is assigned.

- **Client:** deploy `krishihaat-client/` as a Vercel project with Root Directory `krishihaat-client`, install `npm ci`, build `npm run build`; set `NEXT_PUBLIC_API_URL` to the deployed API origin before building.
- **API:** a [Render blueprint](./render.yaml) is prepared for `krishihaat-server/` (`npm ci && npm run build`, then `npm start`, health check `/api/health`). The server also exports a lazy Express app from `src/app.ts` for Vercel Functions.
- **Production requirements:** `NODE_ENV=production`, HTTPS origins for `CLIENT_URL`, `SERVER_URL`, and `BETTER_AUTH_URL`, a replica-set MongoDB deployment, configured Google OAuth callback `<SERVER_URL>/api/auth/callback/google`, and sandbox-only SSLCommerz settings.

See [ENVIRONMENT.md](./ENVIRONMENT.md#6-deployment-runbook) for the full deployment runbook and [PRODUCTION_READINESS_REPORT.md](./PRODUCTION_READINESS_REPORT.md) for known verification gaps.

---

## Project documentation

| Document | Contents |
|---|---|
| [PROJECT_SPEC.md](./PROJECT_SPEC.md) | Product requirements, roles, business rules, and user flows |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Frontend/backend architecture, auth/JWT flow, modules, and deployment design |
| [API_SPEC.md](./API_SPEC.md) | Endpoint contracts, validation, status codes, and response shapes |
| [DATABASE.md](./DATABASE.md) | Collection schemas, indexes, ownership fields, and transaction rules |
| [SECURITY.md](./SECURITY.md) | Threat model, authorization, payment integrity, and secret handling |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | Harvest Ledger visual language, tokens, components, and accessibility |
| [design-system/README.md](./design-system/README.md) | Interactive specimen, asset credits, and class map |
| [ENVIRONMENT.md](./ENVIRONMENT.md) | Setup, environment variables, credentials, and deployment runbook |
| [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) | Phased development plan and milestones |
| [TASK_TRACKER.md](./TASK_TRACKER.md) | Requirement tracking and verification status |
| [CHALLENGE_VERIFICATION_REPORT.md](./CHALLENGE_VERIFICATION_REPORT.md) | Verification results for search/filter/sort, auth, pagination, and overselling |
| [PRODUCTION_READINESS_REPORT.md](./PRODUCTION_READINESS_REPORT.md) | Local readiness audit and remaining deployment/provider gaps |

---

## Security notes

- Never commit `.env` files, API keys, OAuth secrets, database credentials, or session material.
- Only `NEXT_PUBLIC_API_URL` belongs in client-exposed configuration; keep all other credentials server-side.
- All authorization, pricing, stock, payment finalization, and ownership checks are enforced by the API.
- Report security issues privately to the project maintainers rather than opening a public issue containing exploit details.
