# KrishiHaat Client

The KrishiHaat client is a Next.js web application for browsing harvest
pre-orders and managing buyer, grower, and administrator workflows. It connects
to the separate Express API in [`../krishihaat-server`](../krishihaat-server/).

## Implemented features

- Browse open harvest batches, search by crop or batch name, filter by crop
  category and district, sort results, and paginate. Search and filter state is
  reflected in the URL.
- View batch details and begin a buyer pre-order and payment flow through the
  API.
- Register and sign in with email and password; buyers can also use Google
  sign-in.
- Use buyer pages for profile, orders, and payment history.
- Use grower pages to manage batches and review batch orders. New grower
  accounts require administrator verification before they can manage batches.
- Use administrator pages to manage crops, batches, users, grower verification,
  and payment records, and view dashboard summaries.
- Ask the buyer-only Harvest Assistant questions based on the live open-batch
  catalogue.
- View payment-result pages and responsive public and dashboard layouts.

Payment processing is integrated with the backend's SSLCommerz sandbox. This
client does not provide production payment processing.

## Technology

| Area | Technologies |
|---|---|
| Application | Next.js App Router, React, TypeScript |
| Styling | Tailwind CSS 4, local CSS layers and design tokens |
| Authentication | Better Auth React client and JWT client plugin |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` |
| Components | Radix UI, shadcn-generated components, class-variance-authority |
| Other UI libraries | Lucide React, Motion, Recharts, Sonner, next-themes |

## Project structure

```text
src/
├── app/
│   ├── (public)/       # Public pages, sign-in/up, catalogue, assistant, payments
│   └── (dashboard)/    # Buyer, grower/operator, and admin dashboard routes
├── assets/fonts/       # Self-hosted font files
├── components/
│   ├── auth/           # Authentication and role guards
│   ├── brand/          # Brand elements
│   ├── dashboard/      # Dashboard shells and feature views
│   ├── public/         # Catalogue, authentication, payment, and assistant UI
│   ├── shared/         # Reusable application components
│   ├── theme/          # Theme provider
│   └── ui/             # Reusable UI primitives
├── lib/                # API/auth clients, configuration, formatting, validators
├── styles/             # Design tokens and base, component, dashboard styles
└── types/              # Shared client-side TypeScript types
public/images/          # Public image assets
```

## Requirements and local development

Use Node.js 22 or later and npm. The API must also be running for data-backed
features; authenticated workflows require a configured backend and MongoDB.

```bash
cd krishihaat-client
npm ci
cp .env.example .env.local
```

Set the API origin in `.env.local`, then start the development server:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If
`NEXT_PUBLIC_API_URL` is unset, the client uses `http://localhost:5000`.

## Environment variables

| Variable | Required | Description | Example |
|---|---:|---|---|
| `NEXT_PUBLIC_API_URL` | For non-default API origins | API origin only, with no path, credentials, query, fragment, or trailing slash. This value is included in the browser bundle and is not a secret. | `http://localhost:5000` |

For production, set this to the deployed backend origin, for example
`https://<api-domain>`. Changing this public variable in Vercel requires a new
build/deployment. Do not put backend secrets in the client environment.

## API and authentication

All application API requests use the origin from `NEXT_PUBLIC_API_URL`. Public
requests omit credentials; protected requests obtain a Better Auth-issued
short-lived JWT and send it as `Authorization: Bearer <token>`. The access
token is cached in memory rather than browser storage. If a request returns
401, the client attempts one token refresh and retry.

Better Auth session requests include cookies. The backend must allow the exact
frontend origin through CORS and Better Auth trusted origins. See the
[backend README](../krishihaat-server/README.md) for backend environment
variables and authentication configuration.

## Styling and themes

Global styles are loaded from `src/app/globals.css`, which imports the design
tokens and base, component, and dashboard style layers. Tailwind utilities are
used alongside project-specific CSS. The UI primitives in `components/ui/`
provide reusable accessible controls.

The app supports **Light**, **Dark**, and **System** themes. System preference
is the default; `next-themes` applies a class to the document and persists the
selected preference in browser local storage. Theme-aware colors and semantic
tokens are defined in `src/styles/tokens.css`.

## Available scripts

Run these commands from `krishihaat-client/`:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run build` | Create the production build |
| `npm run start` | Serve the production build locally |

There is no client test script configured in `package.json`.

## Production build

```bash
npm ci
npm run build
npm run start
```

Set `NEXT_PUBLIC_API_URL` before building so the client points to the intended
API origin.

## Vercel deployment

Deploy the frontend as its own Vercel project connected to the same GitHub
repository as the backend.

| Vercel setting | Value |
|---|---|
| Root Directory | `krishihaat-client` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | Leave at the Next.js default |

Set `NEXT_PUBLIC_API_URL` to `https://<api-domain>` in the Vercel project's
environment variables, then deploy. Configure the backend's `CLIENT_URL` and
Better Auth trusted origin to the exact frontend origin. Use HTTPS for
production and verify sign-in, direct page navigation, and payment-result
flows after deployment. Do not add credentials or private keys to this
project's environment.
