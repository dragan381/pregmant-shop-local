# PREGMAT — Next.js → WordPress + WooCommerce Migration Guide

This is a beginner-friendly, top-to-bottom guide for rebuilding the existing Next.js shop ([`app/page.tsx`](../app/page.tsx)) as a WordPress site that looks and behaves the same. It assumes **zero** prior WordPress experience.

**Total time:** ~3–4 hours for the first run-through.

**Stack you will end up with:**
- WordPress (latest) on Local by Flywheel
- Astra theme + Starter Templates (free)
- Spectra blocks (bundled with the Starter Template) for layout
- WooCommerce for catalog & checkout
- RankMath for SEO

---

## Table of Contents

- [Part 1 — Foundations](#part-1--foundations)
- [Part 2 — Theme & Design System](#part-2--theme--design-system)
- [Part 3 — WooCommerce Setup](#part-3--woocommerce-setup)
- [Part 4 — Import the Catalog](#part-4--import-the-catalog)
- [Part 5 — Recreate the Homepage](#part-5--recreate-the-homepage)
- [Part 6 — Cart Drawer & Checkout](#part-6--cart-drawer--checkout)
- [Part 7 — SEO with RankMath](#part-7--seo-with-rankmath)
- [Part 8 — Going Live](#part-8--going-live)
- [Appendix](#appendix)

---

## Part 1 — Foundations

### 1.1 What we're building

The Next.js homepage renders these sections in order (see [`app/page.tsx`](../app/page.tsx)):

| Section | React component | WordPress equivalent |
|---|---|---|
| Sticky nav with logo + cart icon | [`Navbar.tsx`](../components/Navbar.tsx) | Astra Header Builder + WooCommerce mini-cart |
| Hero with background image + CTA | [`HeroSection.tsx`](../components/HeroSection.tsx) | Spectra Container block on Home page |
| Ad banner placeholder | [`AdBanner.tsx`](../components/AdBanner.tsx) | Spectra Container with placeholder text |
| "Posebne ponude" carousel | [`SpecialOffersSection.tsx`](../components/SpecialOffersSection.tsx) | `[products visibility="featured"]` shortcode |
| "Kategorije" carousel | [`CategoriesSection.tsx`](../components/CategoriesSection.tsx) | `[product_categories]` shortcode |
| Products grid with filters/search/sort | [`ProductsSection.tsx`](../components/ProductsSection.tsx) | The WooCommerce **Shop** page (built-in) |
| Footer with contact, links, map | [`Footer.tsx`](../components/Footer.tsx) | Astra Footer Builder |
| Slide-in cart | [`CartDrawer.tsx`](../components/CartDrawer.tsx) | XOO Cart plugin (free) |

### 1.2 Install Local by Flywheel

1. Download from <https://localwp.com/> → run installer → accept defaults.
2. Open Local → **+ Create a new site**.
3. **Site name:** `pregmat` → Continue.
4. **Environment:** choose **Preferred** (PHP 8.2, nginx, MySQL 8). Continue.
5. **WordPress username:** `admin` · **Password:** something memorable · **Email:** any. Click **Add Site**.
6. When it boots, click **WP Admin** in the top-right of the Local window. The site opens at `http://pregmat.local/wp-admin`.

> **Tip:** Local also gives you one-click access to the database (Adminer), site folder, and SSH terminal in case you ever need them.

### 1.3 WordPress 101 — 5-minute orientation

Inside `wp-admin`, the left sidebar is your control panel. Things you'll touch in this guide:

- **Posts** — blog articles (we won't use these much).
- **Pages** — static pages like Home and About.
- **Media** — image library.
- **Products** *(appears after WooCommerce is installed)* — your catalog.
- **Appearance → Themes / Customize** — visual design.
- **Plugins** — add-on functionality.
- **Settings** — site title, permalinks, etc.

The page editor (called **Gutenberg**) works in **blocks** — every paragraph, heading, image, button is a block you can drag around. Spectra (which we install later) adds *more* blocks like Container, Slider, Icon List.

> **Checkpoint:** You can log into `http://pregmat.local/wp-admin` and see the dashboard.

---

## Part 2 — Theme & Design System

### 2.1 Install the Astra theme

1. **Appearance → Themes → Add New Theme**.
2. Search box: `Astra`. Click **Install** → **Activate**.

### 2.2 Install Starter Templates

1. **Plugins → Add New** → search `Starter Templates`. Install + Activate the one by Brainstorm Force.
2. **Appearance → Starter Templates → Build with Spectra** (the block-editor option, **not** Elementor — keeps things native).
3. Browse templates filtered by **eCommerce**. Recommended choices that are visually close to PREGMAT's clean, single-column-friendly aesthetic:
   - **"Brandstore"** — closest match: minimal hero, product grid, simple footer.
   - **"Outdoor Adventure"** — alternative if you want a stronger hero image vibe.
4. Click your pick → **Continue** → on the next screen, leave the suggested logo/colors (we'll override them) → **Submit & Build My Website**.
5. The importer takes 2–5 minutes. It will install **WooCommerce**, **Spectra**, and **Astra Pro Sites** automatically. Wait for the green "Done" screen.

> **If the import hangs at "importing media":** Local → site → click the wrench icon → set PHP `max_execution_time` to `300` and restart the site, then try again.

### 2.3 Apply the PREGMAT brand colors

**Appearance → Customize → Global → Colors → Color palette**, set the 5 swatches:

| Slot | Value | Source in [`styles/globals.css`](../styles/globals.css) |
|---|---|---|
| **Color 1 (Theme/Accent)** | `#FFC047` | `--accent: 35 90% 50%` |
| **Color 2 (Theme hover)** | `#E5A82E` | accent shifted 10% darker |
| **Color 3 (Heading)** | `#262626` | `--foreground: 0 0% 15%` |
| **Color 4 (Body text)** | `#404040` | `--primary: 0 0% 25%` |
| **Color 5 (Background)** | `#F5F5F5` | `--background: 0 0% 96%` |

Then under **Global → Colors → Site Background** set the body to `#F5F5F5` and the content background to `#FFFFFF` (matches `--card: 0 0% 100%`).

### 2.4 Typography

**Customize → Global → Typography**

- **Body Font Family:** Roboto · Weight 400 · Size 16 px · Line height 1.6
- **Headings Font Family:** Roboto · Weight 700
- **Buttons Font Family:** Roboto · Weight 700

> **Why Roboto:** matches [`app/layout.tsx`](../app/layout.tsx)'s Google Font import. Astra loads fonts from Google Fonts automatically — no extra CSS needed.

### 2.5 Layout

**Customize → Global → Container**
- Container Width: `1280` (matches Tailwind's `max-w-7xl`)
- Container Layout: **Boxed**
- Default Container: **Content Boxed**

**Customize → Sidebars**
- Default Sidebar: **No Sidebar**
- WooCommerce Shop Sidebar: **No Sidebar** (or Right Sidebar if you want filter widgets there — see Part 5.5)

**Customize → Header → Primary Header**
- Header Layout: **Header Builder**
- Sticky Header: **Enabled** for desktop and mobile.

### 2.6 Logo & site identity

**Customize → Header → Site Identity**
- **Logo:** skip the image upload — leave it as text.
- **Site Title:** `PREGMAT`
- **Display Site Title:** ON
- Then **Customize → Header → Site Title & Tagline → Typography:** Roboto, weight 700, **italic**, size 24 px (matches `Navbar.tsx`).
- **Site Icon (favicon):** any 512×512 PNG; use `category-tools.jpg` cropped if you don't have a real icon yet.

> **Checkpoint:** Your homepage now has the PREGMAT name in italic top-left, an orange accent on links/buttons, Roboto everywhere, and a light grey body background.

---

## Part 3 — WooCommerce Setup

### 3.1 Run the WooCommerce wizard

WooCommerce was installed in 2.2. Open **WooCommerce → Home** and run the **Setup Wizard**:

| Step | Setting |
|---|---|
| Country | **Serbia** |
| Currency | **Serbian Dinar (RSD)** — *important* |
| Currency position | Right with space |
| Thousand separator | `.` |
| Decimal separator | `,` |
| Number of decimals | `0` (RSD is whole-dinar in this catalog) |
| Industry | Other → "Building materials" |
| Product types | Physical |
| Business details | skip / leave default |

### 3.2 Disable features we don't need

Goal: keep the WooCommerce experience as minimal as the original SPA.

**WooCommerce → Settings → Products → General**
- Uncheck **Enable reviews** and **Enable star ratings**.

**WooCommerce → Settings → Advanced → Features**
- Disable the **Coupons** feature.

**Settings → Advanced → Page setup** (verify these exist; the wizard creates them):
- Cart page · Checkout page · My account page · Terms page (optional).

### 3.3 Payments

The original site has no real checkout — submitting the order form just shows a toast. To match that for now:

**WooCommerce → Settings → Payments**
- Enable only **Cash on delivery** ("Pouzeće").
- Disable Stripe / PayPal / Direct bank transfer.

You can swap in real gateways before going live (Part 8).

### 3.4 Shop page presentation

**Appearance → Customize → WooCommerce → Product Catalog**
- Shop page display: **Show products**
- Default product sorting: **Sort by name**
- Products per row: `4`
- Rows per page: `2` (= 8 products per page, matching the React `PAGE_SIZE = 8` in [`ProductsSection.tsx`](../components/ProductsSection.tsx))

**Customize → WooCommerce → Product Images**
- Main image width: `600`
- Thumbnail width: `300`
- Thumbnail cropping: **1:1 Square**

> **Checkpoint:** `pregmat.local/shop` loads (it's empty) — you've got a working WooCommerce skeleton.

---

## Part 4 — Import the Catalog

### 4.1 Upload images to the Media Library

Follow [`assets/README.md`](assets/README.md): drag the 5 `.jpg` files from [`public/images/`](../public/images/) into **Media → Add New**.

### 4.2 Create the 4 categories

Follow [`data/categories.md`](data/categories.md). Names and slugs must match exactly so the CSV import can attach products correctly.

### 4.3 Import the products

1. **Products → All Products → Import** (top of page).
2. Choose file: select [`data/products-import.csv`](data/products-import.csv) → **Continue**.
3. WooCommerce shows the column mapping screen. It should auto-match all 11 columns. If anything reads "Do not import," fix it from the dropdown:
   - `Type` → Type
   - `SKU` → SKU
   - `Name` → Name
   - `Published` → Published
   - `Featured` → Featured?
   - `Visibility in catalog` → Visibility in catalog
   - `Short description` → Short description
   - `Description` → Description
   - `Regular price` → Regular price
   - `Categories` → Categories
   - `Images` → Images
4. Click **Run the importer**. It takes ~10 seconds for 16 rows.
5. You should see **"16 products imported, 0 failed."**

### 4.4 Verify

- **Products → All Products** lists all 16 names in Serbian.
- The "Featured" star is filled for 5 of them: *Beli cement 25kg*, *Fasadna boja bela 15L*, *Kamena vuna 10cm*, *Set odvijača 8kom* — these are the items flagged `isSpecial: true` in [`data/products.ts`](../data/products.ts).
- Visit `pregmat.local/shop` — you see all 16 products in a 4-column grid, paginated to 8 per page.
- Visit `pregmat.local/product-category/cement/` — you see the 4 cement products.

> **Checkpoint:** You have a working catalog. The remaining work is purely visual — making the homepage look like the React app.

---

## Part 5 — Recreate the Homepage

This rebuilds [`app/page.tsx`](../app/page.tsx) section-by-section using the Block Editor.

### 5.1 Set a static front page

1. **Pages → Add New** → Title: `Home` → publish empty.
2. **Settings → Reading** → "Your homepage displays" = **A static page** → Homepage = `Home`. Save.

Now `pregmat.local/` shows the Home page (currently blank). Open it for editing: **Pages → Home → Edit**.

### 5.2 Hero section

Recreates [`HeroSection.tsx`](../components/HeroSection.tsx).

1. Add a Spectra **Container** block.
2. In the right sidebar:
   - Layout: **Full width** (stretch) · Inner width: 1280 px
   - Min height: `600` px
   - Background type: **Image** → choose `hero-construction.jpg`
   - Background overlay: **Gradient**, from `rgba(38,38,38,0.9)` (left) to `rgba(38,38,38,0)` (right), angle 90°
   - Padding: `96 px` top/bottom
3. Inside the container, add:
   - **Heading (H1):** `Sve za gradnju na jednom mestu` · color `#FFFFFF` · weight 700 · size 48 px (mobile 32 px)
   - **Paragraph:** `Kvalitetni građevinski materijali i alat za profesionalne izvođače i majstore.` · color `#F5F5F5` · size 18 px · max width 600 px
   - **Button:** label `Saznaj više` · background `#FFC047` · text `#262626` · padding 12/24 px · border-radius 8 px · link `#proizvodi`

### 5.3 Ad banner #1

Recreates [`AdBanner.tsx`](../components/AdBanner.tsx).

1. Add a Spectra **Container** below the hero.
2. Layout: full-width · inner width 970 px · min height 90 px · background `#E5E5E5` · centered text `Ad space 728×90 / 970×90` (color `#737373`, italic).

### 5.4 "Posebne ponude" carousel

Recreates [`SpecialOffersSection.tsx`](../components/SpecialOffersSection.tsx).

1. Add a Spectra **Container** · padding 64 px top/bottom · background `#FFFFFF`.
2. Inside add a **Heading (H2):** `Posebne ponude` · color `#262626` · weight 700 · 32 px · centered · margin-bottom 32 px.
3. Below it add a **Shortcode** block with:

   ```
   [products visibility="featured" limit="8" columns="4" orderby="date" order="DESC"]
   ```

This grabs every product whose **Featured** flag is on (the 5 special items) and displays them in a grid styled by Astra. WooCommerce automatically renders product cards with image, name, price, and an "Add to cart" button.

### 5.5 "Kategorije" section

Recreates [`CategoriesSection.tsx`](../components/CategoriesSection.tsx).

1. Add a Spectra **Container** · padding 64 px top/bottom · background `#F5F5F5`.
2. **Heading (H2):** `Kategorije` (centered).
3. **Shortcode** block:

   ```
   [product_categories number="4" columns="4" orderby="name" parent="0" hide_empty="0"]
   ```

This renders the 4 category tiles with their thumbnails, linked to their archive pages.

### 5.6 Products grid

The Next.js `ProductsSection` (with search/filter/sort/pagination) is replaced by the **Shop page** WooCommerce already built. We just need to link to it.

You have two options:
- **(A) Embed it on the home page:** add another Shortcode block: `[products limit="8" columns="4" paginate="true" orderby="title"]`
- **(B) Keep it on `/shop`:** simpler, and matches how most WooCommerce sites work. The "Proizvodi" menu item (Part 5.8) already links to `/shop`.

**Choose B** for first run-through — less to maintain.

If you want filters on the Shop page sidebar (matches the React version's category dropdown + price range):

**Appearance → Widgets → WooCommerce Sidebar** → add:
- *Filter Products by Price*
- *Filter Products by Active Filters*
- *Filter Products by Attribute* (only useful once you add product attributes)
- *Product Categories* (list)

Then in **Customize → WooCommerce → Sidebar** set the shop sidebar to **Right Sidebar**.

### 5.7 Ad banner #2

Duplicate the block from 5.3 (use Gutenberg's "Duplicate" option in the block toolbar), drag it below the categories section.

### 5.8 Footer

Recreates [`Footer.tsx`](../components/Footer.tsx).

1. **Customize → Footer → Footer Builder**.
2. Drag a **Footer Row 1** with **4 columns**.
3. Fill them:

| Column | Block(s) | Content |
|---|---|---|
| 1 | Heading + Paragraph | `PREGMAT` (italic 700, accent color) + `Vaš pouzdan partner za sve građevinske materijale i alate. Kvalitetni proizvodi po pristupačnim cenama za profesionalne izvođače i majstore.` |
| 2 | Heading + Icon List | Heading: `Kontakt`. Items: Address `Industrijska zona bb, 11000 Beograd, Srbija` · Phone `+381 11 123 4567` (link `tel:+381111234567`) · Email `info@pregmat.rs` (link `mailto:info@pregmat.rs`) |
| 3 | Heading + Menu | Heading: `Brzi linkovi`. Menu items: Kategorije (anchor `#kategorije`), Proizvodi (link to Shop), O nama (link to About) |
| 4 | Heading + Social Icons + HTML block | Heading: `Pratite nas`. Facebook, Instagram, LinkedIn icons. Then HTML block with the Google Maps iframe copied verbatim from [`Footer.tsx`](../components/Footer.tsx) lines that contain `<iframe src="https://www.google.com/maps/embed?...`. Cap height at 250 px. |

4. Add **Footer Row 2** (1 column, centered): copyright text `© 2024 PREGMAT. Sva prava zadržana.` · color `#A3A3A3` · size 14 px.
5. Background of footer rows: `#262626` · text color `#F5F5F5`.

### 5.9 Header / navigation

Recreates [`Navbar.tsx`](../components/Navbar.tsx).

1. **Appearance → Menus → Create a new menu** named `Primary` → check **Display location: Primary Menu** → Save.
2. Add menu items:
   - `Kategorije` → Custom link `/#kategorije`
   - `Proizvodi` → Pages → Shop
   - `O nama` → Pages → create a placeholder About page first, then link to it
3. **Customize → Header → Header Builder**:
   - Top row: empty.
   - Primary row: **Site Title** (left) · **Primary Menu** (center) · **Cart** WooCommerce element (right).
   - Bottom row: empty.
4. **Customize → Header → Cart Element**: Icon style `Cart`, show item count badge, badge color `#FFC047`, badge text `#262626`.

> **Checkpoint:** Reload `pregmat.local/` and the homepage should match the Next.js version section-for-section. Compare side-by-side against `npm run dev` (running on `localhost:3000`) and tweak colors/spacing in the Customizer until they line up.

---

## Part 6 — Cart Drawer & Checkout

### 6.1 Slide-in cart drawer

[`CartDrawer.tsx`](../components/CartDrawer.tsx) slides in from the right when you click the cart icon. WooCommerce's default behavior is to redirect to `/cart`. To get the drawer experience without paying for Astra Pro:

1. **Plugins → Add New** → search `XOO WooCommerce Cart Pop-Up` (also called "Side Cart WooCommerce" by XootiX). Install + Activate.
2. **WooCommerce → Side Cart** → enable, position **Right**, trigger **Cart icon click**.
3. Style tab: background `#FFFFFF`, accent `#FFC047`, button text `#262626`, drawer width `400 px`.
4. Behavior: Auto-open on add to cart = ON (matches React's toast + drawer feel — though here it actually opens the drawer).

### 6.2 Checkout form

[`OrderData`](../types/index.ts) has 5 fields: name, phone, email, address, note. WooCommerce's default checkout has many more (billing/shipping split, country, postcode, company, etc.) — that's overkill.

**Option A — quick (recommended for now):** leave WooCommerce defaults. Most fields auto-fill from the customer account, and Serbian buyers expect the standard form.

**Option B — strict match to current site:** install **Checkout Field Editor for WooCommerce** (Themehigh, free). Then **WooCommerce → Checkout Form**:
- Hide: company, country (set Serbia as fixed), postcode (or keep — postal codes are useful), state.
- Keep: First+Last name (or merge into single "Ime i prezime" field), phone (set required), email, address line 1.
- Order notes textarea is enabled by default — that's the `note` field.

Customize the labels in Serbian:
- First Name → `Ime`
- Last Name → `Prezime`
- Phone → `Telefon`
- Email Address → `Email`
- Street address → `Adresa dostave`
- Order notes → `Napomena`

> **Checkpoint:** Click a product's "Add to cart" → drawer slides in from right. Click "Proceed to checkout" → minimal form with the 5 fields appears.

---

## Part 7 — SEO with RankMath

### 7.1 Install & configure

1. **Plugins → Add New** → `Rank Math SEO` → Install + Activate.
2. Run the **Setup Wizard** that auto-launches:
   - Connect a free RankMath account (needed for the wizard, not for usage).
   - Site type: **Online Shop**.
   - Logo & social profiles: skip or fill in.
   - Search Console: **Skip** for local dev — we'll do this after going live.
   - Sitemap: **Enable** (default).
   - Optimization: enable **Strip Category Base** and **Redirect Attachment URLs**.
   - Ready: continue.

### 7.2 Enable WooCommerce module

**Rank Math → Dashboard → Modules** → enable:
- **WooCommerce** (adds product schema + better SEO fields on products)
- **Schema (Structured Data)** — already on
- **Sitemap** — already on
- **404 Monitor** (helps catch broken links)

### 7.3 Per-page SEO

Edit each of these and fill in the SEO meta box at the bottom of the editor:

| Page | Focus keyword (Serbian) | Title template | Notes |
|---|---|---|---|
| Home | `građevinski materijali` | `PREGMAT — Sve za gradnju na jednom mestu` | Description: 150 chars from the hero subhead. |
| Shop | `proizvodi za gradnju` | `Proizvodi — PREGMAT` | Use category list as keywords. |
| Each product | the product name | (auto from product) | Add a 1-line "Short description" — RankMath uses it for the meta description. |

For **product schema**, no work needed: with the WooCommerce module on, RankMath auto-injects JSON-LD `Product` + `Offer` blocks. Verify by visiting any product page and checking page source for `<script type="application/ld+json">`.

### 7.4 Sitemap

Visit `pregmat.local/sitemap_index.xml` — you should see entries for `pages-sitemap.xml`, `product-sitemap.xml`, `product_cat-sitemap.xml`. After going live, this URL is what you submit to Google Search Console.

> **Checkpoint:** RankMath shows a green "Good SEO" pill on at least the Home and Shop pages.

---

## Part 8 — Going Live

This part is intentionally brief — you can do all the design/catalog work locally first.

### 8.1 Pick a host

For Serbia/EU traffic and RSD-friendly billing:

| Host | Why pick it |
|---|---|
| **Hostinger** | Cheap, fast (LiteSpeed), 1-click WP installer, EU data centers. |
| **SiteGround** | More premium, excellent WP-tuned hosting, EU data centers. |
| **mainstream.rs / loopia.rs** | Local Serbian hosts — invoices in RSD, Serbian-language support. |

Buy hosting + register `pregmat.rs` (or your preferred domain).

### 8.2 Migrate from Local

**Easiest:** install **All-in-One WP Migration** plugin on the local site → **Export → File** → download the `.wpress` archive.

On the live site (do a fresh WP install via your host's installer first), install the same plugin → **Import → File** → upload the archive. Done.

**Local's built-in option:** Local → site → top-right **Connect to Host** → pick your provider → walks you through it.

### 8.3 Post-launch checklist

- ☐ HTTPS enabled (most hosts auto-issue Let's Encrypt).
- ☐ **Settings → Permalinks** → re-save (fixes any URL issues after migration).
- ☐ Replace Cash on Delivery with a real gateway: **WSPay**, **Stripe**, **PayPal**, or **Bank transfer**.
- ☐ Install a backup plugin (**UpdraftPlus** free is fine) → daily backups to Google Drive.
- ☐ Install a GDPR cookie banner (**Complianz** free).
- ☐ Submit the sitemap to **Google Search Console** (`pregmat.rs/sitemap_index.xml`).
- ☐ Connect **Google Analytics 4** via the **Site Kit by Google** plugin.
- ☐ For RSD invoicing required by Serbian tax law, look at **Srbija WooCommerce** plugin or a local accounting integration.

---

## Appendix

### A. Component → WordPress quick reference

| React component | WordPress location | Tweakable in |
|---|---|---|
| `Navbar.tsx` | Header Builder | Customize → Header |
| `HeroSection.tsx` | Spectra Container on Home page | Pages → Home |
| `AdBanner.tsx` | Spectra Container on Home page | Pages → Home |
| `SpecialOffersSection.tsx` | `[products visibility="featured"]` shortcode | Pages → Home |
| `CategoriesSection.tsx` | `[product_categories]` shortcode | Pages → Home |
| `ProductsSection.tsx` | WooCommerce Shop page | Customize → WooCommerce |
| `ProductCard.tsx` | WooCommerce loop product template | Customize → WooCommerce → Product Catalog |
| `CartDrawer.tsx` | XOO Side Cart plugin | WooCommerce → Side Cart |
| `Footer.tsx` | Footer Builder | Customize → Footer |

### B. Design cheat sheet

Source of truth: [`styles/globals.css`](../styles/globals.css) and [`tailwind.config.ts`](../tailwind.config.ts).

```
Accent (orange):     #FFC047   HSL 35° 90% 50%
Foreground (text):   #262626   HSL 0° 0% 15%
Primary (dark):      #404040   HSL 0° 0% 25%
Background (body):   #F5F5F5   HSL 0° 0% 96%
Card (white):        #FFFFFF   HSL 0° 0% 100%
Border:              #D9D9D9   HSL 0° 0% 85%
Footer dark:         #262626

Font:        Roboto (Google Fonts) · 400 / 500 / 700 / 700 italic
Container:   max-width 1280 px · responsive padding 16/24/32 px
Radius:      8 px (cards, buttons)
Shadow:      sm on cards, md on hover
Hover lift:  translateY(-4px) on product cards
Animations:  fade-in 0.5s · slide-in 0.3s
Grid:        Products 1 / 2 / 4 cols at sm / md / lg
Pagination:  8 items per page
```

### C. Recommended free plugins

| Plugin | Purpose |
|---|---|
| **WooCommerce** | Catalog + cart + checkout (required) |
| **Astra** (theme) | Lightweight theme with deep Customizer |
| **Spectra** | Block library (Container, Slider, etc.) |
| **Starter Templates** | Imports a starting design |
| **Rank Math SEO** | SEO + schema + sitemap |
| **XOO Side Cart** | Slide-in cart drawer |
| **Checkout Field Editor** (Themehigh) | Trim checkout to 5 fields (optional) |
| **All-in-One WP Migration** | One-click site migration to live host |
| **UpdraftPlus** | Backups |
| **Complianz** | GDPR cookie banner (after going live) |
| **Site Kit by Google** | Google Analytics + Search Console (after going live) |

### D. Troubleshooting

| Symptom | Fix |
|---|---|
| Starter Template import hangs at "media" | Local → site → wrench → set PHP `max_execution_time` 300, restart, retry. |
| "Featured" products don't show in Posebne ponude | WooCommerce → Products → bulk-edit → set Featured = Yes. Or re-import the CSV — `Featured` column = `1` for the right rows. |
| Cart drawer doesn't slide in | Check XOO Side Cart settings → enabled, trigger = cart icon. Clear browser cache. |
| Roboto not loading | Customize → Performance → disable font caching, or hard-refresh with Ctrl+F5. |
| Permalinks return 404 | Settings → Permalinks → click Save (no changes needed) — flushes rewrite rules. |
| Wrong currency / RSD shows decimals | WooCommerce → Settings → General → Number of decimals = `0`. |
| Image not attached to imported product | Image filename in the CSV `Images` column must exactly match a file in Media Library (case-sensitive on Linux hosts). |
| Drawer width wrong on mobile | XOO Side Cart → set mobile width 90%. |

### E. Verification checklist (end-to-end)

Run through this once everything is built:

- ☐ `pregmat.local/wp-admin` loads, you can log in.
- ☐ `pregmat.local/shop` shows 16 products in 4 columns.
- ☐ `pregmat.local/product-category/cement/` shows the 4 cement products.
- ☐ Homepage section order matches [`app/page.tsx`](../app/page.tsx): nav → hero → ad → offers → categories → ad → footer.
- ☐ Posebne ponude carousel shows exactly 5 products: *Beli cement 25kg*, *Fasadna boja bela 15L*, *Kamena vuna 10cm*, *Set odvijača 8kom* (+ any extras you mark as Featured later).
- ☐ Click "Add to cart" → drawer slides in from right.
- ☐ Checkout form shows the 5 fields (Ime, Telefon, Email, Adresa, Napomena).
- ☐ View source on a product page → contains `<script type="application/ld+json">` with `"@type":"Product"`.
- ☐ `pregmat.local/sitemap_index.xml` lists pages, products, product categories.
- ☐ Side-by-side with `localhost:3000` (Next.js): header, hero, colors, fonts visually match.
