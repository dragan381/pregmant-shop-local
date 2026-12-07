<!-- Raw findings from subagent rpi:codebase-analyst. Date: 2026-12-05. Branch: claude-ai-first-rewrite. Saved by the main session. -->

# Codebase analysis: PREGMAT shop (as-is)

All `path:line` references are relative to the repo root. `wordpress-migration/`, `node_modules/` (except for checking installed versions) and `out/` were not examined.

## Overview
- **Stack (installed versions from `node_modules`):** next 15.5.9, react / react-dom 18.3.1, typescript 5.8.3, tailwindcss 3.4.17, @tanstack/react-query 5.83.0, eslint 9.32.0, eslint-config-next 15.5.9. Declared ranges are in `package.json:12-75`, and `next` is declared as `^15.0.0` at `package.json:13`.
- **Layout:** one Next.js App Router app with a single route. Files: `app/layout.tsx` and `app/page.tsx`. There is no `pages/`, `src/`, `not-found`, `loading`, `error` or route handler.
- **README.md** is still the Lovable boilerplate. It says the stack is "Vite" and tells you to deploy through Lovable.
- Git branches: `main`, `claude-ai-first-rewrite` (current), `migration-to-wordpress`, plus a remote-only `origin/release`.

## 1. Structure

| Folder | Contents | Notes |
|---|---|---|
| `app/` | `layout.tsx` (29 lines), `page.tsx` (52) | Both are `"use client"` (`app/layout.tsx:1`, `app/page.tsx:1`) |
| `components/` (non-ui) | `AdBanner` 33, `CartDrawer` 233, `CategoriesSection` 62, `Footer` 140, `HeroSection` 41, `Navbar` 109, `ProductCard` 101, `ProductsSection` 291, `SpecialOffersSection` 46 | Each is an arrow-function component with a default export and a `XxxProps` interface |
| `components/ui/` | 48 shadcn files | None of them has a `"use client"` directive |
| `context/` | `CartContext.tsx` | See section 3 |
| `data/` | `products.ts` | Static data and the `Category`/`Product` interfaces (`data/products.ts:3-18`) |
| `hooks/` | `use-toast.ts` (190), `use-mobile.ts` (19) | `use-mobile` is imported only by `components/ui/sidebar.tsx:6`, which is itself unused |
| `lib/` | `utils.ts`, which has only `cn()` (`lib/utils.ts:4-6`) | |
| `services/` | `productService.ts`, `orderService.ts` | Neither is used (see section 2) |
| `types/` | `index.ts`, which has only `OrderData` (`types/index.ts:1-7`) | |
| `styles/` | `globals.css` | Tokens and component classes |
| `public/` | `favicon.ico`, `placeholder.svg`, `robots.txt`, `images/` (5 jpgs) | No app code references `placeholder.svg` or `favicon.ico`. `robots.txt` allows all bots. There is no `CNAME` file |

### shadcn/ui primitives: used vs unused

**Used (8 of 48):**

| Primitive | How it's used | Where |
|---|---|---|
| `tooltip` | `TooltipProvider` only | `app/layout.tsx:5,18` |
| `toaster` | Mounted | `app/layout.tsx:6,20` |
| `toast` | Transitively, through `toaster` and `hooks/use-toast.ts:5` | |
| `sonner` | Mounted | `app/layout.tsx:7,21` |
| `carousel` | In the categories and special offers sections | `CategoriesSection.tsx:4-10`, `SpecialOffersSection.tsx:5-11` |
| `select` | Product filters | `ProductsSection.tsx:7-13` |
| `input` | Product filters | `ProductsSection.tsx:6` |
| `button` | Product filters, and transitively through `carousel.tsx:8` | `ProductsSection.tsx:21` |

**Unused (40):** accordion, alert, alert-dialog, aspect-ratio, avatar, badge, breadcrumb, calendar, card, chart, checkbox, collapsible, command, context-menu, dialog, drawer, dropdown-menu, form, hover-card, input-otp, label, menubar, navigation-menu, pagination, popover, progress, radio-group, resizable, scroll-area, separator, sheet, sidebar, skeleton, slider, switch, table, tabs, textarea, toggle, toggle-group.

