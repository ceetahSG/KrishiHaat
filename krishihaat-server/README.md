# KrishiHaat Server

The KrishiHaat server is the Express API for the harvest pre-order marketplace.
It provides authentication, marketplace and dashboard endpoints, order and
payment processing, and the buyer Harvest Assistant. The client is maintained
separately in [`../krishihaat-client`](../krishihaat-client/).

## Implemented features

- Better Auth email/password and Google sign-in, session cookies, and
  short-lived JWTs for protected API requests.
- Public crop and harvest-batch listing, search, filtering, sorting, and
  pagination.
- Buyer-scoped pre-orders, order history, payment history, and order totals.
- Grower batch management, order views, and operator dashboard statistics.
- Administrator crop and batch views, user listing, grower verification,
  payment records, and dashboard summaries.
- SSLCommerz sandbox checkout and server-validated payment callbacks.
- Buyer-only Gemini Harvest Assistant using currently open batches as context.
- Demo data seeding with payment fixtures marked separately from real
  transactions.

## Technology

| Area | Technologies |
|---|---|
| Runtime and API | Node.js 22+, Express 5, TypeScript, ECMAScript modules |
| Database | MongoDB, Mongoose, MongoDB Node.js driver |
| Authentication | Better Auth, MongoDB adapter, `jose` JWT verification |
| Validation | Zod |
| Integrations | SSLCommerz sandbox API, Google GenAI SDK |
| Tests and tooling | Node.js test runner, `tsx`, ESLint, TypeScript compiler |

MongoDB must run as a replica set because payment finalization uses MongoDB
transactions. A standalone MongoDB server without replica-set support is not
sufficient.

## Architecture

- `src/server.ts` starts the standalone HTTP server and handles graceful
  shutdown.
- `src/app.ts` exports the Express application used by Vercel. It initializes
  the shared server runtime lazily for serverless requests.
- `src/bootstrap.ts` validates configuration, connects to MongoDB, initializes
  models, creates Better Auth, and builds the Express application.
- `src/express-app.ts` configures request logging, CORS, Better Auth routing,
  request body parsing, API routes, and error handlers.
- Domain data is modeled with Mongoose. Better Auth uses the MongoDB driver and
  its MongoDB adapter, connected to the same configured database.
- Route modules delegate request handling to controllers and business logic to
  services; Zod schemas validate request data.

## Project structure

```text
src/
├── app.ts                 # Vercel Express application entry point
├── bootstrap.ts           # Shared runtime and database initialization
├── express-app.ts         # Express middleware and route setup
├── server.ts              # Standalone HTTP server and shutdown handling
├── config/                # Environment validation and MongoDB connections
├── lib/                   # Responses, errors, logging, constants, validation
├── middlewares/           # Authentication, authorization, validation, errors
├── modules/
│   ├── ai/                # Gemini client and assistant API
│   ├── auth/              # Better Auth configuration
│   ├── batch/             # Harvest batch model, routes, controller, service
│   ├── crop/              # Crop model, routes, controller, service
│   ├── dashboard/         # Operator and admin dashboard endpoints
│   ├── order/             # Order model, routes, controller, service
│   ├── payment/           # Payment model, callbacks, SSLCommerz client
│   └── user/              # User model and user/admin routes
├── routes/                # API router composition
└── types/                 # Express request type extensions
scripts/
└── seed.ts                # Idempotent demo data seeding
tests/                     # Unit and integration tests
```

## Requirements and local development

Use Node.js 22 or later and npm. MongoDB must be available as a replica set.

```bash
cd krishihaat-server
npm ci
cp .env.example .env
```

Replace the safe placeholders in `.env` with local or sandbox configuration.
All runtime variables listed below are validated at startup; the SSLCommerz
configuration must remain in sandbox mode.

```bash
npm run dev
```

The local API listens on `http://localhost:5000` by default. The readiness
endpoint is `GET /api/health`; it returns success only when the Mongoose
connection is ready. Set the client origin in
`krishihaat-client/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## Environment variables

The server loads `.env` from its working directory and validates configuration
with Zod. Use `.env.example` as the safe template; never commit real secrets.

| Variable | Required | Description | Safe example |
|---|---:|---|---|
| `NODE_ENV` | Yes | Runtime mode: `development`, `production`, or `test`. Production requires HTTPS origins. | `development` |
| `PORT` | No | Standalone HTTP server port; defaults to `5000`. | `5000` |
| `MONGODB_URI` | Yes | MongoDB URI for the `krishihaat` database. Use a replica set. | `mongodb://127.0.0.1:27017/krishihaat?replicaSet=rs0` |
| `CLIENT_URL` | Yes | Exact frontend origin used for CORS and Better Auth trusted origins; no path or trailing slash. | `http://localhost:3000` |
| `SERVER_URL` | Yes | Public API origin; no path or trailing slash. | `http://localhost:5000` |
| `BETTER_AUTH_URL` | Yes | Better Auth base URL. Must exactly equal `SERVER_URL`. | `http://localhost:5000` |
| `BETTER_AUTH_SECRET` | Yes | Private Better Auth signing secret of at least 32 characters. Generate a unique value for each environment. | `replace-with-a-random-secret-of-at-least-32-characters` |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID. | `replace-with-google-client-id` |
| `GOOGLE_CLIENT_SECRET` | Yes | Private Google OAuth client secret. | `replace-with-google-client-secret` |
| `SSLCOMMERZ_STORE_ID` | Yes | SSLCommerz sandbox store ID. | `replace-with-sandbox-store-id` |
| `SSLCOMMERZ_STORE_PASSWD` | Yes | Private SSLCommerz sandbox store password. | `replace-with-sandbox-store-password` |
| `SSLCOMMERZ_IS_SANDBOX` | Yes | Must be `true`; production gateway mode is not supported by this implementation. | `true` |
| `GEMINI_API_KEY` | Yes | Private Google Gemini API key. | `replace-with-gemini-api-key` |
| `GEMINI_MODEL` | No | Gemini model name; defaults to `gemini-4-neon`. | `gemini-4-neon` |

