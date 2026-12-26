# KrishiHaat — Server (API)

Express 5 + TypeScript (ESM) + Mongoose backend for KrishiHaat.

> **Current stage:** backend foundation only — environment validation, MongoDB connection, middleware pipeline, health check, error handling and graceful shutdown. Business modules and authentication are added in later phases.

## Requirements

- Node.js 22 LTS and npm 10+
- MongoDB replica set (Atlas M0, or a local single-node replica set)

## Setup

```bash
npm install
cp .env.example .env   # fill in real local values
npm run dev            # http://localhost:5000
```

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

## Foundation layout

```
src/
├── server.ts                  # env → DB connect → HTTP listen → graceful shutdown
├── app.ts                     # Express app: trust proxy, logging, helmet, CORS, body parsing, routes, 404, errors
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
└── routes/
    └── index.ts               # /api router (GET /api/health)
```

## API conventions

- Success: `{ "success": true, ...payload }`
- Error: `{ "success": false, "message": "...", "errors"?: [{ "field": "...", "message": "..." }] }`
- Unknown routes answer `404 { "success": false, "message": "Route not found" }`.
- Allowed origin is `CLIENT_URL` only (`credentials: true`). Allowed headers: `Content-Type`, `Authorization`.
- Cookies are not parsed by custom middleware: Better Auth will own its session cookie on `/api/auth/*` (added in the auth phase); protected API routes use a Bearer JWT.