- The Sonner `<Toaster>` is mounted, but app code never calls `toast` from `sonner`. All toasts go through `@/hooks/use-toast` (`ProductCard.tsx:7`, `CartDrawer.tsx:6`).
- `sonner.tsx:1,7` calls `useTheme()` from `next-themes`, but there is no `ThemeProvider` in the tree (`app/layout.tsx:17-25`).
- `hooks/use-toast.ts:7-8` sets `TOAST_LIMIT = 1` and `TOAST_REMOVE_DELAY = 1000000`.

## 2. Data flow

| Consumer | Data source | Evidence |
|---|---|---|
| `ProductsSection` | Imports `products` and `categories` directly | `components/ProductsSection.tsx:4` |
| `CategoriesSection` | Imports `categories` directly | `components/CategoriesSection.tsx:3` |
| `SpecialOffersSection` | Imports `products` directly and filters `isSpecial` | `components/SpecialOffersSection.tsx:3,14` |
| `ProductCard` | Imports only the `Product` type | `components/ProductCard.tsx:5` |
| `services/productService.ts` | Imports `data/products` | `services/productService.ts:1` |

- **`productService.ts` is unused.** Nothing imports `fetchCategories`, `fetchProducts`, `fetchSpecialProducts` or `fetchProductById` (`services/productService.ts:77-105`). Each one simulates a 100 ms delay.
- **`orderService.ts` is unused.** Nothing calls `submitOrder` (`services/orderService.ts:3-23`). It waits 1 s, logs the order with `console.log`, and returns `{success, message}` with Serbian messages.
- `OrderData` (`types/index.ts:1-7`) has only `name/phone/email/address/note`. It has **no cart line items** and no total.
- **TanStack Query is mounted but unused.** `QueryClient` is created at module scope (`app/layout.tsx:11`) and the provider is mounted (`app/layout.tsx:17`). There are no `useQuery` or `useMutation` calls anywhere.
- **Dead Supabase code:**
  - A commented-out Supabase client and fetchers at `services/productService.ts:3-71`. They import `@/integrations/supabase/client`, which doesn't exist (`:7`).
  - A commented SQL schema with RLS policies at `services/productService.ts:107-143`. In that schema, `price` is `NUMERIC(10,2)` (`:126`).

## 3. Cart

### Context (`context/CartContext.tsx`)
- **Item shape:** `{ id: number; name: string; price: number; quantity: number; image: string }` (`:5-11`). There is no SKU, unit or stock field.
- **API:** `addToCart(item, quantity)`, `removeFromCart`, `updateQuantity`, `clearCart` and `getTotalPrice()` (`:13-20`).
- **Behaviour:**
  - `addToCart` merges by `id` and adds the quantities together (`:27-37`).
  - `updateQuantity` with a value <= 0 removes the item (`:43-47`). There is no upper limit or stock check.
  - The total is `Σ price × quantity` (`:57-59`).
- **Persistence:** none. The cart is plain `useState([])` (`:25`), and the codebase never uses `localStorage`.
- The context value is a new object on every render, with no memoisation (`:62-71`). `useCart` throws if it is used outside the provider (`:77-83`).

### Where the cart is consumed
| Component | What it uses | Where |
|---|---|---|
| `Navbar` | Item count badge | `components/Navbar.tsx:13,15` |
| `ProductCard` | `addToCart` | `components/ProductCard.tsx:16-27`. The price is copied from static data at `:23` |
| `CartDrawer` | Everything | `components/CartDrawer.tsx:14-20` |

### CartDrawer (`components/CartDrawer.tsx`)
- **Drawer itself:** a custom `fixed` div, not shadcn `Sheet` (`:45-50`).
  - It returns `null` when closed (`:42`).
  - Clicking the overlay closes it (`:47`).
  - There is no Escape key handling and no focus trap.
  - The close button has no `aria-label` (`:57-62`).
  - It uses `animate-slide-in`, which animates from `translateX(-100%)` (`tailwind.config.ts:94-97`), even though the drawer is anchored on the right.
