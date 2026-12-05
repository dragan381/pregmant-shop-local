# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project at a glance

**PREGMAT** is a webshop for a **real client**: a Serbian construction-materials and tools supplier. Customers browse products, add them to a cart and submit an order. The order is **sent by email to the shop; there is no online payment**. The shop contacts the customer to confirm.

- **Customers:** mainly **professional contractors and tradespeople** (izvođači, majstori), so write copy and UX for people who buy often and in larger quantities.
- **Client (shop owner):** has **basic computer skills**. They must add, edit and delete products, prices, stock and images **on their own**, without a developer. Every admin decision must favour simplicity.
- **Target:** a working launch within **about 1 month** (from December 2026). Prefer a solid minimal version over nice-to-haves, and keep a list of what's deferred.
- **Developer:** a solo developer (.NET background, 2 years of React) working with an AI-assisted workflow (requirements → plan → implementation).

### Current state and direction

| Area | State |
|---|---|
| UI | **Works, but needs a redesign.** It's a Next.js 15 single-page shop generated with Lovable (Vite) and migrated to Next.js, and [SITE_DESCRIPTION.md](SITE_DESCRIPTION.md) describes it. Its simplicity is good, but it's *too* simple for contractors: it has no product or category pages, too little product information, and empty ad placeholders. Redesign it following **UI and design guidelines** below and the plan [plans/ui-redesign-plan.md](plans/ui-redesign-plan.md) (phases R0–R9, **draft, waiting for approval**). |
| Data | Static, in [data/products.ts](data/products.ts): 16 products and 4 categories. **All product and contact data is placeholder.** The client will supply real data and photos. Placeholder data must be large enough to test the UI properly (see **Test and placeholder data** below). |
| Orders | Mocked in [services/orderService.ts](services/orderService.ts). Nothing is sent. |
| Deploy today | Static export to GitHub Pages from `main` (see Git workflow below). |
| **Chosen direction** | **Embed Payload CMS v3 in this Next.js app** to get a database, an admin panel at `/admin`, image uploads and order emails. Plan: [plans/payload-cms-migration-plan.md](plans/payload-cms-migration-plan.md). **Not started.** Phase 0 (compatibility spike) comes first. |
| WordPress attempt | Archived. [wordpress-migration/](wordpress-migration/) on branch `migration-to-wordpress` is kept for reference only. Don't continue it or delete it. |
| Hosting for Payload | **Undecided.** Payload needs a Node server and Postgres, so GitHub Pages can't host it. Options are in the plan (free tiers such as Vercel + Neon + R2/Blob, or a VPS). Don't lock the code to one provider. |

### Future features: design so these stay possible

- **Contractor / B2B pricing:** company customers with PIB (tax ID) on orders, quantity discounts, pro-forma invoice (predračun). Don't hard-code "one price per product" in a way that blocks price tiers later.
- **Second language or script:** a Serbian Cyrillic or English version later. Keep user-facing text out of deeply nested logic, and keep data models able to hold translated fields (Payload localization).

Online payment and delivery-cost calculation are **out of scope** for now.

## Commands

```bash
npm install       # Install dependencies
npm run dev       # Dev server at http://localhost:3000
npm run build     # Production build (static export to ./out while output: "export" is set)
npm run lint      # ESLint (next lint)
```

- `npm run start` (`next start`) **doesn't work** while `output: "export"` is set in `next.config.ts`. To preview the production build, serve `./out` with a static server (e.g. `npx serve out`). Production paths use the `/pregmant-shop-local` basePath.
- There's **no test framework yet**. See Testing below.
- Package manager: **npm** (`package-lock.json`). Don't add yarn or pnpm lockfiles.

## Architecture (current Next.js app)

**Stack:** Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS 3, shadcn/ui (Radix UI), TanStack Query v5, React Hook Form + Zod, lucide-react icons, sonner and shadcn toasts, embla-carousel.

**Data flow (current, verified):** components (`ProductsSection`, `CategoriesSection`, `SpecialOffersSection`) import static data **directly** from [data/products.ts](data/products.ts). [services/productService.ts](services/productService.ts) (`fetchCategories`, `fetchProducts`, …) and the TanStack Query provider exist but are **not used anywhere**. `productService.ts` also contains dead Supabase comments and SQL.
**Target:** the redesign (phase R0) makes `productService.ts` the **only** way the UI gets data (`getCategories`, `listProducts`, `getProductBySlug`, …). Never import `data/*` from components after that. The Payload migration then swaps only the service function bodies.

