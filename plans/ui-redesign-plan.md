# Plan: UI redesign — from one Lovable page to a clean multi-page pro catalogue

Status: **draft, waiting for approval** · Written 2026-12-05 · Follows the **UI and design guidelines** in [CLAUDE.md](../CLAUDE.md)

> **Updated 2026-12-06 after the client call:** the shop is a catalogue with non-binding order requests. There are no stock numbers (the owner only flags a product "Nema na stanju"), the visitor-facing word for the cart is "zahtev" (route `/zahtev`), quantities may be decimal, and no email goes to the customer. There is also no fixed launch date. The [RPI requirements](../docs/rpi/pregmat-redesign-payload/requirements.md) are the source of truth wherever they differ from this older plan (for example the page size of 24).
>
> **Updated 2026-12-07 (requirements v0.6):** at most about 500 products, loaded once from an Excel template. Categories have at most 2 levels (`parentId`). A product has an optional plain-text `brand` (shown on cards, list rows, cart rows and the product page when filled in), a required price, an optional package quantity with its unit (for the unit price per kg/l/m²), an optional EAN and a status "Nacrt" / "Objavljen". There is no `isSpecial` flag: a promotion is `oldPrice > price`. The brand filter (a Should item) is built from the distinct brand texts present.

## 1. Summary

The redesign keeps the simple feel the developer likes and makes the shop useful for **contractors ordering from a phone**:

- Separate pages for each category and product (good for SEO).
- More product information on every card: šifra, unit, packaging and price per unit, plus a "Nema na stanju" badge when the owner flags a product.
- Quick ordering straight from the product list.
- The empty ad spaces become a trust bar and a promo banner the client edits.
- Text and price colours become readable (the orange contrast fix).

The redesign runs on **static placeholder data** (100+ products), so it can ship to GitHub Pages phase by phase. Its new data model is the one the Payload CMS migration will then implement. Payload only swaps the data source and doesn't touch the UI again.

**Estimate:** about 9–11 working days with AI assistance, before Payload. There is no fixed launch date (the aim is as soon as possible), so section 8 lists what can be deferred.

---

## 2. Current state (verified in the code, 2026-12-05)

| Finding | Where | Consequence |
|---|---|---|
| Components import static data **directly**. `productService.ts`, `orderService.ts` and TanStack Query are **not used anywhere**. | `ProductsSection.tsx`, `CategoriesSection.tsx`, `SpecialOffersSection.tsx` import `@/data/products` | There's no data layer to swap yet. R0 creates a real one, which the Payload plan also assumes exists. |
| The order form is plain `useState` with HTML `required`. There's **no Zod** and **no service call**; it only shows a toast. | `CartDrawer.tsx:22-40` | The order flow is rebuilt in R7 with React Hook Form + Zod (already installed). |
| The root layout is `"use client"` and sets `<html lang="en">`. | `app/layout.tsx` | The Next.js `metadata` API can't be used (bad for SEO), and the language is wrong. Fixed in R0. |
| Images use absolute `/images/...` paths, but production uses `basePath: /pregmant-shop-local`. | `ProductCard.tsx:39`, `CartDrawer.tsx:149`, `CategoriesSection.tsx:40`, `HeroSection.tsx:14` | Images **probably 404 on GitHub Pages** (to verify in R0). Fixed with an asset-path helper. |
| Everything is a single page with `scrollIntoView` navigation, and the cart lives in memory only. | `app/page.tsx`, `context/CartContext.tsx` | Moving to multiple pages works because the cart context survives client navigation, but a page reload empties the cart. R0 adds `localStorage` persistence. |
| Prices and links use orange `hsl(35 90% 50%)` as text on white, about 2.4:1 contrast. | Theme tokens and `ProductCard` | Fails WCAG AA (4.5:1). Fixed in R1. |
| Size: `ProductsSection.tsx` 291 lines, `CartDrawer.tsx` 233, `Footer.tsx` 140. 48 shadcn components, many unused. | `components/` | Split into smaller components as each area is rebuilt. Unused UI is cleaned up in R9. |

---

## 3. Target design (summary — details in CLAUDE.md)

### Page map