- **Form fields:** plain `useState` (`:22-28`) and raw `<input>`/`<textarea>` elements, not shadcn `Input`.

  | Field | Label | Type | `required` | Line |
  |---|---|---|---|---|
  | name | "Ime i prezime *" | text | yes | `:78-86` |
  | phone | "Telefon *" | tel | yes | `:92-100` |
  | email | "Email" | email | no | `:104-111` |
  | address | "Adresa dostave *" | text | yes | `:117-125` |
  | note | "Napomena" | textarea | no | `:131-138` |

  The `<label>` elements have no `htmlFor`/`id` link to their inputs.
- **Submit handling:** `handleSubmitOrder` (`:30-40`) shows the toast "Porudžbina poslata!", clears the cart, resets the form and closes the drawer. It makes no service call and discards the form data. There is no Zod validation.
- **The `required` checks never run.** The `<form>` element covers lines `:73-140` and contains no submit button. The "Pošalji" button is outside the form, in the footer (`:211-216`), and calls `handleSubmitOrder` through `onClick`. Because a button outside a form doesn't submit it, browser validation of the `required` fields never runs.
- **Prices and total:** both use `toLocaleString("sr-RS") + " RSD"` (`:158`, `:200`).

## 4. Layout and routing

- **`app/layout.tsx`:**
  - `"use client"` (`:1`) and `<html lang="en">` (`:15`).
  - `<body suppressHydrationWarning>` (`:16`).
  - No `metadata` export, `<title>`, `<head>` content or `next/font`.
  - Provider stack: `QueryClientProvider → TooltipProvider → CartProvider → {Toaster, Sonner, children}` (`:17-25`).
  - The global CSS is imported at `:9`.
- **`app/page.tsx`:**
  - Holds `isCartOpen` and `selectedCategory` state (`:14-15`).
  - Render order (`:40-50`): Navbar, Hero, AdBanner, SpecialOffers, Categories, Products, AdBanner, Footer, CartDrawer.
- **Scroll navigation:**
  - `handleNavigate(section)` opens the cart for `"cart"`, otherwise calls `getElementById(section).scrollIntoView({behavior:"smooth"})` (`app/page.tsx:17-27`).
  - `handleSelectCategory` sets the category and scrolls to `#products` after a 100 ms timeout (`:29-37`).
  - Section IDs:

    | ID | Location |
    |---|---|
    | `hero` | `HeroSection.tsx:8` |
    | `categories` | `CategoriesSection.tsx:18` |
    | `products` | `ProductsSection.tsx:112` |
    | `about` | The footer (`Footer.tsx:12`). There is no separate "O nama" section |

  - Navbar items are `<button>` elements that call `onNavigate` (`Navbar.tsx:17-21,39-47`). The logo is a clickable `<div>` (`:28-31`).
  - Footer quick links are plain `<a href="#…">` elements (`Footer.tsx:62-83`).
  - CSS sets `html { scroll-behavior: smooth }` (`styles/globals.css:100-102`).
  - The sticky navbar (`Navbar.tsx:24`, `h-16`) has no matching `scroll-margin` in the codebase.
- **Other routes:** none. The app doesn't use `next/link` or `next/image` anywhere.

## 5. Config

### `next.config.ts`
- `output: "export"` (`:7`) and `reactStrictMode: true` (`:8`).
- `basePath: "/pregmant-shop-local"` in production, otherwise `""` (`:3-4,9`).
- `assetPrefix: "/pregmant-shop-local/"` in production (`:10`).
- `eslint.ignoreDuringBuilds: true` (`:11-13`) and `images.unoptimized: true` (`:14-16`).

### `tsconfig.json`
- `strict: true` (`:14`), but the file then overrides it with:
  - `noImplicitAny: false` (`:30`)
  - `noUnusedParameters: false` (`:31`)
  - `noUnusedLocals: false` (`:33`)
  - **`strictNullChecks: false` (`:34`)**. CLAUDE.md doesn't mention this override.
