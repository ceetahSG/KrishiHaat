# KrishiHaat — Server (API)

Express 5 + TypeScript (ESM) + Mongoose backend for KrishiHaat.

> **Current stage:** backend foundation, Better Auth, crop/batch APIs, buyer orders, SSLCommerz sandbox payments, and the buyer Harvest Assistant API. Dashboards remain unimplemented.

## Requirements

- Node.js 22 LTS and npm 10+
- MongoDB replica set (Atlas M0, or a local single-node replica set)

## Setup

```bash
npm install
cp .env.example .env   # fill in real local values
npm run dev            # http://localhost:5000
```

The backend mounts Better Auth at `/api/auth/*`. It provides email/password and Google sign-in, cookie-backed sessions, and JWT/JWKS endpoints. Set `CLIENT_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in the backend environment; secrets must not be added to the client. For Google OAuth, configure the callback URL as `${SERVER_URL}/api/auth/callback/google`.

The Mongoose models are `User`, `Crop`, `Batch`, `Order`, and `Payment`. `User` shares the `users` collection with Better Auth; Better Auth's `session`, `account`, `verification`, and `jwks` collections are auth-managed, not application models. The server initializes indexes before accepting traffic.

Protected API routes use `createAuthMiddlewares(config)`: apply `verifyToken` first, then `verifyUser`, `verifyOperator`, or `verifyAdmin`. Batch create/update/delete/status routes use `verifyVerifiedOperator`; read-only operator routes require the operator role and scope results to the authenticated email. Role and verification status are loaded from `users` on every authenticated request; token role claims and request-body identity fields are not trusted.

The crop and batch APIs are mounted under `/api`: active public crops at `GET /crops`; admin crop management at `/admin/crops` and `/crops`; public batch listing/details at `/batches`; owner-scoped operator batch management at `/operator/batches` and `/batches`; operator-owned batch order summaries at `/batches/:id/orders`; and admin batch listings at `/admin/batches`. Public batch responses omit operator email, and management queries scope operator data from the authenticated database user.

Buyer orders and payment history are mounted at `/api/orders` and `/api/payments`. Order creation derives buyer identity and all pricing from the authenticated database user and batch, creates a pending/unpaid order, then starts an SSLCommerz sandbox checkout. Pending orders do not reserve inventory. Only a transaction confirmed by the SSLCommerz Validation API can claim a valid payment and atomically deduct stock; duplicate callbacks cannot deduct it twice. Order and payment reads are scoped to the authenticated buyer.

Set `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWD` only in the server environment; `SSLCOMMERZ_IS_SANDBOX` must be `true`. Configure the SSLCommerz store to post callbacks to:

```text
${SERVER_URL}/api/payments/success
${SERVER_URL}/api/payments/fail
${SERVER_URL}/api/payments/cancel
```

`SERVER_URL` must be the publicly reachable HTTPS origin in production. The API supplies these callback URLs during checkout; no callback URL or payment credential is accepted from the client. Set `AUTH_TEST_MONGODB_URI` to a disposable MongoDB replica set to run order/payment integration tests without contacting the real gateway; those tests inject a fake gateway.

The protected `POST /api/ai/chat` endpoint is available to authenticated buyers only. It loads up to 20 live, open, in-stock batches with future harvest dates and asks Gemini to answer from that catalog; no personal data or chat history is sent. Gemini requests are stateless and server-side, limited to 10 requests per buyer per minute, and use `GEMINI_API_KEY` and `GEMINI_MODEL` only from the backend environment. The `@google/genai` Interactions API call has a 25-second timeout; API credentials and upstream error details are never returned to clients.

Check the server:

```bash
curl http://localhost:5000/api/health
# → {"success":true,"status":"ok"}
```

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with `tsx watch` (development) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server (`node dist/server.js`) |
| `npm run typecheck` | Type-check without emitting files |
| `npm run lint` | Run ESLint |
| `npm test` | Run middleware, SDK adapter, and opt-in MongoDB-backed API integration tests |

MongoDB-backed tests use temporary databases that are dropped after each run. Set `AUTH_TEST_MONGODB_URI` to a disposable MongoDB URI to enable the API and Better Auth integration tests; otherwise they are skipped.

## Foundation layout

```
src/
├── server.ts                  # env → DB connect → HTTP listen → graceful shutdown
├── app.ts                     # Express app: trust proxy, logging, helmet, CORS, Better Auth, body parsing, routes, 404, errors
├── config/
│   ├── env.ts                 # Zod-validated environment (fails fast; never prints values)
│   └── db.ts                  # Mongoose connection
├── lib/
│   ├── api-response.ts        # success/error envelope helpers
│   ├── errors.ts              # AppError, asyncHandler
│   ├── logger.ts              # structured JSON logger
│   └── validation.ts          # shared Zod primitives
├── middlewares/
│   ├── request-logger.ts      # request id + one structured access log line
│   ├── validate.ts            # Zod body/query/params validation middleware
│   └── error-handler.ts       # 404 handler + central error mapper
├── modules/
│   ├── auth/auth.ts           # Better Auth: MongoDB, additional user fields, Google, JWT
│   ├── user/user.model.ts     # User → users (shared with Better Auth)
│   ├── crop/                  # Crop model, schemas, controllers, service, and routes
│   ├── batch/                 # Batch model, schemas, controllers, service, and routes
│   ├── order/                 # Order model, validation, buyer APIs, checkout creation
│   ├── payment/               # Payment model, SSLCommerz adapter, callbacks, buyer history
│   └── ai/                    # Buyer chat, live batch context, prompt, Gemini SDK client
└── routes/
    └── index.ts               # /api router and feature route mounting
```

## API conventions

- Success: `{ "success": true, ...payload }`
- Error: `{ "success": false, "message": "...", "errors"?: [{ "field": "...", "message": "..." }] }`
- Unknown routes answer `404 { "success": false, "message": "Route not found" }`.
- Allowed origin is `CLIENT_URL` only (`credentials: true`). Allowed headers: `Content-Type`, `Authorization`.
- Cookies are not parsed by custom middleware: Better Auth owns its session cookie on `/api/auth/*`; production cookies are `Secure`, `HttpOnly`, and `SameSite=None`. Protected API routes use a Bearer JWT.