The MongoDB URI may contain credentials for your own MongoDB deployment. Keep
those only in local ignored environment files or your hosting provider's
secret store. Never use a real credential as a README example.

### Seed-only configuration

`npm run seed` additionally requires four distinct account emails and
passwords, provided through `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`,
`SEED_OPERATOR_A_EMAIL`, `SEED_OPERATOR_A_PASSWORD`, `SEED_OPERATOR_B_EMAIL`,
`SEED_OPERATOR_B_PASSWORD`, `SEED_BUYER_EMAIL`, and `SEED_BUYER_PASSWORD`.
Each seed password must be at least 12 characters and contain uppercase and
lowercase letters. Supply these values through the process environment or a
secret manager; do not add them to `.env`, which is validated against the
runtime configuration variables. Optional `SEED_DATABASE_NAME` defaults to
`krishihaat` and can select a `krishihaat_`-prefixed test database. Production
seeding also requires `SEED_CONFIRMATION=SEED_DEMO_DATA`. Use only test
credentials and a database you control.

## Authentication and authorization

Better Auth stores its data in MongoDB and supports email/password and Google
sign-in. It serves authentication requests under `ALL /api/auth/*`, including
the token and JWKS endpoints used by the client and API. Google OAuth's
callback URL is:

```text
<SERVER_URL>/api/auth/callback/google
```

The client sends Better Auth session cookies to the API to obtain a short-lived
JWT, then sends protected API requests with a Bearer token. The API verifies
the JWT against Better Auth's JWKS and looks up the current user record before
authorizing a request; role information from an unverified client request is
not trusted.

| Role | Access |
|---|---|
| `user` (buyer) | Buyer profile, order, payment, and Harvest Assistant endpoints |
| `operator` (grower) | Own batch and order management; batch write access requires admin verification |
| `admin` | Crop administration, batch and user management, operator verification, payment and dashboard views |

Public registration accepts buyer and operator accounts. A new operator starts
unverified; an administrator must verify the account before it can create,
edit, change the status of, or delete batches.

## API routes

Custom API routes are mounted under `/api`. Protected routes require a valid
Better Auth Bearer JWT and the appropriate role. Public batch listing accepts
`search`, `category`, `district`, `sort`, `inStock`, `page`, and `limit`
parameters; default sorting is by harvest date and the default page size is
nine.

| Area | Methods and paths | Purpose / access |
|---|---|---|
| Health | `GET /api/health` | Reports readiness based on the MongoDB connection |
| Authentication | `ALL /api/auth/*` | Better Auth sign-in, sign-up, session, token, JWKS, and provider routes |
| User | `GET /api/users/me` | Current authenticated user's profile |
| Crops | `GET /api/crops` | List active crops |
| Crop administration | `GET /api/admin/crops`; `POST`, `PATCH`, `DELETE /api/crops` | Admin crop listing and management |
| Public batches | `GET /api/batches`; `GET /api/batches/:id` | Search/list and view a batch |
| Grower batches | `GET /api/operator/batches`; `POST /api/batches`; `PATCH /api/batches/:id`; `PATCH /api/batches/:id/status`; `DELETE /api/batches/:id` | Own batch management; writes require a verified operator |
| Batch orders | `GET /api/batches/:id/orders` | Orders for an operator's own batch |
| Admin batches | `GET /api/admin/batches` | Admin batch listing |
| Operator dashboard | `GET /api/operator/stats` | Operator summary |
| Admin users | `GET /api/admin/users`; `PATCH /api/admin/users/:id/verify` | List users and verify/unverify operator accounts |
| Admin dashboard | `GET /api/admin/stats`; `GET /api/admin/payments` | Admin summary and paginated payment records |
| Buyer orders | `POST /api/orders`; `GET /api/orders/my`; `GET /api/orders/my/stats`; `GET /api/orders/:id` | Create a pre-order and access the signed-in buyer's orders and totals |
| Buyer payments | `GET /api/payments/my` | Signed-in buyer's payment history |
| Payment callbacks | `POST /api/payments/success`; `POST /api/payments/fail`; `POST /api/payments/cancel` | SSLCommerz form callbacks; validate/update records and redirect to the client |
| Harvest Assistant | `POST /api/ai/chat` | Buyer-only chat grounded in open batch data |