**Orders (current):** the order form in [components/CartDrawer.tsx](components/CartDrawer.tsx) uses plain `useState` with HTML `required`. It has **no Zod validation and makes no service call**; it only shows a success toast and clears the cart. `submitOrder` in [services/orderService.ts](services/orderService.ts) is an unused mock, and `OrderData` is in [types/index.ts](types/index.ts). Redesign phase R7 rebuilds this with React Hook Form + Zod.

**Cart state:** React Context in [context/CartContext.tsx](context/CartContext.tsx) handles add, remove, update quantity, clear and the total. State is in memory only, with no localStorage persistence. It's displayed in `CartDrawer.tsx`.

**Provider stack** ([app/layout.tsx](app/layout.tsx)): `QueryClientProvider` → `TooltipProvider` → `CartProvider`. When Payload is added, this stack must wrap **only the shop** (the `app/(site)/` route group), not the Payload admin.

**Routing:** currently a single page. Everything renders in [app/page.tsx](app/page.tsx) with smooth-scroll navigation to `#hero`, `#categories`, `#products` and `#about`. The redesign moves to **multiple pages** (see the page map in the UI and design guidelines).

**Components:** page sections live directly in [components/](components/) (`Navbar`, `HeroSection`, `AdBanner`, `SpecialOffersSection`, `CategoriesSection`, `ProductsSection`, `ProductCard`, `CartDrawer`, `Footer`). The 35+ shadcn/ui primitives are in [components/ui/](components/ui/). Don't edit those unless needed; prefer composing them. Helpers: [lib/utils.ts](lib/utils.ts) (`cn`), [hooks/](hooks/) (`use-toast`, `use-mobile`). The path alias `@/*` points to the project root.

**Styling:** HSL CSS variables in [styles/globals.css](styles/globals.css) drive the Tailwind theme in [tailwind.config.ts](tailwind.config.ts). The accent is orange `hsl(35 90% 50%)`, with a neutral "concrete" gray scale and the Roboto font. Dark mode is class-based. Custom animations: `fade-in`, `slide-in`, `accordion-down`, `accordion-up`. Use the existing tokens and classes; don't introduce new hard-coded colours. The full design system is in [SITE_DESCRIPTION.md](SITE_DESCRIPTION.md).

**Config notes:**
- [next.config.ts](next.config.ts): `output: "export"`, `basePath` and `assetPrefix` set to `/pregmant-shop-local` in production, `images.unoptimized: true`, and `eslint.ignoreDuringBuilds: true` (so run `npm run lint` yourself). The Payload migration removes the static export and basePath.
- [tsconfig.json](tsconfig.json): `strict` is on, but `noImplicitAny`, `noUnusedLocals` and similar checks are off. Write new code as if they were on (no implicit `any`).
- Every interactive component uses `'use client'`, a leftover from the Vite migration. Server Components aren't used yet. With Payload, fetch data on the server (Local API) and pass it down as props or as `initialData`.

## Payload migration: rules while implementing

Follow [plans/payload-cms-migration-plan.md](plans/payload-cms-migration-plan.md) **phase by phase**. Each phase is a separate feature branch and ends with lint, build and a manual check.

- **Phase 0 first:** Payload requires specific Next.js, React and Node versions. This project is on React 18.3, and Payload / Next 15 App Router expect React 19. Check the **current** Payload docs (use context7 or the web) before you install anything. Don't rely on memory for Payload APIs or version requirements.
- **Never trust client prices or stock.** When an order is submitted, reload prices and stock from the database on the server, validate the order with Zod, and decrement stock in a transaction.
- **The admin panel is for a non-technical client:** Serbian labels and descriptions on every field, advanced fields hidden, an editor role limited to products, categories, media, site content and orders (read and status only), and image size hints (e.g. "preporučeno 1200×800").
- Client-editable site content goes in Payload **globals**, not hard-coded values. That covers hero text, contact details, footer, the **promo banner** (image, text, link, on/off, optional end date), **trust-bar items** and the order-notification email address.
- **Product fields required by the redesign:** `sku` (šifra, unique), `unit` (kom, kg, m², m, l, pak), `packaging` (e.g. "vreća 25 kg", "pak = 6 m²"), price **per unit**, `stock` with a derived status (Na stanju / Malo na stanju / Nema na stanju), and multiple images. Add these to the plan's `products` collection.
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