| Page | Route | Static export (now) | After Payload |
|---|---|---|---|
| Home | `/` | Static | Server-rendered with CMS content |
| Category | `/kategorije/[slug]` | `generateStaticParams`; filters, sort and page are read client-side from the URL (`?strana=2&sort=cena-rastuce&dostupno=1`) | Server-side filtering |
| Product | `/proizvodi/[slug]` | `generateStaticParams` | Server-rendered, with revalidation |
| Search | `/pretraga?q=` | Client-side search over the product list | Server-side search |
| Request (cart) | drawer + `/zahtev` | Client | Client, plus a Server Action for the order |
| Info | `/kontakt`, `/o-nama`, `/dostava`, `/reklamacije`, `/privatnost` | Static | CMS-editable |
| 404 | `not-found.tsx` | Static, in Serbian | same |

### Wireframes (mobile, 390px)

```
HOME                              CATEGORY  /kategorije/cement-i-malteri
┌──────────────────────────┐      ┌──────────────────────────┐
│ Dostava • Preuzimanje • ☎│ ←trust│ PREGMAT        ☎  🛒(3) │
├──────────────────────────┤      │ [🔍 Pretraži proizvode ] │
│ PREGMAT        ☎  🛒(3) │      ├──────────────────────────┤
│ [🔍 Pretraži proizvode ] │      │ Početna › Cement i malteri│
├──────────────────────────┤      │ Cement i malteri  (24)   │
│ Sve za gradnju na        │      │ [⚙ Filteri] [Sort ▾] [▦|☰]│
│ jednom mestu             │      ├──────────────────────────┤
│ Poručite online ili      │      │ ┌──────┐ Portland cement │
│ telefonom: 011 123 4567  │      │ │ img  │ Šifra: CEM-001  │
├──────────────────────────┤      │ └──────┘ vreća 25 kg     │
│ Kategorije               │      │ 850 RSD / kom            │
│ ┌────┐┌────┐┌────┐       │      │[ − 1 + ] [Dodaj u zahtev]│
│ │ 🧱 ││ 🎨 ││ 🧰 │  ...  │      ├──────────────────────────┤
│ └────┘└────┘└────┘       │      │ ...list rows...          │
├──────────────────────────┤      ├──────────────────────────┤
│ [PROMO BANNER – only if  │      │   ‹  1  2  3  ›          │
│  client set an active one]│     └──────────────────────────┘
├──────────────────────────┤
│ Akcije  (grid of cards)  │      PRODUCT  /proizvodi/portland-cement-25kg
├──────────────────────────┤      ┌──────────────────────────┐
│ Zašto PREGMAT (3 points) │      │ Početna › Cement › ...   │
├──────────────────────────┤      │ [   image gallery    ]   │
│ Footer: kontakt, linkovi │      │ Portland cement 25 kg    │
└──────────────────────────┘      │ Šifra: CEM-001           │
                                  │ 850 RSD / kom            │
                                  │ vreća 25 kg              │
                                  │[ − 10 + ] [Dodaj u zahtev]│
                                  │ Opis…                    │
                                  │ Specifikacija (table)    │
                                  │ Slični proizvodi (grid)  │
                                  └──────────────────────────┘
```

On desktop (1280px) the header has search inline and a category menu, the category page has a filter sidebar, and the grid shows 4 columns.

### Data model (static now, the same shape as the future Payload collections)

```ts
type Unit = "kom" | "kg" | "m2" | "m" | "l" | "pak";

interface Category {
  id: number;
  slug: string;            // Serbian Latin, no diacritics: "cement-i-malteri"
  name: string;            // "Cement i malteri"
  description?: string;    // short SEO text for the category page
  image?: string;
  icon?: string;           // lucide icon name, used for card + image fallback
  parentId?: number;       // at most 2 levels: a subcategory has a top-level parent
  order: number;
}

interface Product {
  id: number;
  slug: string;
  sku: string;             // šifra, unique: "CEM-001"
  name: string;            // may include model or size
  brand?: string;          // optional plain text, e.g. "Ceresit"
  description: string;
  price: number;           // required, RSD per unit incl. PDV, integer
  oldPrice?: number;       // shown struck-through when on promotion
  unit: Unit;
  packaging?: string;      // "vreća 25 kg", "pak = 6 m²"
  packageQuantity?: number; // with packageUnit: unit price per kg/l/m² = price ÷ packageQuantity
  packageUnit?: 'kg' | 'l' | 'm' | 'm²' | 'm³';
  ean?: string;            // manufacturer barcode, optional
  outOfStock?: boolean;    // owner switch "Nema na stanju"; the site holds no stock number
  minQuantity?: number;    // stored, never enforced
  quantityStep?: number;   // stepper increment (default 1); typed quantities are never checked against it
  images: string[];        // may be empty → fallback image
  categoryId: number;      // a category or subcategory
  status?: 'nacrt' | 'objavljen'; // default 'objavljen'; 'nacrt' is never shown publicly
  specs?: { label: string; value: string }[];
}

interface SiteSettings {   // future Payload global
  phone: string; email: string; address: string; workingHours: string;
  trustBar: string[];      // 3–4 short items
  promoBanner?: { active: boolean; title: string; text?: string; image?: string;
                  link?: string; endsAt?: string };
}
```