- `allowJs: true` (`:32`), `target ES2017` (`:3`), path alias `@/* → ./*` (`:25-29`), and `"src"` excluded (`:45`).

### `package.json`
- `name: "pregnant-shop-next"` (`:2`) and `"type": "module"` (`:4`).
- Scripts (`:6-11`): `dev` (`next dev`), `build` (`next build`), `start` (`next start`), `lint` (`next lint`). There is no test script.
- `@tailwindcss/typography` is a devDependency (`:67`) but isn't in the Tailwind `plugins` list.

### ESLint
- There is **no ESLint config file** in the repo root: no `eslint.config.*` and no `.eslintrc*`.
- In the installed Next 15.5.9, `next lint`:
  - prints a deprecation notice ("`next lint` is deprecated and will be removed in Next.js 16"), from `node_modules/next/dist/cli/next-lint.js`;
  - when no config exists, asks the interactive question "How would you like to configure ESLint?" (`node_modules/next/dist/lib/eslint/runLintCheck.js:96`).
- So `npm run lint` needs an ESLint config before it can run without interaction.

### Tailwind and CSS
- **Dark mode** is class-based (`tailwind.config.ts:4`).
- **Content globs** include `./pages` and `./src`, which don't exist (`:5`).
- **Font:** `Roboto, sans-serif` (`:16-18`). It loads from a Google Fonts `@import` at `styles/globals.css:5`, which comes after the `@tailwind` directives (`:1-3`).
- **Colours:**
  - All colours map to `hsl(var(--…))` (`tailwind.config.ts:19-75`).
  - The concrete 50–900 scale is at `:53-64`, with CSS variables at `globals.css:39-48`.
  - Sidebar tokens are at `globals.css:50-57`.
- **Animations:** `accordion-down/up`, `fade-in` (fade plus a 10 px translateY) and `slide-in` (`tailwind.config.ts:81-104`). The `tailwindcss-animate` plugin is loaded (`:107`).
- **Key tokens:**

  | Token | Value | Where |
  |---|---|---|
  | `--accent` | `35 90% 50%` | `globals.css:27` |
  | `--accent-foreground` | `0 0% 100%` (white) | `globals.css:28` |
  | `--primary` | `0 0% 25%` | `globals.css:18` |
  | `--background` | `0 0% 96%` | `globals.css:9` |
  | `--card` | `0 0% 100%` | `globals.css:12` |
  | `--ring` | orange | `globals.css:35` |
  | `.dark` block | | `globals.css:60-88` |

  There is no `--accent-text` token.
- **Component classes** (`globals.css:105-125`):
  - `.container-boxed`: `max-w-7xl`
  - `.section-title`
  - `.product-card`: includes `hover:-translate-y-1` (`:115`)
  - `.category-card`
  - `.btn-accent`

### `components.json`
- `rsc: false` (`:4`).
- Its CSS path is `src/index.css` (`:8`), which doesn't exist; the real file is `styles/globals.css`.
- `baseColor: "slate"` (`:9`).

### `.github/workflows/nextjs.yml`
Trigger: push to `main` (`:9-10`) or `workflow_dispatch` (`:13`). The `build` job:
1. checkout;
2. detects npm (`:34-50`);
3. Node 20 (`:54`);
4. `configure-pages@v5` with no `static_site_generator` input (`:57`);
5. caches `.next/cache` (`:58-67`);
6. `npm ci` (`:69`);
7. `npx --no-install next build` (`:71`);
8. uploads `./out` (`:72-75`).

The `deploy` job then runs `deploy-pages@v5` (`:78-87`). The workflow has no lint or test step.

## 6. Image paths and basePath

