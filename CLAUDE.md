# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project at a glance

**PREGMAT** is a webshop for a **real client**: a Serbian construction-materials and tools supplier. Customers browse the catalogue, add products to a request (**"zahtev"**, never "korpa" in the UI) and submit it. The request is **non-binding and sent by email to the shop; there is no online payment, and the site holds no stock numbers**. The shop agrees price, quantity and delivery with the customer by phone (or by email when the customer left one and does not answer). The owner only flags products as "Nema na stanju" in the admin. The catalogue holds at most about 500 products, and the shop gets about 5 requests per week today.

- **Customers:** mainly **professional contractors and tradespeople** (izvođači, majstori), so write copy and UX for people who buy often and in larger quantities.
- **Client (shop owner):** has **basic computer skills**. They must add, edit and delete products, prices and images, and flag a product as out of stock, **on their own**, without a developer. Every admin decision must favour simplicity.
- **Target:** launch **as soon as possible**, with no fixed date (the earlier aim was about 1 month from December 2026). Go live when the go-live gate in [docs/rpi/pregmat-redesign-payload/requirements.md](docs/rpi/pregmat-redesign-payload/requirements.md) (goal G-04) passes. Prefer a solid minimal version over nice-to-haves, and keep a list of what's deferred.
- **Developer:** a solo developer (.NET background, 2 years of React) working with an AI-assisted workflow (requirements → plan → implementation).

### Current state and direction

| Area | State |
|---|---|
| UI | **Redesigned on placeholder data** (RPI phases 1–6 of [docs/rpi/pregmat-redesign-payload/plan.md](docs/rpi/pregmat-redesign-payload/plan.md)): a multi-page Next.js 16 shop with home, category, product, search, promotions, the request drawer and `/zahtev` page, info and legal pages and a Serbian 404. [SITE_DESCRIPTION.md](SITE_DESCRIPTION.md) describes the old Lovable UI and is history only. |
| Data | Placeholder, in [data/placeholder/](data/placeholder/): 100+ products in 10+ categories with the edge cases below, site settings, promo banner and info-page drafts. **All product, contact and legal content is placeholder** (`[PLACEHOLDER` marks); the client will supply real data and photos. The UI reads it only through [services/](services/); Payload replaces the service bodies in Phase 9. |
| Orders | The form validates with Zod and calls the `submitOrder` Server Action in [services/orderService.ts](services/orderService.ts), which re-prices from server data but is a **mock until Phase 10**: nothing is stored or sent, and the confirmation number is an obviously fake `TEST-…`. |
| Deploy today | **None.** The static export and GitHub Pages were removed in Phase 1a; `main` runs CI only. The first (closed) deployment is the preview environment of Phase 7b. |
| **Chosen direction** | **Embed Payload CMS v3 in this Next.js app** to get a database, an admin panel at `/admin`, image uploads and order emails. Plan: [docs/rpi/pregmat-redesign-payload/plan.md](docs/rpi/pregmat-redesign-payload/plan.md) (older input: [plans/payload-cms-migration-plan.md](plans/payload-cms-migration-plan.md)). The Phase 0 compatibility spike is done; the integration starts in Phase 7. |
| WordPress attempt | Archived. [wordpress-migration/](wordpress-migration/) on branch `migration-to-wordpress` is kept for reference only. Don't continue it or delete it. |
| Hosting for Payload | **Undecided.** Payload needs a Node server and Postgres, so GitHub Pages can't host it. Options are in the plan (free tiers such as Vercel + Neon + R2/Blob, or a VPS). Don't lock the code to one provider. The client's company owns and pays for all hosting accounts and registers the `.rs` domain itself. |

### Future features: design so these stay possible

- **Contractor / B2B pricing:** company customers with PIB (tax ID) on orders, quantity discounts, pro-forma invoice (predračun). Don't hard-code "one price per product" in a way that blocks price tiers later.
- **Second language or script:** a Serbian Cyrillic or English version later. Keep user-facing text out of deeply nested logic, and keep data models able to hold translated fields (Payload localization).

Online payment and delivery-cost calculation are **out of scope** for now.

## Commands