`CartItem` stores `productId`, `slug`, `sku`, `name`, `brand`, `packaging`, `unit`, `price`, `image` and `quantity` (decimal allowed, up to 2 places).

---

## 4. Phases

Each phase gets its own branch (`feat/ui-r0-foundation`, …), which the developer merges locally. Every phase ends with `npm run lint`, `npm run build`, tests (from R0 on), and a manual check at **390px and 1280px**. The site stays deployable after every phase.

### R0: Foundation (no visual change), about 1.5 days

1. **Layout split:** move the providers into `components/providers.tsx` (`"use client"`), so `app/layout.tsx` becomes a Server Component with `metadata` and `<html lang="sr-Latn">`. Move the shop into the `app/(site)/` route group, the structure the Payload plan expects.
2. **Data model:** new types (section 3) in `types/catalog.ts`, plus helpers in `lib/`: `formatPrice` (sr-RS, `1.200 RSD`), `formatUnit` (`m2` → `m²`), `getAvailability` (only "Nema na stanju" or nothing) and `assetPath` (adds `basePath` in production).
3. **Placeholder data:** **12 categories × 10–12 products (about 130)**, written once as plain static data in `data/` (no random generation at runtime). Edge cases: about 10 products without images, about 10 flagged "Nema na stanju", about 12 on promotion with `oldPrice`, a few very long names, every unit type, and specs on about half the products. Use the 5 existing images, reused per category group. Proposed categories:
   - Cement i malteri · Blokovi i opeka · Boje i fasade · Termoizolacija
   - Hidroizolacija · Gips-karton i profili · Keramika i lepkovi
   - Ručni alat · Električni alat · Pričvršćivači · Armatura i mreže · Zaštitna oprema
4. **Data layer:** rewrite `services/productService.ts` as the **only** way the UI gets data:
   - `getCategories()`, `getCategoryBySlug()`
   - `listProducts({ categoryId?, query?, hideUnavailable?, minPrice?, maxPrice?, sort, page, pageSize })` → `{ items, total, pageCount }`
   - `getProductBySlug()`, `getSpecialProducts()`, `getRelatedProducts()`
   - `getSiteSettings()` (from `data/site.ts`)

   Remove the dead Supabase comments and SQL. The Payload migration later swaps these function bodies only.
5. **Cart:** keep the context, add `localStorage` persistence (hydration-safe) and the new `CartItem` shape.
6. **Tests:** install **Vitest** and test `formatPrice`, `getAvailability`, `listProducts` (filtering, sorting, paging) and the cart logic.
7. **Verify** the image paths on a production build (`npm run build` + `npx serve out` under the base path).

**Done when:** the site looks the same as today, all data comes through `productService`, the tests pass, and images load under the basePath.

### R1: Design tokens and base components, about 1 day

- Tokens in `styles/globals.css` and `tailwind.config.ts`:
  - `--accent-text` (`hsl(30 90% 35%)`, about 5:1 on white)
  - status colours `--success` and `--warning` (with text-safe shades)
  - orange primary button with dark text
  - a typography scale with only a few sizes, and `tabular-nums` for numbers
- Base components in `components/shop/`: `Price` (price per unit, old price), `AvailabilityBadge` (shown only for flagged products; always a text label, never colour alone), `QuantityStepper` (44px targets, typed input), `ProductImage` (aspect ratio, lazy loading, fallback with the category icon), `Breadcrumbs`, `SectionHeader`, `EmptyState`.
- Remove the hover lift and zoom effects.

**Done when:** every colour pair is checked at ≥ 4.5:1 (text) or ≥ 3:1 (UI parts), and the components render correctly in isolation (no Storybook; check them on the pages that use them).

### R2: Layout shell, about 1 day

- **TrustBar:** a slim strip with items from `siteSettings.trustBar`.
- **Header:**
  - Mobile: logo, call button and cart on the first row, a full-width search on the second row, a menu sheet with categories.
  - Desktop: logo, inline search, phone, cart and a category menu.
  - Sticky on scroll, with the cart count badge.
- **Footer:** contact (click-to-call, `mailto`), category links, info-page links and working hours. The map iframe moves to `/kontakt` only (performance).
- Remove `Navbar`'s scroll-to-section logic and `onNavigate` prop drilling. The cart drawer is controlled from a small context or the header.

