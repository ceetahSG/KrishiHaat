# KrishiHaat Client

Next.js (App Router) frontend for **KrishiHaat** — Bangladesh's farm-to-home harvest pre-order marketplace. The UI follows the **Harvest Ledger** design system (cream paper, forest bands, saffron actions).

## Local development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The client expects the API at `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`).

## Scripts

- `npm run dev` — start the development server
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)

## Environment

Only `NEXT_PUBLIC_API_URL` belongs in this app (`.env.local` locally, Vercel env in production). Never add server secrets to the client.