```bash
npm install            # Install dependencies (Node 24.22.3+, see .nvmrc)
npm run dev            # Dev server at http://localhost:3000
npm run build          # Production server build (.next)
npm run start          # Serve the production build at http://localhost:3000 (needs APP_ENV in .env.local)
npm run lint           # ESLint 9 flat config (eslint .)
npm run typecheck      # tsc --noEmit
npm test               # Vitest unit and component tests; npm run test:coverage for coverage on lib/**
npm run test:e2e       # Playwright, three browsers (starts `npm run dev` locally; E2E_PORT=3100 for another port)
npm run check:sql      # Fails on string-built SQL (NFR-036)
npm run check:strings  # Serbian UI text only, never "korpa" (NFR-020)
npm run check:build-secrets  # No secret values in .next after a build
npm run check:seo      # Crawls a running build (SEO_BASE_URL, default http://localhost:3000): titles, descriptions, one h1, lang, broken links
npm run db:up          # Postgres (host port 5433) + Mailpit (SMTP 1025, UI http://localhost:8025); db:down stops them
npm run migrate        # Apply Payload migrations (push is off); migrate:status lists them
npm run migrate:create -- <name>  # New migration after a schema change in cms/ (CI fails on drift)
npm run generate:types # Regenerate payload-types.ts; generate:importmap for the admin import map (CI checks both)
npm run test:int       # Payload + Postgres integration tests in tests/int (own database pregmat_int, local only)
npm run seed -- admin <email>     # Create an Administrator (asks for the password; run from PowerShell) and print its second-factor link
npm run seed -- totp <email>      # Set up or replace an account's second factor (NFR-055; lost-phone recovery); logs the account out
npm run seed -- totp-off <email>  # Switch an Editor's second factor off (never an Administrator's)
```

- `lib/env.ts` validates the environment when the server starts (not during `next build`); `.env.example` lists every variable.
- On Windows, stopping `npm run start`/`dev` can leave `next` listening on the port; stop it by PID, or use ports 3100+.
- Package manager: **npm** (`package-lock.json`). Don't add yarn or pnpm lockfiles.

## Architecture (current Next.js app)

**Stack:** Next.js 16 (App Router, Turbopack), React 19, Node 24.22.3+, TypeScript, Tailwind CSS 3, shadcn/ui (Radix UI, trimmed set), React Hook Form + Zod 4, lucide-react icons, sonner toasts. Tests: Vitest and Playwright.

**Data flow:** components and routes get data **only** from [services/](services/) (`productService`, `settingsService`, `pageService`, `cartCheckService`, `orderService`; server-only, wrapped in `React.cache`). Never import `data/*` from components. The services read [data/placeholder/](data/placeholder/) today; the Payload migration (Phase 9) swaps only the service function bodies. Pure logic (catalogue filtering and sorting, cart maths, order schema, settings and page helpers) lives in [lib/](lib/) with no framework or data imports.

**Orders:** [components/cart/RequestForm.tsx](components/cart/RequestForm.tsx) uses React Hook Form with the shared Zod schema in [lib/orders/schema.ts](lib/orders/schema.ts) and calls the `submitOrder` Server Action in [services/orderService.ts](services/orderService.ts). The server validates again and re-prices from its own data; the body is a mock until Phase 10.

**Cart state:** React Context in [context/CartContext.tsx](context/CartContext.tsx) (reducer in [lib/cart/](lib/cart/)), saved in `localStorage` for 30 days from the last visit (`lib/cart/cartStorage.ts`). `CartCheckContext` checks the lines against current prices and availability; `CartUiContext` controls the drawer. It's shown in the drawer and on `/zahtev`.

**Provider stack** ([app/(site)/layout.tsx](app/(site)/layout.tsx), the root layout of the shop route group, a Server Component with `dynamic = "force-dynamic"`; there is no `app/layout.tsx`, ADR-002): [components/SiteProviders.tsx](components/SiteProviders.tsx) → `CartProvider` → `CartCheckProvider` → `CartUiProvider` + the sonner `Toaster`. It wraps **only the shop**; the Payload admin gets its own `(payload)` route group in Phase 7.

**Routing:** multi-page, under `app/(site)/` (see the page map in the UI and design guidelines). Lists keep filters, sort and page in the URL (`?strana=2`). The catch-all `[...nepostojeca]` route sends unknown addresses to the Serbian `not-found.tsx`.