### R3: Category page and product listing, about 2 days

- `/kategorije/[slug]`: breadcrumbs, title with count, a short category description, the listing.
- The listing (shared with search):
  - **`ProductCard` (grid)** and **`ProductRow` (list)**, with a grid/list toggle that's remembered in `localStorage`.
  - Each shows the image, name (2 lines max), šifra, unit and packaging, price per unit, the "Nema na stanju" badge when flagged, Akcija badge with the old price, and the quantity stepper with "Dodaj u zahtev" (replaced by "Pozovite za dostupnost" with a `tel:` link when the product is flagged).
  - The title or image links to the product page. Remove the "Pogledaj više" toggle.
- Filters: availability ("Sakrij nedostupne"), price from–to, sort (name A–Ž and Ž–A, price ascending and descending). They use a `Sheet` on mobile and a sidebar on desktop. "Resetuj filtere" resets **all** filters (today it misses category and sort).
- State lives in URL search params (shareable, works with Back), and the page resets to 1 when filters change. Page size is 12 (grid) or 20 (list).
- Static export: `useSearchParams` sits inside a `Suspense` boundary.
- Add-to-cart feedback: a short toast with the product and quantity, plus the cart badge updating. The drawer doesn't open automatically, so quick multi-adds aren't interrupted.

### R4: Product page, about 1.5 days

- `/proizvodi/[slug]`: breadcrumbs, gallery (main image with thumbnails, fallback when there are no images), name, šifra, price per unit with the old price, packaging, the "Nema na stanju" badge when flagged, quantity stepper with "Dodaj u zahtev", description, specification table and related products (same category, 4 items).
- `generateMetadata` (title and description), plus **Product + Offer + BreadcrumbList JSON-LD** (price in RSD, availability from the out-of-stock switch).

### R5: Home page, about 1 day

- A compact hero (no 600px full-bleed image): headline, one line of value proposition, **search field**, phone CTA.
- Category grid (all 12, icon or image tiles, no carousel).
- `PromoBanner`: renders **only** when `promoBanner.active` is set and `endsAt` hasn't passed.
- "Akcije" grid (up to 8 special products, with a link to see more). One carousel is acceptable here on mobile if the grid feels too long.
- "Zašto PREGMAT" (3 short points) and a contact strip.
- **Delete `AdBanner.tsx` and both "Reklamni prostor" blocks.**

### R6: Search, about 0.5 day

- `/pretraga?q=`: the same listing as R3. The query matches name, šifra and category. Header search submits here.
- No-results state with category suggestions and the phone CTA ("Niste našli? Pozovite nas").

### R7: Cart and order, about 1.5 days

- **Drawer:** rows with name, šifra, unit, stepper, line total and remove; a sticky "Okvirni iznos"; "Nastavi kupovinu" and "Pošalji zahtev" (goes to `/zahtev`).
- **`/zahtev` page:** request review plus the request form with **React Hook Form + Zod**:
  - Required: Ime i prezime, Telefon (Serbian phone pattern) and Adresa dostave.
  - Optional: Email and Napomena.
  - A **"Poručujem kao firma"** checkbox shows Naziv firme and PIB (9 digits, validated).
  - Serbian messages next to each field, plus the honeypot field (ready for the Payload spam rule).
- Directly above the submit button: "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku." The button reads "Pošalji zahtev za porudžbinu".
- Submit calls `orderService.submitOrder()`. It's still a mock, now with the real `OrderData` shape. Then show a **confirmation screen** with an order number (mock format `PG-YYYYMMDD-XXXX`; Payload generates the real one later) and "Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci." The cart is cleared, and no email goes to the customer. On the public static site the real form is not shown (requirements FR-105).
- Vitest: Zod schema tests (phone, PIB, required fields).

### R8: Info pages, about 0.5 day

- `/kontakt` (map, click-to-call, working hours, address), `/o-nama`, `/dostava` (delivery and pickup), `/reklamacije`, `/privatnost`.
- Content comes from `data/site.ts` and short markdown-like text, **clearly marked as placeholder** ("[PLACEHOLDER — klijent dostavlja tekst]"). Don't invent legal text.
- `not-found.tsx` in Serbian, with search and category links.

### R9: SEO, accessibility, cleanup and e2e, about 1 day