- **Keep it simple, but make it useful.** Contractors come to find a product, check the price, unit and stock, and order fast. Function comes before decoration.
- Bright, calm surfaces with **one accent colour (orange)**, clear hierarchy and dense but readable information. Think of a professional supplier catalogue, not a lifestyle shop.
- No decorative gimmicks: no hover lift or zoom effects, no auto-playing carousels, no gradients over content, no stock-photo filler.
- **Prefer grids and lists over carousels** for categories and products, because a carousel hides content. One carousel at most, and only for promotions.

### Mobile first

- Design for **390px width first**, then scale up to tablet and desktop (1280px+). Contractors often order from a phone on site.
- Tap targets of at least **44×44px**. The quantity stepper and "Dodaj u korpu" must be easy to use with one thumb.
- On mobile, **search** and **cart** must always be reachable (sticky header), and so must a **call button** (`tel:` link to the shop's phone).
- Filters open in a bottom sheet or drawer on mobile (shadcn `Sheet`/`Drawer`) and sit in a sidebar or top bar on desktop.

### Brand, colour and type

- **Orange stays the brand accent.** Use it for primary buttons, the active state, badges and small highlights, never for large areas.
- **Contrast (WCAG 2.2 AA):** orange `hsl(35 90% 50%)` is only about 2.4:1 against white, so **don't use it for text on white**.
  - Primary button: an orange background with **dark text** (the foreground charcoal, about 6.4:1).
  - Prices: dark foreground, bold.
  - Orange text or links on white: use a darker shade, such as `hsl(30 90% 35%)` (about 5:1). Add it as a theme token (e.g. `--accent-text`) instead of hard-coding it.
  - Check every new colour pair for at least 4.5:1 (text) or 3:1 (large text and UI parts).
- Neutral "concrete" grays for surfaces and borders. Status colours always come **with a text label**, never colour alone: green Na stanju, amber Malo na stanju, red or gray Nema na stanju.
- **Typography:** keep a single sans-serif family (currently Roboto; propose a change only with a reason). Use `tabular-nums` for prices, quantities and SKUs so columns line up. Use a clear size scale with only a few sizes.
- Keep the logo as a text wordmark ("PREGMAT") until the client supplies a logo.
- **Light theme is the priority.** Keep the dark-mode tokens working, but don't design for dark mode or add a toggle unless asked.

### Page map (multi-page)

Use Serbian Latin URL slugs without diacritics:

| Page | Route | Key content |
|---|---|---|
| Home | `/` | Short value proposition with **search**, category grid, current promotions (akcije), client-editable promo banner, trust info, contact |
| Category | `/kategorije/[slug]` | Product list with filters (availability, price, sort), pagination in the URL (`?strana=2`) so links can be shared, and a short category text for SEO |
| Product | `/proizvodi/[slug]` | Image gallery, name, šifra, price per unit, packaging, stock status, quantity + add to cart, description, specification table, related products |
| Search | `/pretraga?q=` | The same list layout as Category |
| Cart / order | drawer + `/korpa` | The drawer for a quick view; a full page for the order form and the confirmation (with an order number) |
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
- **Price per unit** (e.g. `850 RSD / kom`) and the **stock status** badge
- A **quantity stepper and "Dodaj u korpu" directly on the card**, so quick ordering works without opening the product page. These are disabled, with a clear label, when the product is out of stock.
- An "Akcija" badge (with the old price struck through, if there is one)

Replace the "Pogledaj više" description toggle with a link to the product page (the whole card title or image is a link). Offer a **grid/list view toggle** on listings, because contractors scan faster in a list.

### Cart and order

- Cart rows show the name, šifra, unit, quantity stepper, line total and a remove action. The total is always visible.
- Order form: name, phone, address and note are required as today, and email is optional. Leave room for optional company fields (**Firma, PIB**) for future B2B, hidden behind a "Poručujem kao firma" checkbox.
- Validation messages are in Serbian and appear next to the field. After submitting, show a confirmation screen with the order number and the text "kontaktiraćemo vas".

### Components and implementation

- Build with **shadcn/ui + Tailwind tokens** from [styles/globals.css](styles/globals.css) and **lucide-react** icons. Don't use hard-coded hex or HSL values in components; add a token instead.
- Remove unused Lovable leftovers (unused shadcn components or animations) only in a dedicated cleanup change.
- Accessibility: visible focus states, labelled inputs, `alt` text on every product image, keyboard-usable drawers and menus, and `prefers-reduced-motion` respected.
- Performance: responsive images with explicit sizes (no layout shift), and lazy-loading below the fold. Use `next/image` optimisation once the static export is removed.
- Check every UI change at **390px and 1280px**, with long product names, missing images, out-of-stock products and empty states.

### Test and placeholder data

The client will provide real photos and data later. Until then, placeholder data must be **large enough to exercise every UI feature**, such as pagination, filters, search, sorting and empty states:

- At least **10 categories** and at least **10 products per category** (100+ products in total).
- Include edge cases: products **without a photo** (to test the fallback), out of stock, low stock, on promotion (with an old price), very long names, and different units and packaging.
- Use clearly fake but realistic Serbian construction-material names. Use the 5 existing images in `public/images/` (reused per category) or neutral placeholders. Don't download copyrighted product photos.
- Keep the placeholder data in one place (`data/products.ts` now, the Payload seed script later), so it can be swapped for real data easily.

## Testing

No framework is installed yet. The plan is:

- **Vitest** for logic: cart calculations, order validation, price and stock checks, and the Payload-to-UI type mapping.
- **Playwright** for a few end-to-end flows: browse → filter → add to cart → submit order, plus a check of the out-of-stock state.

Set up Vitest in redesign phase R0 and Playwright in R9 (see the UI redesign plan), then extend both during the Payload phases. For new logic, add or suggest tests in the same change. Until then, verify with `npm run lint`, `npm run build` and a manual check of the affected UI on mobile (390px) and desktop widths.

## Git workflow

- `main` **auto-deploys to GitHub Pages** through [.github/workflows/nextjs.yml](.github/workflows/nextjs.yml). Treat it as production.
- Work on **feature branches** (e.g. `feat/payload-spike`, `feat/order-email`). The developer **merges locally**; there are no PRs.
- Never commit, push, merge or delete branches unless asked.
- The `migration-to-wordpress` branch is an archive. Don't rebase it or delete it.

## Working agreements for Claude

- Show a short plan before non-trivial changes and wait for approval.
- Keep changes scoped to the current phase or task. Note unrelated problems instead of fixing them silently.
- The UI is being redesigned. Follow the UI and design guidelines above, propose design decisions with a short reason, and implement visual changes only after approval.
- Check current docs (context7 or the web) for Payload, Next.js and hosting or email providers before you rely on version-specific APIs or prices.
- Point out risks, especially for the 1-month launch goal, the client's ease of use, and anything that would block B2B pricing or a second language later.

## Reference docs in this repo

- [SITE_DESCRIPTION.md](SITE_DESCRIPTION.md): the **current (Lovable) UI**, design tokens, data model, catalogue and all Serbian UI text. Use it as a reference for what exists today; the redesign guidelines above take priority where they differ.
- [plans/payload-cms-migration-plan.md](plans/payload-cms-migration-plan.md): the chosen migration plan and phases. Note that it assumes components already use `productService` and a Zod order form, which isn't true yet; redesign phases R0 and R7 make it true.
- [plans/ui-redesign-plan.md](plans/ui-redesign-plan.md): the UI redesign plan (R0–R9), the data model, wireframes, and the order of work relative to Payload.
- [docs/claude-setup-guide.md](docs/claude-setup-guide.md): Claude Code skills, agents and plugins setup for web projects.
- [wordpress-migration/STATUS.md](wordpress-migration/STATUS.md): the archived WordPress attempt and where it stopped. The reasons it was dropped are in the Payload plan's "Why not the alternatives" section.