**Components:** grouped by area in [components/](components/): `layout/` (header, menu, footer, trust bar, breadcrumbs), `home/`, `listing/`, `product/`, `cart/`, `pages/` (info pages, contact block, map consent) and `seo/` (JSON-LD). The shadcn/ui primitives in use (`alert-dialog`, `button`, `sheet`, `sonner`) are in [components/ui/](components/ui/). Don't edit those unless needed; prefer composing them, and add a primitive with the shadcn CLI only when a feature needs it. Helpers: [lib/utils.ts](lib/utils.ts) (`cn`), [hooks/](hooks/) (`use-quantity-field`). Visitor text lives in [lib/messages/sr.ts](lib/messages/sr.ts). The path alias `@/*` points to the project root.

**Styling:** HSL CSS variables in [styles/globals.css](styles/globals.css) drive the Tailwind theme in [tailwind.config.ts](tailwind.config.ts). The accent is orange `hsl(35 90% 50%)`, with a neutral "concrete" gray scale and the Roboto font. Dark mode is class-based. There are no custom animations (the `tailwindcss-animate` plugin serves the Sheet and dialog). Use the existing tokens and classes; don't introduce new hard-coded colours. The old Lovable design system is in [SITE_DESCRIPTION.md](SITE_DESCRIPTION.md); the guidelines below take priority.

**Config notes:**
- [next.config.ts](next.config.ts): a standard server build (no static export, no basePath, image optimisation on). `next build` doesn't lint, so run `npm run lint` yourself (CI does). `output: "standalone"` arrives with the Dockerfile in Phase 7b.
- [tsconfig.json](tsconfig.json): `strict`, `noImplicitAny`, `strictNullChecks` and `noUnusedLocals` are on.
- Pages and layouts are Server Components that load data through the services; only interactive parts use `'use client'`. With Payload, keep fetching on the server (Local API) and pass data down as props.

## Payload migration: rules while implementing

Follow [plans/payload-cms-migration-plan.md](plans/payload-cms-migration-plan.md) **phase by phase**. Each phase is a separate feature branch and ends with lint, build and a manual check.

- **Phase 0 first:** Payload requires specific Next.js, React and Node versions. Phase 0 is done: Payload 3.94.2 runs on Next 16.5.1, React 19.3.1 and Node 24.22.3 (see `docs/rpi/pregmat-redesign-payload/notes/spike-results.md`). Check the **current** Payload docs (use context7 or the web) before you install anything. Don't rely on memory for Payload APIs or version requirements.
- **Never trust client prices or availability.** When a request is submitted, reload prices and the out-of-stock flag from the database on the server, validate the request with Zod, and reject lines whose product is flagged, hidden or deleted. There are no stock numbers: no stock check, no stock decrement and no restock on cancel.
- **Order model (client call 2026-12-06):** the order is a non-binding request, so every total is an estimate ("Okvirni iznos"). Quantities may be decimal (e.g. 2,5 m²) with no minimum or step checks. The customer gets only the confirmation screen and **no email**; the owner is notified by email plus a second channel (open question Q-26 in the requirements, Viber costs at least about €100 a month). No order email is sent from Gmail: use a test email service in development and a transactional service (Resend, Postmark or Brevo) with SPF, DKIM and DMARC on the client's own domain at go-live.
- **The admin panel is for a non-technical client:** Serbian labels and descriptions on every field, advanced fields hidden, an editor role limited to products, categories, media, site content and orders (read and status only), and image size hints (e.g. "preporučeno 1200×800").
- Client-editable site content goes in Payload **globals**, not hard-coded values. That covers hero text, contact details, footer, the **promo banner** (image, text, link, on/off, optional end date), **trust-bar items** and the order-notification email address.
- **Product fields required by the redesign:** `sku` (šifra, unique), `unit` (kom, kg, m², m, l, pak), `packaging` (e.g. "vreća 25 kg", "pak = 6 m²"), price **per unit**, an `outOfStock` switch labelled "Nema na stanju" (there is no stock number), optional `minQuantity` and `quantityStep` (stored, never enforced), SEO title and description, and multiple images. Name, description and SEO fields are localizable, with only sr-Latn active. Add these to the plan's `products` collection.
- Secrets go in `.env.local`, with an `.env.example` listing the variable names: `DATABASE_URI`, `PAYLOAD_SECRET`, storage keys and email keys.
- Spam protection on the order form: a honeypot field plus basic rate limiting.

## Language and content