- `generateMetadata` on every page, canonical URLs, `sitemap.ts` and `robots.ts` (check they work with `output: "export"`), Open Graph basics.
- Accessibility pass: keyboard through the header, filters, drawer and form; visible focus; labels; `alt` text; `prefers-reduced-motion`.
- Remove unused shadcn components, Lovable animations, TanStack Query (if still unused) and the old `SITE_DESCRIPTION.md` content that no longer applies (mark it as historical). Each removal is listed in the PR or merge notes.
- **Playwright** e2e: home → category → filter → add to cart (from the list) → product page → add → `/zahtev` → submit → confirmation. Plus a flagged product showing "Pozovite za dostupnost" and search with no results.
- A Lighthouse run on mobile for home, category and product pages. Targets: Accessibility ≥ 95, SEO ≥ 95, Performance ≥ 85.
- Update `CLAUDE.md` (architecture and routing sections) to match the new structure.

---

## 5. Order relative to the Payload migration (recommendation)

1. **Payload Phase 0 spike first** (a few hours, throwaway branch). It shows whether the upgrade to React 19 and the Payload-supported Next.js version works. Upgrading **before** the redesign means the new UI is built and tested once, on the final versions.
2. **Redesign R0–R9** on static data. Every phase can deploy to GitHub Pages for the client to see.
3. **Payload Phases 1–8.** Collections follow the section 3 data model, the seed script imports the placeholder data (and later, once, the client's Excel template; there is no admin CSV import), the services swap their bodies, the static export and basePath are removed, and the order Server Action replaces the mock.

If time runs out, the cuts in section 8 apply. Payload Phases 1–5 (data, admin, orders) matter more for launch than polish.

## 6. Files

- **New:**
  - App: `app/(site)/…` (pages above), `app/not-found.tsx`, `app/sitemap.ts`, `app/robots.ts`
  - Components: `components/providers.tsx`, `components/layout/{Header,TrustBar,Footer,MobileMenu}.tsx`, `components/shop/{ProductCard,ProductRow,ProductList,Filters,Price,AvailabilityBadge,QuantityStepper,ProductImage,Breadcrumbs,PromoBanner,CartDrawer,OrderForm}.tsx`
  - Code and data: `types/catalog.ts`, `lib/{format,availability,assetPath}.ts`, `data/site.ts`, `vitest.config.ts`, `playwright.config.ts`, `tests/`
- **Rewritten:** `app/layout.tsx`, `data/products.ts`, `services/productService.ts`, `services/orderService.ts`, `context/CartContext.tsx`, `types/index.ts` (`OrderData`), `styles/globals.css`, `tailwind.config.ts`
- **Removed (by the end):** `components/{AdBanner,HeroSection,SpecialOffersSection,CategoriesSection,ProductsSection,Navbar}.tsx` (their replacements live in `layout/` and `shop/`), unused `components/ui/*`, the Supabase comments

## 7. Risks

| Risk | Mitigation |
|---|---|
| No fixed launch date, but a large scope for one developer: the redesign and Payload together | The section 8 deferral list; Payload Phases 1–5 take priority over polish |
| Static export limits (no server search or filters, `useSearchParams` needs Suspense) | Client-side filtering over about 130 products is fast. It moves to the server with Payload. |
| The React 19 / Next upgrade breaks shadcn or Radix components | Do the Payload Phase 0 spike before R0 |
| Placeholder content mistaken for real data | Clearly fake SKUs and texts; placeholder markers on legal and info pages |
| Design taste disagreements late in the work | Show screenshots after R1 (tokens and components) and R3 (listing) before building more pages on top |

## 8. Cut list if the scope must shrink (in this order)

1. The grid/list toggle (ship the list view on mobile and the grid on desktop only)
2. The product gallery thumbnails (main image only)
3. Related products
4. The "Zašto PREGMAT" section
5. The Playwright e2e suite (keep the Vitest unit tests)

**Never cut:** the "Nema na stanju" badge with its disabled add state, šifra/unit/packaging, quick add from the list, readable contrast, mobile header with search, call and cart, and order form validation.

## 9. Decisions needed before starting

1. **Order of work:** do the Payload Phase 0 spike before R0 (recommended), or start the redesign right away?
2. **Remove TanStack Query?** It's unused. With Payload, data is fetched in Server Components, so it isn't needed. *Recommended: yes, in R9.*
3. **Cart persistence in `localStorage`:** *recommended: yes* (contractors on phones reload pages and lose the cart).
4. **Add-to-cart behaviour:** a toast and badge update only, without opening the drawer. *Recommended*, so several products can be added quickly.
5. **Hero:** compact, with search and phone, instead of the large photo. *Recommended*; the existing hero image can stay as a small background.
