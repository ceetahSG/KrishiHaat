# KrishiHaat API

Express 5 + TypeScript API for the KrishiHaat farm-to-home harvest pre-order
marketplace.

> **Deployment status:** No production API URL, Atlas deployment, or live
> test-account credentials are configured or verified. This folder is part of
> the single GitHub project
> [ceetahSG/KrishiHaat](https://github.com/ceetahSG/KrishiHaat), alongside the
> client in `krishihaat-client/`; these are not separate repositories.

## Features

- Better Auth email/password and Google login, JWT/JWKS issuance, and
  database-backed user identity and role authorization.
- MongoDB-backed crop and harvest-batch CRUD, operator ownership checks,
  server-side batch search/filter/sort/pagination, and status transitions.
- Buyer-scoped orders and payment history; SSLCommerz sandbox checkout and
  validated callbacks.
- Atomic inventory deduction and order/payment finalization in a MongoDB
  transaction. Duplicate valid callbacks cannot deduct stock twice. A valid
  payment with unavailable inventory remains recorded and results in
  `cancelled/refund_pending`.
- Admin, operator, and buyer dashboards' API aggregations; Gemini buyer
  assistant.
- Idempotent demo seed with clearly marked payment fixtures excluded from
  real revenue aggregates. The seed never contacts SSLCommerz.

## Stack and requirements

- Node.js 22+ and npm
- Express 5, TypeScript (ESM), Mongoose 9, MongoDB
- Better Auth, `jose`, SSLCommerz sandbox API, Google GenAI SDK
- MongoDB must be a replica set (Atlas qualifies) for transaction support.

## Local setup

```bash
cd krishihaat-server
npm ci
cp .env.example .env
```

Set the required values in `.env` using a local or sandbox setup. Never commit
real `.env` values. Start the API:

```bash
npm run dev
```

The default address is [http://localhost:5000](http://localhost:5000).
`GET /api/health` returns `{"success":true,"status":"ok"}` when the API is
ready. For the client, set `NEXT_PUBLIC_API_URL=http://localhost:5000` in
`krishihaat-client/.env.local`.

### Required server configuration

See [.env.example](./.env.example) and the project
[environment guide](../ENVIRONMENT.md) for all settings.

| Variable | Purpose |
|---|---|
| `NODE_ENV`, `PORT` | Runtime environment and HTTP port. |
| `MONGODB_URI` | MongoDB replica-set URI with database name `krishihaat`. |
| `CLIENT_URL` | Exact frontend origin allowed by CORS and Better Auth. |
| `SERVER_URL`, `BETTER_AUTH_URL` | Public API origin; these values must match. |
| `BETTER_AUTH_SECRET` | At least 32 characters; keep private and unique per environment. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth web-client credentials. Callback: `${SERVER_URL}/api/auth/callback/google`. |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD` | Server-only SSLCommerz sandbox credentials. `SSLCOMMERZ_IS_SANDBOX` must remain `true`. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server-only AI credentials/model. |

For Google sign-in, register the backend callback URL and the frontend origin
with the OAuth provider. Never put server secrets in the client environment.

## API overview

Custom endpoints use JSON envelopes (`success: true` or `success: false`),
except payment callbacks, which are form posts from SSLCommerz and redirect
the browser. Protected endpoints require a Better Auth-issued Bearer JWT.
Roles and user identity are resolved from verified token data and the current
database user; client-supplied role/email are not authoritative.

| Area | Routes |
|---|---|
| Health | `GET /api/health` |
| Authentication | Better Auth `ALL /api/auth/*`; `GET /api/users/me` |
| Public marketplace | `GET /api/crops`, `GET /api/batches`, `GET /api/batches/:id` |
| Buyer | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/my/stats`, `GET /api/orders/:id`, `GET /api/payments/my`, `POST /api/ai/chat` |
| Operator | `GET /api/operator/stats`, `GET /api/operator/batches`, batch create/edit/delete/status, `GET /api/batches/:id/orders` |
| Admin | Crop management, `GET /api/admin/users`, operator verification, admin batch/payment lists, and dashboard stats |
| Gateway callbacks | `POST /api/payments/success`, `/fail`, `/cancel` |

Full request/response shapes, query parameters, role matrix, error codes, and
callback behavior are in the project
[API specification](../API_SPEC.md).

Public batch search accepts `search`, `category`, `district`, `sort`, `page`,
and `limit`. Filtering and sorting run in MongoDB. The default listing page
size is nine.

## Demo seed and test accounts

The idempotent seed loads 8 crops, 11 batches (including open, sold-out,
dispatched, delivered, and cancelled examples), 6 buyer order/payment fixture
pairs, 2 verified operators, 1 admin, and 1 buyer. Fixture payments are marked
`isTestFixture: true`; they do not represent real SSLCommerz transactions,
cannot be finalized by callbacks, and are excluded from financial totals.

Provide four distinct emails and passwords through the process environment;
the script does not contain or print passwords:

```text
SEED_ADMIN_EMAIL
SEED_ADMIN_PASSWORD
SEED_OPERATOR_A_EMAIL
SEED_OPERATOR_A_PASSWORD
SEED_OPERATOR_B_EMAIL
SEED_OPERATOR_B_PASSWORD
SEED_BUYER_EMAIL
SEED_BUYER_PASSWORD
```

Each password must be at least 12 characters with uppercase and lowercase
letters. Run:

```bash
npm run seed
```

Production seeding additionally requires
`SEED_CONFIRMATION=SEED_DEMO_DATA`. Use only test credentials and a database
you control; do not put production user passwords in source control or this
README. No public test credentials have been provisioned.

## Tests and checks

```bash
npm run typecheck
npm run build
npm test
npm run lint
```

MongoDB integration tests are opt-in and use a disposable replica set; they
inject a fake payment gateway and do not call SSLCommerz:

```bash
AUTH_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/?serverSelectionTimeoutMS=5000' npm test
```

The local full suite passes 36 tests with that setting. Tests use temporary
database names and clean them up. Do not point test runs at production data.

## Sandbox payments

Set the SSLCommerz sandbox merchant credentials only on the server and keep
`SSLCOMMERZ_IS_SANDBOX=true`. Configure the merchant callbacks as:

```text
${SERVER_URL}/api/payments/success
${SERVER_URL}/api/payments/fail
${SERVER_URL}/api/payments/cancel
```

In production these URLs must use the deployed HTTPS API origin. The backend
sets success/fail/cancel destinations; the client cannot supply callback
URLs. Never claim a sandbox callback represents a live payment.

## Deployment

Deployment is not configured or verified yet. Recommended targets are
MongoDB Atlas (replica set), Render for the API, and Vercel for the frontend.
Both applications are subdirectories of this one GitHub project:

- Render service **Root Directory**: `krishihaat-server`
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Health check: `/api/health`
- Vercel project **Root Directory**: `krishihaat-client`

The root [Render blueprint](../render.yaml) is prepared but has not been
applied. Prefer frontend and API hostnames under the same registrable domain
where possible (for example, `shop.example.com` and `api.example.com`) to
reduce cross-site cookie restrictions. Configure Better Auth trusted origins,
CORS, and Google OAuth against the exact final origins.

Set production secrets in the providers' secret environment-variable stores.
Use HTTPS origins; set `BETTER_AUTH_URL` equal to `SERVER_URL`; set `CLIENT_URL`
to the final Vercel origin; set the client's `NEXT_PUBLIC_API_URL` to the API
origin. Configure Better Auth trusted origins, Google OAuth callback, Atlas
network access, and SSLCommerz sandbox callback URLs before testing. Do not
seed production until the database and credentials have been reviewed.
