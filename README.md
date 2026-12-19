# PREGMAT webshop

Catalogue and non-binding order requests ("zahtev") for a Serbian construction-materials and tools
supplier. Visitors browse, search and filter the catalogue, add products to a request and submit it;
the shop agrees price, quantity and delivery by phone. There is no online payment and no stock count.

**Status:** redesign on placeholder data (phases 0–6 of
[docs/rpi/pregmat-redesign-payload/plan.md](docs/rpi/pregmat-redesign-payload/plan.md)). The order
submit is a mock that stores nothing. Payload CMS (admin, database, images, order email) follows in
Phase 7. All product, company and legal content is `[PLACEHOLDER` text until the client supplies it.

## Stack

Next.js 16 (App Router, server-rendered), React 19, TypeScript (strict), Tailwind CSS 3, shadcn/ui
(Radix), React Hook Form + Zod 4. Tests: Vitest and Playwright (Chromium, Firefox, WebKit).
Node 24.22.3 or later (`.nvmrc`); package manager npm.

## Run it locally

```sh
npm install
npm run dev            # http://localhost:3000
```

Production build, as CI and the E2E tests use it:

```sh
npm run build
npm run start          # needs APP_ENV=local in .env.local (see .env.example)
```

`npm run db:up` starts Postgres (host port 5433) and Mailpit (http://localhost:8025) for the Payload
phases; `npm run db:down` stops them. Nothing is deployed: the first closed preview environment comes
with Phase 7b.

## Checks

| Command | What it checks |
|---|---|
| `npm run lint` | ESLint 9 flat config |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` / `npm run test:coverage` | Vitest unit and component tests; coverage on `lib/**` |
| `npm run test:e2e` | Playwright on three browsers. Locally it starts `npm run dev` or reuses a running server; CI runs it against `npm run start`. `E2E_PORT=3100` for another port |
| `npm run check:seo` | Crawls a running build: unique titles, descriptions, one h1, `lang="sr-Latn"` (`SEO_BASE_URL` for another address) |
| `npm run check:strings` | Serbian UI text only, never "korpa" |
| `npm run check:sql` | No string-built SQL |
| `npm run check:build-secrets` | No secrets in the build output |
| `npx audit-ci --config audit-ci.jsonc` | Known vulnerabilities in dependencies |

CI (`.github/workflows/nextjs.yml`) runs all of them on every push.

## Where things are

| Path | Contents |
|---|---|
| `app/(site)/` | Shop routes: home, categories, products, search, promotions, request, info pages, not-found |
| `components/` | Site components; `components/ui/` holds the shadcn primitives in use |
| `lib/` | Pure logic: catalogue engine, cart, order schema, settings and page helpers |
| `services/` | The only data access for the UI (placeholder data now, Payload from Phase 9) |
| `data/placeholder/` | Placeholder catalogue, settings, banner and info-page drafts |
| `e2e/`, `scripts/` | Playwright specs; check scripts |
| `docs/rpi/pregmat-redesign-payload/` | Requirements, plan and implementation log |
