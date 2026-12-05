# Plan: Drop WordPress — add backend + client admin to the existing Next.js shop

## Context

PREGMAT is a simple Serbian webshop for a client: browse products/categories, add to basket, submit an order that is **emailed** (no payment). It needs a real database (products, categories, stock/availability, orders), and the **client must be able to edit content and add/edit/delete images** themselves.

WordPress was chosen only for the built-in DB + admin, but the UI work is the pain: free Astra/Spectra forces hand-built blocks and CSS hacks (see `wordpress-migration/STATUS.md`), and you can't drive that well with AI. Meanwhile the **React UI already exists and is finished** (Navbar, Hero, ProductCard, CartDrawer, Footer, filters, pagination) and the data layer is already isolated behind `services/productService.ts` (static data now, Supabase stubs) and `services/orderService.ts` (mock). So the only missing pieces are **database + admin panel + order email** — not UI.

**Decision: stay on the existing Next.js 15 app and embed Payload CMS (v3) in it.** Payload is a free, open-source, code-first CMS that installs inside a Next.js app and auto-generates a polished admin panel (login, product/category lists, image upload/crop/delete, rich text, roles). Everything is TypeScript, which AI edits reliably. The WordPress folder is parked, not deleted (branch `migration-to-wordpress` stays as an archive).

### Why not the alternatives
| Option | Verdict |
|---|---|
| WordPress + WooCommerce (current) | Free-theme limits, UI needs WP-specific skills; hard to drive with AI. Rejected. |
| Supabase + hand-built `/admin` | Viable (code already has Supabase stubs), but you'd write the whole admin UI, auth, image manager yourself. More AI work, worse client UX. Fallback only. |
| Shopify / headless Shopify | Best admin, but monthly fee and payment-centric; overkill for "email an order". |
| Medusa / Saleor | Full commerce engines; heavy to host and learn for this scope. |
| Sanity / Strapi | Fine CMSs, but separate hosted/server app; Payload lives in the same repo and deploy. |

## Target architecture

- **App:** existing Next.js 15 App Router + shadcn/Tailwind UI (unchanged look).
- **CMS/admin:** Payload 3 mounted at `/admin` in the same app. Client logs in there.
- **DB:** Postgres (Payload `@payloadcms/db-postgres`). Free tier: Neon or Supabase Postgres. (SQLite adapter for local dev if simpler.)
- **Images:** Payload `media` collection → S3-compatible object storage in production (Cloudflare R2 / Supabase Storage / Vercel Blob — pick whichever adapter checks out in the spike); local disk in dev.
- **Order email:** Payload email adapter (Resend or SMTP via nodemailer). Order submit → Server Action/route handler → saves order + emails shop owner (and optional customer copy).
- **Hosting:** start on free tiers (Vercel + Neon + R2/Blob), with a documented path to a ~5 EUR VPS + Docker if free-tier limits bite. (Hosting choice was left open by the user.)

### Payload collections / globals
- `categories`: name, slug, image (upload), order.
- `products`: name, slug, description (rich text), price (integer RSD), image(s) (upload), category (relation), `isSpecial`, **`stock` (number)**, **`available` (checkbox / derived from stock > 0)**.
- `orders` (read-only for client in admin): customer name/phone/email/address/note, line items (product ref + name/price snapshot + qty), total, status (`new` / `processed` / `cancelled`), createdAt.
- `media`: image uploads with resized variants (thumb/card/hero).
- `users`: admin accounts (client = editor role; you = admin).
- **Globals** (client-editable site content): `siteSettings` (hero title, subtitle, CTA text, hero image, footer about text, address, phone, email, social links, map embed URL, copyright, order-notification email), `banners` (the two ad placeholders: image + link + on/off).

### Stock/availability logic
- Product card shows "Nema na stanju" and disables "Dodaj u korpu" when `stock <= 0`; quantity stepper capped at stock.
- On order submit the server **re-validates prices and stock from the DB** (never trusts client prices), then decrements stock inside a transaction; rejects with a Serbian message if insufficient.
- Admin can adjust stock manually; optional "restock on cancel" hook for orders.

## Implementation steps (small, verifiable phases)

**Phase 0 — Compatibility spike (do first, ~1 hr).** Payload's docs list specific Next.js/Node/React versions and warn not all Next 15 releases work. Currently project is Next ^15 with **React 18.3** (Next 15 app router expects React 19). Create a throwaway branch, bump to the Payload-supported Next/React/Node versions, confirm `npm run build` still passes and the existing UI renders. Also confirm the chosen storage adapter (R2/S3 vs Vercel Blob) and the `create-payload-app` / manual install path in the current official docs. Decision gate: if the spike fails badly, fall back to Supabase + custom admin.