The payment callback endpoints accept gateway form posts and redirect the
browser; they are not ordinary JSON API responses. The detailed request and
response shapes are in the project
[API specification](../API_SPEC.md).

## MongoDB and transactions

The same `MONGODB_URI` is used by Mongoose for marketplace models and by the
MongoDB Node.js driver for Better Auth's adapter. Models and indexes are
initialized during runtime setup. Payment callback finalization uses a MongoDB
transaction to record a validated payment, deduct available batch inventory,
and update order state together. Use a replica-set deployment in development,
testing, and production.

## SSLCommerz payments

The implementation calls the SSLCommerz sandbox endpoints only.
`SSLCOMMERZ_IS_SANDBOX` must be `true`; setting it to `false` fails validation
and production gateway mode is rejected. Store credentials on the server only.

The backend constructs the gateway callback URLs from `SERVER_URL`:

```text
<SERVER_URL>/api/payments/success
<SERVER_URL>/api/payments/fail
<SERVER_URL>/api/payments/cancel
```

Successful callbacks are validated with SSLCommerz before payment records or
inventory are finalized. Demo seed payment records are explicitly marked as
fixtures and are not real gateway transactions.

## Gemini Harvest Assistant

`POST /api/ai/chat` is available to authenticated buyer accounts. The server
provides Gemini with the user's question and a limited list of currently open,
in-stock batches with future harvest dates; the assistant is instructed to
ground batch-specific answers in that catalogue. The server uses the configured
`GEMINI_API_KEY` and `GEMINI_MODEL`, and sends the request with `store: false`.

## Validation and error handling

Zod schemas validate request bodies, query parameters, identifiers, and
environment configuration. Express error middleware converts known
application, validation, database, and body-parser errors into the API's
standard JSON error envelope. Unexpected errors are logged; production
responses use a generic server-error message rather than returning internal
details. The request body parsers enforce a 100 KB limit.

## Scripts

Run these commands from `krishihaat-server/`:

| Command | Purpose |
|---|---|
| `npm run dev` | Run the standalone API with `tsx` watch mode |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm start` | Run the compiled standalone server |
| `npm run typecheck` | Type-check without emitting files |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Node.js test suite |
| `npm run seed` | Seed demo data using the seed-only environment variables |

## Tests

Run the suite with:

```bash
npm test
```

MongoDB-backed integration tests are opt-in. Set `AUTH_TEST_MONGODB_URI` to a
disposable local replica-set URI to run them:

```bash
AUTH_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/?replicaSet=rs0' npm test
```

Do not point integration tests at production data.

## Production build

For a standalone Node.js deployment:

```bash
npm ci
npm run build
npm start
```

The standalone server listens on `PORT`, defaulting to `5000`. Vercel uses the
separate Express application entry point described below rather than starting
the standalone listener.

## Vercel deployment

Deploy the backend as a separate Vercel project connected to the same GitHub
repository as the client. Vercel's Express integration can detect the default
Express export in `src/app.ts`; the API is served as a Vercel Function. See
Vercel's [Express deployment documentation](https://vercel.com/docs/frameworks/backend/express).

| Vercel setting | Value |
|---|---|
| Root Directory | `krishihaat-server` |
| Install Command | `npm ci` |
| Build Command | Leave at Vercel's Express default for automatic function detection |
| Output Directory | Leave unset |

Configure the backend runtime variables from the table above in Vercel. In
production:

- Set `NODE_ENV=production` and use HTTPS origins for `CLIENT_URL`,
  `SERVER_URL`, and `BETTER_AUTH_URL`.
- Set `BETTER_AUTH_URL` equal to `SERVER_URL`; set `CLIENT_URL` to the exact
  deployed client origin. CORS and Better Auth trust that exact origin.
- Set the frontend's `NEXT_PUBLIC_API_URL` to the deployed API origin.
- Use a replica-set MongoDB deployment and configure its network access for the
  Vercel function.
- Register `<SERVER_URL>/api/auth/callback/google` as the Google OAuth
  callback URL and configure the frontend origin with the provider.
- Keep SSLCommerz in sandbox mode. This implementation does not support live
  gateway mode.
- Store all secrets in Vercel's environment-variable settings, not in source
  control. Do not put backend secrets in the client project.

`npm run build` remains the package's TypeScript compilation command for local
production checks and non-Vercel deployments; Vercel's Express integration
builds the function from the exported application entry point.

The health endpoint for a deployment is `GET <SERVER_URL>/api/health`.
Deployment domains must be supplied by the deployment owner; this README does
not assume or publish a live URL.
