# Plan: Drop WordPress — add backend + client admin to the existing Next.js shop

> **Updated 2026-12-06 after the client call:** the shop is a catalogue with non-binding order requests. There are no stock numbers: the owner only flags a product "Nema na stanju". Stock logic, stock decrement and the customer copy of the email are removed below. The RPI documents ([requirements](../docs/rpi/pregmat-redesign-payload/requirements.md) and [research](../docs/rpi/pregmat-redesign-payload/research.md)) are the source of truth wherever they differ from this older plan.
>
> **Updated 2026-12-07 (requirements v0.6):** the catalogue is at most about 500 products, created from scratch in an Excel template and loaded **once** by a seed script; after that the owner edits by hand in the admin, so there is **no admin CSV import** (a CSV export for backup stays). Categories have at most 2 levels; the brand is an optional plain text field; price is required; the second notification channel is Telegram.

## Context

PREGMAT is a simple Serbian webshop for a client: browse products/categories, add them to a request ("zahtev"), submit a non-binding order request that is **emailed** (no payment; price, quantity and delivery are agreed by phone). It needs a real database (products, categories, an out-of-stock flag, orders), and the **client must be able to edit content and add/edit/delete images** themselves.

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
- **Order email:** Payload email adapter. Order submit → Server Action/route handler → saves the request + emails the shop owner. **No email goes to the customer**, and no order email is sent from Gmail. A test email service is used in development; at go-live a transactional service (Resend, Postmark or Brevo) on the client's own domain with SPF, DKIM and DMARC. A second notification channel for the owner, **Telegram** (decided in Q-26; the client had asked for Viber, which costs about €100 a month), sends only a short message with no customer data (`TELEGRAM_BOT_TOKEN` is a secret).
- **Hosting:** start on free tiers (Vercel + Neon + R2/Blob), with a documented path to a ~5 EUR VPS + Docker if free-tier limits bite. (Hosting choice was left open by the user. The client's company owns and pays for all hosting accounts.)

### Payload collections / globals
- `categories`: name, slug, optional `parent` (relation to categories; at most 2 levels, a hook refuses a third), optional image, icon, short description, sort order. Deleting a category that has products or subcategories is refused.
- `products` (requirements FR-076): `sku` (šifra; required, unique ignoring case, never changed after go-live), name (may include model or size), slug (auto from the name), category (relation, required), `brand` (**optional plain text**, no collection), `unit` (kom, kg, m², m, l, pak; required), `packaging` (optional text, e.g. "džak 25 kg"), optional `packageQuantity` + `packageUnit` (kg, l, m, m², m³; for the unit price per kg/l/m²), `price` (**required**, whole RSD incl. PDV), optional `oldPrice` (a promotion is `oldPrice > price`; no `isSpecial` flag and no price history), **`outOfStock` (checkbox, label "Nema na stanju", off by default; there is no stock number)**, description (rich text, optional), specification rows (label/value), images (0–8, ordered, the first is the main image), optional barcode (EAN), optional `minQuantity` and `quantityStep` (stored, never enforced), SEO title and description, and a status select "Nacrt" / "Objavljen" (default "Objavljen"; use a plain select, **not Payload drafts**, so that a saved price change is public at once, NFR-006). Name, description, packaging and SEO fields are localizable, with only sr-Latn active.
- `orders` (read-only for client in admin): customer name, phone (required), email (optional), address, note, line items (product ref + name/price snapshot + qty, decimal quantities allowed), estimated total, status (Nova / Potvrđena / Završena / Otkazana), notification-failed marks, createdAt.
- `media`: image uploads with resized variants (thumb/card/hero).
- `users`: admin accounts (client = editor role; you = admin).
- **Globals** (client-editable site content): `siteSettings` (hero title, subtitle, CTA text, hero image, footer about text, address, phone, email, social links, map embed URL, copyright, order-notification email), a promo banner (title, text, image, link, active switch, optional end date; hidden when inactive, never an empty box), the trust-bar items (3 to 4), the payment, delivery and pickup texts, the Telegram connection, and the legal and info page texts (the "Reklamni prostor" placeholders are removed).

### Availability logic (no stock numbers)
- When `outOfStock` is on, the product card and page show the "Nema na stanju" badge, hide the quantity stepper and "Dodaj u zahtev", and show "Pozovite za dostupnost" with the shop's phone. The product stays visible and searchable.
- On request submit the server **re-validates prices and the out-of-stock flag from the DB** (never trusts client prices) and rejects the request with a Serbian message if a line is flagged, in "Nacrt" or deleted. There is no stock decrement, no stock transaction and no restock on cancel.
- The owner flips `outOfStock` on the product or in the product list. The Excel template has a "nema na stanju" column instead of a stock column; after the first load the flag is changed by hand in the admin. There is no recurring import.

## Implementation steps (small, verifiable phases)

**Phase 0 — Compatibility spike (do first, ~1 hr).** Payload's docs list specific Next.js/Node/React versions and warn not all Next 15 releases work. Currently project is Next ^15 with **React 18.3** (Next 15 app router expects React 19). Create a throwaway branch, bump to the Payload-supported Next/React/Node versions, confirm `npm run build` still passes and the existing UI renders. Also confirm the chosen storage adapter (R2/S3 vs Vercel Blob) and the `create-payload-app` / manual install path in the current official docs. Decision gate: if the spike fails badly, fall back to Supabase + custom admin.

**Phase 1 — Install Payload + schema.** Add Payload packages, `payload.config.ts`, `app/(payload)/` route group (admin + API), keep the shop under `app/(site)/`. Define the collections/globals above. Create first admin user. Files: `package.json`, `next.config.ts` (wrap with Payload helper; keep `images` config), `app/layout.tsx` (split root layout between site and payload groups so the provider stack `QueryClientProvider → TooltipProvider → CartProvider` only wraps the site), `payload.config.ts`, `collections/*.ts`, `globals/*.ts`.

**Phase 2 — Seed data.** Script `scripts/seed.ts` that loads the placeholder catalogue (`data/products.ts`: at least 10 categories with some subcategories, 100+ products with the edge cases of requirements C-10) and the images in `public/images/` into Payload via the Local API, marking every record as test data. The same script, with a second mode, **loads the client's filled Excel template once** (requirements FR-134, FR-135): categories from the "Kategorije" sheet, a plain-text brand column, images attached by `<šifra>.jpg`, `<šifra>-2.jpg` … `-8`, invalid rows skipped with a Serbian report, re-runs update by šifra, and it refuses to run when orders exist. Spike it with 500 rows and about 1,000 images (NFR-007). Hand the template to the client at the start of Phase 0 so the data is ready in time.

**Phase 3 — Swap the data layer (UI untouched).** Rewrite the bodies of `fetchCategories`, `fetchProducts`, `fetchSpecialProducts`, `fetchProductById` in `services/productService.ts` to use the Payload Local API (server-side) while keeping their signatures so `ProductsSection`, `SpecialOffersSection`, `CategoriesSection` and TanStack Query hooks keep working. Map Payload docs → existing `Product`/`Category` types in `types/index.ts` and `data/products.ts` (add `outOfStock`, image URL from media). Remove the Supabase commented code and the SQL block. If the components need server data, fetch in `app/(site)/page.tsx` (server component) and pass as props / `initialData`.

**Phase 4 — Site content from CMS.** Make `HeroSection.tsx`, `Footer.tsx`, `AdBanner.tsx` read from `siteSettings`/`banners` globals (fetched server-side in `page.tsx`, passed down), with current hard-coded values as seed defaults.

**Phase 5 — Orders + email.** Replace the mock in `services/orderService.ts` with a Server Action/route handler: validate with the existing Zod schema (`OrderData` in `types/index.ts`, form in `components/CartDrawer.tsx`), load products from DB, check that no line is flagged `outOfStock`, in "Nacrt" or deleted, create the `orders` doc, send email via Payload email adapter to `siteSettings.orderEmail` plus the second notification through the Telegram bot (no stock change); return the Serbian success/error messages so toasts keep working. Add basic rate-limit/honeypot against spam.

**Phase 6 — Availability UX.** The out-of-stock state in `ProductCard.tsx` ("Nema na stanju", "Pozovite za dostupnost") and a cart revalidation message when a product was flagged or its price changed.

**Phase 7 — Client-friendly admin.** Serbian labels/descriptions on fields, hide advanced fields, editor role limited to products/categories/media/globals/orders, image hints ("preporučeno najmanje 1200 px na dužoj strani, beli ili neutralni fon"), a CSV export of products (backup), short Serbian PDF/README for the client ("kako dodati proizvod").

**Phase 8 — Deploy.** Provision Postgres + object storage + email provider, set env vars (`DATABASE_URI`, `PAYLOAD_SECRET`, storage keys, email keys), deploy, run the go-live reset (no test product or order, counter at 000001) and then the one-time seed of the client's catalogue, create client account, test an order end-to-end. Add daily DB backup note.

## Critical files
- Modify: `services/productService.ts`, `services/orderService.ts`, `app/layout.tsx`, `app/page.tsx`, `components/{HeroSection,Footer,AdBanner,ProductCard,ProductsSection,CartDrawer}.tsx`, `data/products.ts` (types/seed), `types/index.ts`, `next.config.ts`, `package.json`, `CLAUDE.md` (update architecture notes).
- New: `payload.config.ts`, `collections/`, `globals/`, `app/(payload)/`, `scripts/seed.ts`, `.env.example`.
- Reuse as-is: all of `components/ui/*`, `context/CartContext.tsx`, styling in `styles/globals.css`, `public/images/*`.

## Verification
1. Phase 0: `npm run build` passes on the upgraded versions; site renders identically.
2. `npm run dev` → `/admin` login works; the seeded placeholder catalogue (10+ categories, 100+ products) is visible and editable.
3. As the client role: add a product with a new image, edit the price, flip the out-of-stock switch, delete an image → changes appear on the homepage/shop after refresh (check cache revalidation).
4. Edit hero title and footer phone in the admin → site reflects it.
5. Add a product to the request and submit it: the order appears in the admin and the email arrives at the configured address (use a test email service or Mailpit locally); no stock changes.
6. Flagged product: no add button, "Pozovite za dostupnost" instead; a request that still contains it is rejected server-side with a Serbian message.
7. `npm run lint` and `npm run build` clean; test on mobile viewport.
8. Production smoke test after deploy, including image upload to storage and email delivery.

## Risks / open items
- Next/React/Node version bump required by Payload (handled by the Phase 0 spike; fallback = Supabase + custom admin).
- Image storage adapter choice and free-tier limits (decide in the spike).
- Email deliverability: use the client's own domain with SPF, DKIM and DMARC (Resend, Postmark or Brevo) so order emails don't land in spam; no Gmail sender.
- The client must fill the Excel template (up to about 500 products with prices and categories) in time; it is the longest client-side path to go-live.
- Telegram sits outside the EEA and its bot can message only a user who pressed Start; the message holds no customer data and email stays mandatory.
- Hosting still undecided; plan starts on free tiers and stays portable.