| Location | How the path is referenced | Value |
|---|---|---|
| `ProductCard.tsx:38-42` | `<img src={product.image}>` | `/images/category-*.jpg` (`data/products.ts:35`, …) |
| `CartDrawer.tsx:148-152` | `<img src={item.image}>` | Same string, copied at `ProductCard.tsx:24` |
| `CategoriesSection.tsx:39-43` | `<img src={category.image}>` | `/images/category-*.jpg` (`data/products.ts:21-24`) |
| `HeroSection.tsx:12-15` | Inline `style={{ backgroundImage: "url(/images/hero-construction.jpg)" }}` | Absolute, hard-coded |

- None of these use `next/image`, a basePath constant or an env variable. No `NEXT_PUBLIC_*` variable or `basePath` reference exists outside `next.config.ts`.
- **Expected result in production:** Next.js `basePath` doesn't rewrite raw `<img src>` strings or inline CSS `url()`, and `assetPrefix` applies only to `/_next/` assets. In a production build (`basePath=/pregmant-shop-local`), the browser would request `/images/...` at the domain root instead of `/pregmant-shop-local/images/...`. With no `CNAME`, that means **all 5 image references would 404 on GitHub Pages.** This conclusion comes from reading the code; the agent didn't build or load the site to confirm it.
- The same applies to `public/favicon.ico`: nothing links it, and browsers request `/favicon.ico` at the domain root by default.

## 7. Data (`data/products.ts`)

- **4 categories** (`:20-25`) with fields `{id, name, image, slug}`. Slugs: `cement`, `boje`, `izolacija`, `alat`. No UI code uses the slug.
- **16 products**, 4 per category (`:27-168`). Fields: `{id, name, description, price, image, categoryId, isSpecial?}` (`:10-18`).
  - There is no SKU, unit, packaging, stock, old price, product slug or gallery field.
  - Prices are integers from 350 (`:104`) to 4500 (`:69`).
  - Units appear only inside names, e.g. "Portland cement 25kg" and "Stiropor 5cm 1m²".
- **`isSpecial: true`** on 4 products: ids 2, 5, 10 and 14 (`:45`, `:72`, `:115`, `:150`).
- **Images:** every product reuses its category image. Products have no missing images.
- **`public/images/`:** `category-cement.jpg`, `category-insulation.jpg`, `category-paint.jpg`, `category-tools.jpg`, `hero-construction.jpg`.

## 8. Verification of claims

| Claim | Verdict | Evidence |
|---|---|---|
| (a) Root layout is `'use client'` with `html lang="en"` | **TRUE** | `app/layout.tsx:1`, `:15` |
| (b) Order form uses plain `useState` and HTML `required`, with no Zod and no service call | **TRUE**, with a caveat | `CartDrawer.tsx:22-28`, `:80/94/119`, `:30-40`. The `required` checks are never enforced, because "Pošalji" sits outside the `<form>` and calls the handler through `onClick` (`:73-140` vs `:211-216`) |
| (c) Filter reset doesn't reset category or sort | **TRUE** | `ProductsSection.tsx:275-279` resets only `searchQuery`, `minPrice` and `maxPrice`. The button only appears in the empty-results state (`:269-284`) |
| (d) Prices and links use orange text on white | **TRUE** (mostly white, some light gray) | On `bg-card` (white): `ProductCard.tsx:54` (price), `:66` ("Pogledaj više"), `CartDrawer.tsx:199` (total). On light gray: `CartDrawer.tsx:157` (`bg-muted` row) and `ProductsSection.tsx:280` (`bg-muted` section). Separately, white text on orange appears wherever `bg-accent text-accent-foreground` is used: `globals.css:123`, `ProductCard.tsx:44`, `Navbar.tsx:54,69`, `CartDrawer.tsx:213,221`. `--accent-foreground` is white (`globals.css:28`) |
| (e) Every interactive component uses `'use client'` | **PARTLY** | It's present in the layout, page, Navbar, ProductCard, ProductsSection, CartDrawer, CategoriesSection, SpecialOffersSection, CartContext and both hooks. It's **missing** from `HeroSection.tsx` (`onClick` at `:30`), which works only because a client page imports it, and from **all 48** `components/ui/*` files, including the interactive select, carousel and button |
| (f) ProductsSection ~291, CartDrawer ~233, Footer ~140 lines | **TRUE** | `wc -l` gives 291, 233 and 140 |