- **Code, identifiers, comments and commit messages:** English.
- **Everything a customer or the client sees:** **Serbian, Latin script.** That covers site UI, toasts, validation messages, emails and Payload admin labels. Use correct diacritics (č, ć, š, ž, đ).
- Prices are integer **RSD**, formatted in Serbian locale (e.g. `1.200 RSD`).
- Contact details, the address, products and descriptions are **placeholders**. Don't invent "real-looking" business details (PIB, real addresses, claims). Mark new placeholder content clearly so the client can replace it.

## UI and design guidelines

The developer isn't a UI specialist. Propose concrete design decisions and explain them briefly, but **don't implement visual changes without approval**. For bigger UI work, show a layout sketch (ASCII or a screenshot) first. Use the `frontend-design` skill for UI work.

### Direction: clean professional catalogue

- **Keep it simple, but make it useful.** Contractors come to find a product, check the price and unit, and send a request fast. Function comes before decoration.
- Bright, calm surfaces with **one accent colour (orange)**, clear hierarchy and dense but readable information. Think of a professional supplier catalogue, not a lifestyle shop.
- No decorative gimmicks: no hover lift or zoom effects, no auto-playing carousels, no gradients over content, no stock-photo filler.
- **Prefer grids and lists over carousels** for categories and products, because a carousel hides content. One carousel at most, and only for promotions.

### Mobile first

