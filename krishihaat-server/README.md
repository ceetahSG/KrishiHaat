# KrishiHaat — Server (API)

Express 5 + TypeScript (ESM) + Mongoose backend for KrishiHaat.

> **Current stage:** backend foundation, Better Auth, and the crop/batch API modules. Order creation, payment processing, dashboards, and AI endpoints remain unimplemented.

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
| `npm test` | Run middleware tests and opt-in MongoDB-backed API/auth integration tests |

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
│   ├── order/order.model.ts   # Order → orders
│   └── payment/payment.model.ts # Payment → payments
└── routes/
    └── index.ts               # /api router and feature route mounting
```

## API conventions

- Success: `{ "success": true, ...payload }`
- Error: `{ "success": false, "message": "...", "errors"?: [{ "field": "...", "message": "..." }] }`
- Unknown routes answer `404 { "success": false, "message": "Route not found" }`.
- Allowed origin is `CLIENT_URL` only (`credentials: true`). Allowed headers: `Content-Type`, `Authorization`.
- Cookies are not parsed by custom middleware: Better Auth owns its session cookie on `/api/auth/*`; production cookies are `Secure`, `HttpOnly`, and `SameSite=None`. Protected API routes use a Bearer JWT.