**Phase 1 — Install Payload + schema.** Add Payload packages, `payload.config.ts`, `app/(payload)/` route group (admin + API), keep the shop under `app/(site)/`. Define the collections/globals above. Create first admin user. Files: `package.json`, `next.config.ts` (wrap with Payload helper; keep `images` config), `app/layout.tsx` (split root layout between site and payload groups so the provider stack `QueryClientProvider → TooltipProvider → CartProvider` only wraps the site), `payload.config.ts`, `collections/*.ts`, `globals/*.ts`.

**Phase 2 — Seed data.** Script `scripts/seed.ts` that reads `data/products.ts` (16 products, 4 categories) and the 5 images in `public/images/` into Payload via the Local API, with initial stock values. Reuse the existing data file as the single seed source.

**Phase 3 — Swap the data layer (UI untouched).** Rewrite the bodies of `fetchCategories`, `fetchProducts`, `fetchSpecialProducts`, `fetchProductById` in `services/productService.ts` to use the Payload Local API (server-side) while keeping their signatures so `ProductsSection`, `SpecialOffersSection`, `CategoriesSection` and TanStack Query hooks keep working. Map Payload docs → existing `Product`/`Category` types in `types/index.ts` and `data/products.ts` (add `stock`, `available`, image URL from media). Remove the Supabase commented code and the SQL block. If the components need server data, fetch in `app/(site)/page.tsx` (server component) and pass as props / `initialData`.

**Phase 4 — Site content from CMS.** Make `HeroSection.tsx`, `Footer.tsx`, `AdBanner.tsx` read from `siteSettings`/`banners` globals (fetched server-side in `page.tsx`, passed down), with current hard-coded values as seed defaults.

**Phase 5 — Orders + email.** Replace the mock in `services/orderService.ts` with a Server Action/route handler: validate with the existing Zod schema (`OrderData` in `types/index.ts`, form in `components/CartDrawer.tsx`), load products from DB, check stock, create `orders` doc, decrement stock, send email via Payload email adapter to `siteSettings.orderEmail`; return the existing Serbian success/error messages so toasts keep working. Add basic rate-limit/honeypot against spam.

**Phase 6 — Stock UX.** Out-of-stock state in `ProductCard.tsx`, quantity cap, cart revalidation message if stock changed.

**Phase 7 — Client-friendly admin.** Serbian labels/descriptions on fields, hide advanced fields, editor role limited to products/categories/media/globals/orders, image size hints (e.g. "preporučeno 1200×800"), short Serbian PDF/README for the client ("kako dodati proizvod").

**Phase 8 — Deploy.** Provision Postgres + object storage + email provider, set env vars (`DATABASE_URI`, `PAYLOAD_SECRET`, storage keys, email keys), deploy, run seed, create client account, test an order end-to-end. Add daily DB backup note.

## Critical files
- Modify: `services/productService.ts`, `services/orderService.ts`, `app/layout.tsx`, `app/page.tsx`, `components/{HeroSection,Footer,AdBanner,ProductCard,ProductsSection,CartDrawer}.tsx`, `data/products.ts` (types/seed), `types/index.ts`, `next.config.ts`, `package.json`, `CLAUDE.md` (update architecture notes).
- New: `payload.config.ts`, `collections/`, `globals/`, `app/(payload)/`, `scripts/seed.ts`, `.env.example`.
- Reuse as-is: all of `components/ui/*`, `context/CartContext.tsx`, styling in `styles/globals.css`, `public/images/*`.

## Verification
1. Phase 0: `npm run build` passes on the upgraded versions; site renders identically.
2. `npm run dev` → `/admin` login works; seeded 16 products/4 categories visible and editable.
3. As the client role: add a product with a new image, edit price/stock, delete an image → changes appear on the homepage/shop after refresh (check cache revalidation).
4. Edit hero title and footer phone in the admin → site reflects it.
5. Add product to cart, submit order: order appears in admin, stock decremented, email arrives at the configured address (use Resend test or Mailpit locally).
6. Out-of-stock product: button disabled; ordering more than stock is rejected server-side with a Serbian message.
7. `npm run lint` and `npm run build` clean; test on mobile viewport.
8. Production smoke test after deploy, including image upload to storage and email delivery.

## Risks / open items
- Next/React/Node version bump required by Payload (handled by the Phase 0 spike; fallback = Supabase + custom admin).
- Image storage adapter choice and free-tier limits (decide in the spike).
- Email deliverability: use a verified domain with Resend/SMTP so order emails don't land in spam.
- Hosting still undecided; plan starts on free tiers and stays portable.