Two more facts related to these claims:
- CLAUDE.md lists only `noImplicitAny` and `noUnusedLocals` as disabled. `strictNullChecks: false` (`tsconfig.json:34`) is also disabled.
- CLAUDE.md mentions "sonner and shadcn toasts". Sonner is mounted, but nothing calls it.

## 9. Tests
- There is no test framework: no vitest, jest, playwright or cypress in `package.json:12-75`.
- There is no test script (`package.json:6-11`).
- No `*.test.*`, `*.spec.*`, `__tests__` or `e2e` files are tracked.
- CI runs no tests (`nextjs.yml:68-71`).

## Conventions: CLAUDE.md vs current code

| CLAUDE.md convention | Followed? | Evidence |
|---|---|---|
| Serbian Latin UI text with diacritics | Yes | `CartDrawer.tsx:33-34`, `ProductsSection.tsx:190-193` |
| English identifiers and comments | Yes | Throughout |
| Prices formatted `sr-RS` + "RSD" | Yes | `ProductCard.tsx:55`, `CartDrawer.tsx:158,200` |
| Use theme tokens, no hard-coded colours | Yes in app components | No hex/hsl/rgb in `components/*.tsx`. The only arbitrary value is `h-[500px]` at `HeroSection.tsx:9` |
| Components must not import `data/*` | No | `ProductsSection.tsx:4`, `CategoriesSection.tsx:3`, `SpecialOffersSection.tsx:3` |
| No hover lift or zoom | No | `globals.css:115` (`hover:-translate-y-1`), `CategoriesSection.tsx:42` (`group-hover:scale-110`) |
| No gradients over content | No | `HeroSection.tsx:16`, `CategoriesSection.tsx:44` |
| Grids over carousels, at most one carousel | No | Two carousels: `CategoriesSection.tsx:22-56` and `SpecialOffersSection.tsx:21-40` (loop on, no autoplay) |
| No empty ad placeholders | No | `AdBanner.tsx:5-31`, rendered twice at `page.tsx:43,47` |
| Unique title and meta description | No | No metadata anywhere (`app/layout.tsx`) |
| Accessibility basics | No | No `aria-label` on any icon-only button in `components/*.tsx`. Category cards are clickable `<div>` elements (`CategoriesSection.tsx:35-37`). The logo is a clickable `<div>` (`Navbar.tsx:28-31`) |
| No header click-to-call or search | Not present | Header has no `tel:` link or search. `tel:` exists only in the footer (`Footer.tsx:39`). Search exists only inside `ProductsSection` and is limited to the active category (`ProductsSection.tsx:53-60`) |
| Placeholder content clearly marked | No | Footer placeholders (address `:34`, phone `:39-42`, email `:48-51`), social links `href="#"` (`:93,99,105`), copyright year "2024" (`:132`), and a generic Belgrade map iframe (`:116-125`) are not marked as placeholders |

**Other behaviour in the current code:**
- There is no "all categories" view. The listing always filters by one category, which defaults to `categories[0]` (`ProductsSection.tsx:32-34,53`).
- `selectedCategory` from the page syncs only when its value changes (`ProductsSection.tsx:41-45`).
- Pagination is 8 per page, held in state only (`:29,39`), and is not reflected in the URL.
- The add-to-cart toast hard-codes the unit "kom" (`ProductCard.tsx:30`).

## Reusable patterns in the current code
- Cart context pattern: `context/CartContext.tsx:22-83`
- Filter, sort and pagination using `useMemo`: `components/ProductsSection.tsx:52-97`
- shadcn `Select` with Serbian options: `components/ProductsSection.tsx:182-195`
- Toast call pattern: `components/ProductCard.tsx:28-31`

## Unknowns
- Whether the live GitHub Pages site actually shows broken images. This wasn't checked; the conclusion in section 6 comes from the code only.
- Whether `npm run lint` currently passes. No config file exists and the command wasn't run.
- The intended use of the remote branch `origin/release`.
