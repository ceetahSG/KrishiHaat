# KrishiHaat Client

Next.js App Router frontend for KrishiHaat, a Bangladesh farm-to-home harvest
pre-order marketplace. Buyers discover and reserve harvest batches; verified
operators manage listings and fulfilment; admins manage crops, operators, and
payments.

> **Deployment status:** No production frontend URL is assigned or verified.
> This folder is part of the single GitHub project
> [ceetahSG/KrishiHaat](https://github.com/ceetahSG/KrishiHaat), alongside the
> API in `krishihaat-server/`. They are not separate GitHub repositories.

## Features

- Search harvests by batch or crop name, filter by crop category and district,
  sort by price or harvest date, and navigate nine results per page. Search
  state lives in the URL and survives reloads.
- Buyer registration/login, Google sign-in, profile, order and payment history,
  and a Gemini-powered harvest assistant.
- Operator batch management and order fulfilment; admin crop, operator
  verification, batch, and payment management.
- SSLCommerz sandbox checkout and buyer-scoped payment-result pages that read
  the order status from the API.
- Responsive layouts, keyboard-accessible controls, visible loading/error/empty
  states, and route-specific not-found pages.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4
- Better Auth client with cookie session and short-lived Bearer JWTs
- React Hook Form, Zod, Radix UI, Recharts, Lucide, Sonner

## Local setup

Requirements: Node.js 22+ and npm.

```bash
cd krishihaat-client
npm ci
cp .env.example .env.local
```

Set `NEXT_PUBLIC_API_URL` to the Express API origin (default:
`http://localhost:5000`), then start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). A working API, MongoDB
replica set, Better Auth configuration, and required provider credentials are
needed for authenticated journeys.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `NEXT_PUBLIC_API_URL` | Yes | Public origin of the API, without a trailing slash. It is included in the browser bundle and is not a secret. |

Do not put database credentials, Better Auth secrets, Google OAuth secrets,
SSLCommerz credentials, or Gemini keys in this app. Vercel environment changes
to `NEXT_PUBLIC_API_URL` require a new build/deployment.

## Commands

```bash
npm run dev        # Development server
npm run lint       # ESLint
npm run typecheck  # TypeScript without emit
npm run build      # Production build
npm run start      # Serve the production build
```

There is no dedicated client test runner configured. The server integration
suite exercises the API behavior; browser checks against production routes
remain pending.

## API and payment behavior

The API origin supplies the Better Auth session/JWT endpoints and all
marketplace resources. Protected requests use `Authorization: Bearer <JWT>`;
the client obtains the JWT through Better Auth and keeps it in memory only.
See the project-level [API specification](../API_SPEC.md) and
[environment/deployment guide](../ENVIRONMENT.md).

Payments are sandbox-only. The callback URLs belong to the backend:

```text
https://<api-origin>/api/payments/success
https://<api-origin>/api/payments/fail
https://<api-origin>/api/payments/cancel
```

The payment-result page reads the buyer-owned order from the API before
displaying a confirmed or refund-pending outcome; callback query parameters
alone are not trusted as proof of payment. Seeded payment examples are labelled
as demo records and are not real SSLCommerz transactions.

## Deployment

Deployment has not been performed or verified. To deploy this folder to
Vercel, connect the existing `ceetahSG/KrishiHaat` GitHub project and set the
Vercel project **Root Directory** to `krishihaat-client`. Set
`NEXT_PUBLIC_API_URL` to the deployed API origin before building. Configure
that exact frontend origin as the backend's `CLIENT_URL` and Better Auth
trusted origin. Use HTTPS and test login, direct navigation, and reloads after
the domains are configured.

No live URL or production test-account credentials are available yet. Seed
account emails/passwords are chosen via server-side `SEED_*` environment
variables; see the [server README](../krishihaat-server/README.md). Do not
commit or publish those passwords.