- Design for **390px width first**, then scale up to tablet and desktop (1280px+). Contractors often order from a phone on site.
- Tap targets of at least **44×44px**. The quantity stepper and "Dodaj u zahtev" must be easy to use with one thumb.
- On mobile, **search** and **cart** must always be reachable (sticky header), and so must a **call button** (`tel:` link to the shop's phone).
- Filters open in a bottom sheet or drawer on mobile (shadcn `Sheet`/`Drawer`) and sit in a sidebar or top bar on desktop.

### Brand, colour and type

- **Orange stays the brand accent.** Use it for primary buttons, the active state, badges and small highlights, never for large areas.
- **Contrast (WCAG 2.2 AA):** orange `hsl(35 90% 50%)` is only about 2.4:1 against white, so **don't use it for text on white**.
  - Primary button: an orange background with **dark text** (the foreground charcoal, about 6.4:1).
  - Prices: dark foreground, bold.
  - Orange text or links on white: use a darker shade, such as `hsl(30 90% 35%)` (about 5:1). Add it as a theme token (e.g. `--accent-text`) instead of hard-coding it.
  - Check every new colour pair for at least 4.5:1 (text) or 3:1 (large text and UI parts).
- Neutral "concrete" grays for surfaces and borders. Status colours always come **with a text label**, never colour alone. Only unavailable products get a status: a red or gray "Nema na stanju" badge. Available products show no label.
- **Typography:** keep a single sans-serif family (currently Roboto; propose a change only with a reason). Use `tabular-nums` for prices, quantities and SKUs so columns line up. Use a clear size scale with only a few sizes.
- Keep the logo as a text wordmark ("PREGMAT") until the client supplies a logo.
- **Light theme is the priority.** Keep the dark-mode tokens working, but don't design for dark mode or add a toggle unless asked.

### Page map (multi-page)

Use Serbian Latin URL slugs without diacritics:

| Page | Route | Key content |
|---|---|---|
| Home | `/` | Short value proposition with **search**, category grid, current promotions (akcije), client-editable promo banner, trust info, contact |
| Category | `/kategorije/[slug]` | Product list with filters (availability, price, sort), pagination in the URL (`?strana=2`) so links can be shared, and a short category text for SEO |
| Product | `/proizvodi/[slug]` | Image gallery, name, šifra, price per unit, packaging, "Nema na stanju" badge when flagged, quantity + "Dodaj u zahtev", description, specification table, related products |
| Search | `/pretraga?q=` | The same list layout as Category |
| Request (cart) | drawer + `/zahtev` | The drawer for a quick view; a full page for the request form and the confirmation (with an order number) |
| Info | `/kontakt`, `/o-nama`, `/dostava`, `/reklamacije`, `/privatnost` | Contact with map and click-to-call, delivery and pickup, complaints and privacy (required for trust and the law) |

Each page has a unique `<title>`, a meta description, one `<h1>`, breadcrumbs on category and product pages, and Product/BreadcrumbList structured data.

### Header, banners and trust bar

- **Header:** logo, a **prominent search field**, phone number (click-to-call), and cart with an item count. Category navigation goes in the header (a mega-menu or simple list on desktop, the menu sheet on mobile).
- **No empty ad placeholders and no third-party ads.** Remove both "Reklamni prostor" blocks and replace them with:
  1. **A trust or info bar:** a slim strip near the top with 3–4 short, client-editable points, such as delivery, pickup in store, "Poručite telefonom", and contractor terms.
  2. **A promo banner** the client edits in the admin (current akcija, new stock, seasonal offer). It's **hidden when there's no active promotion**, never shown as an empty box.

### Product card and list (the most important component)

Every product card or list row shows:

- An image, or a **consistent fallback** (a neutral placeholder with the category icon) when there's no photo
- The name (two lines max), **šifra** (SKU, small and muted), and **unit and packaging** (e.g. "vreća 25 kg")
- **Price per unit** (e.g. `850 RSD / kom`), and a **"Nema na stanju" badge** only when the owner has flagged the product
- A **quantity stepper and "Dodaj u zahtev" directly on the card**, so quick ordering works without opening the product page. For a flagged product they are replaced by "Pozovite za dostupnost" with a `tel:` link, and the product stays visible and searchable.
- An "Akcija" badge (with the old price struck through, if there is one)

Replace the "Pogledaj više" description toggle with a link to the product page (the whole card title or image is a link). Offer a **grid/list view toggle** on listings, because contractors scan faster in a list.

### Request (cart) and order

- Request rows show the name, šifra, unit, quantity stepper, line total and a remove action. The total is always visible and labelled "Okvirni iznos" (an estimate; the final price is agreed by phone). Quantities may be decimal, with no minimum or step checks.
- Request form: name, **phone** and address are required, and email and note are optional (the owner uses the email only to write to the customer by hand). Leave room for optional company fields (**Firma, PIB**) for future B2B, hidden behind a "Poručujem kao firma" checkbox.
- Directly above the submit button: "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku." The button reads "Pošalji zahtev za porudžbinu".
- Validation messages are in Serbian and appear next to the field. After submitting, show only a confirmation screen with the order number and "Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci." No email goes to the customer.

### Components and implementation

- Build with **shadcn/ui + Tailwind tokens** from [styles/globals.css](styles/globals.css) and **lucide-react** icons. Don't use hard-coded hex or HSL values in components; add a token instead.
- Remove unused Lovable leftovers (unused shadcn components or animations) only in a dedicated cleanup change.
- Accessibility: visible focus states, labelled inputs, `alt` text on every product image, keyboard-usable drawers and menus, and `prefers-reduced-motion` respected.
- Performance: responsive images with explicit sizes (no layout shift), and lazy-loading below the fold. Use `next/image` optimisation once the static export is removed.
- Check every UI change at **390px and 1280px**, with long product names, missing images, out-of-stock products and empty states.

### Test and placeholder data

The client will provide real photos and data later. Until then, placeholder data must be **large enough to exercise every UI feature**, such as pagination, filters, search, sorting and empty states:

- At least **10 categories** and at least **10 products per category** (100+ products in total).
- Include edge cases: products **without a photo** (to test the fallback), flagged "Nema na stanju", on promotion (with an old price), very long names, and different units and packaging.
- Use clearly fake but realistic Serbian construction-material names. Use the 5 existing images in `public/images/` (reused per category) or neutral placeholders. Don't download copyrighted product photos.
- Keep the placeholder data in one place (`data/placeholder/` now, the Payload seed script later), so it can be swapped for real data easily.

## Testing

Vitest runs logic and component tests next to the code (`*.test.ts(x)`); Playwright runs the specs in [e2e/](e2e/) on Chromium, Firefox and WebKit (shell, flows for browse, search and filter, product, request, info, layout at 360/390/1280 px, axe accessibility and privacy). CI runs both. The plan is:

- **Vitest** for logic: cart calculations, order validation, price and availability checks, and the Payload-to-UI type mapping.
- **Playwright** for a few end-to-end flows: browse → filter → add to cart → submit order, plus a check of the out-of-stock state.

Extend both through the phases of the RPI plan. For new logic, add tests in the same change. Verify with `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and a manual check of the affected UI on mobile (390px) and desktop widths.

## Git workflow

- `main` runs **CI only** through [.github/workflows/nextjs.yml](.github/workflows/nextjs.yml) (every branch is checked); there is no deployment until the Phase 7b preview environment. Keep `main` green.
- Work on **feature branches** (e.g. `feat/payload-spike`, `feat/order-email`). The developer **merges locally**; there are no PRs.
- Never commit, push, merge or delete branches unless asked.
- The `migration-to-wordpress` branch is an archive. Don't rebase it or delete it.

## Working agreements for Claude

- Show a short plan before non-trivial changes and wait for approval.
- Keep changes scoped to the current phase or task. Note unrelated problems instead of fixing them silently.
- The UI is being redesigned. Follow the UI and design guidelines above, propose design decisions with a short reason, and implement visual changes only after approval.
- Check current docs (context7 or the web) for Payload, Next.js and hosting or email providers before you rely on version-specific APIs or prices.
- Point out risks, especially anything that delays go-live, the client's ease of use, and anything that would block B2B pricing or a second language later.

## Reference docs in this repo

- [SITE_DESCRIPTION.md](SITE_DESCRIPTION.md): the **current (Lovable) UI**, design tokens, data model, catalogue and all Serbian UI text. Use it as a reference for what exists today; the redesign guidelines above take priority where they differ.
- [plans/payload-cms-migration-plan.md](plans/payload-cms-migration-plan.md): the chosen migration plan and phases. Note that it assumes components already use `productService` and a Zod order form, which isn't true yet; redesign phases R0 and R7 make it true.
- [plans/ui-redesign-plan.md](plans/ui-redesign-plan.md): the UI redesign plan (R0–R9), the data model, wireframes, and the order of work relative to Payload.
- [docs/claude-setup-guide.md](docs/claude-setup-guide.md): Claude Code skills, agents and plugins setup for web projects.
- [wordpress-migration/STATUS.md](wordpress-migration/STATUS.md): the archived WordPress attempt and where it stopped. The reasons it was dropped are in the Payload plan's "Why not the alternatives" section.

## RPI workflow

This project uses **RPI: Research → Plan → Implement** (the `rpi` plugin). Each phase writes a document the next
phase reads. Run `/clear` between phases so each one starts with a clean context.

| Phase | Command | Output |
|---|---|---|
| Research | `/rpi:research <idea>` | `docs/rpi/<slug>/research.md`, `requirements.md`, `notes/` |
| Plan | `/rpi:plan docs/rpi/<slug>/requirements.md` | `docs/rpi/<slug>/plan.md` |
| Implement | `/rpi:implement docs/rpi/<slug>/plan.md next` | code + tests, ticked plan, implementation log |
| Validate | `/rpi:validate docs/rpi/<slug>/plan.md` | `docs/rpi/<slug>/validation-report.md` |
| Change a doc | `/rpi:iterate <doc path> <feedback>` | surgical edits, version bump |

Rules:
- Requirements and plans are contracts. Don't implement behaviour that contradicts them without asking; log
  deviations in the plan's *Implementation log*.
- Requirement IDs (FR-, NFR-, US-, BR-, INT-) are never renumbered.
- A human verifies each implementation phase before the next one starts.
- Each phase runs on a feature branch. Never commit, push or merge unless asked (see Git workflow above).

### Stack
- Next.js 16 (App Router), React 19, Node 24.22.3+, TypeScript (strict), Tailwind CSS 3, shadcn/ui, React Hook Form + Zod 4.
  Payload CMS 3.94 is the planned backend.
- Package manager: npm
- Tests: Vitest (logic, installed); Playwright (E2E, installed, specs from Phase 2).
- Dev: `npm run dev` · Build: `npm run build` · Lint: `npm run lint` · Types: `npm run typecheck` · Test: `npm test`

### Conventions
- The sections above (Language and content, UI and design guidelines, Git workflow) still apply; RPI documents
  don't override them.
- Code, identifiers, comments and commits in English; everything customers see in Serbian Latin.
- No implicit `any`, even though tsconfig doesn't enforce it. Money is integer RSD.
- Secrets only in `.env.local`; `.env.example` lists variable names. Never read or print them.
- The older plans in `plans/` predate RPI. Use them as inputs to `/rpi:research`; new initiatives live in
  `docs/rpi/<slug>/`.
