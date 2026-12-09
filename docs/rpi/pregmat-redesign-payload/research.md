---
title: "Research Report — PREGMAT webshop redesign + Payload CMS"
slug: pregmat-redesign-payload
phase: research
status: draft
version: 0.6
date: 2026-12-09
author: Solo developer with Claude
next: requirements.md
---

# Research Report — PREGMAT webshop redesign + Payload CMS

Evidence files (raw agent findings, each with its own full source list and access dates) are in `notes/`:
[codebase-analyst.md](notes/codebase-analyst.md) · [tech-researcher.md](notes/tech-researcher.md) · [domain-researcher.md](notes/domain-researcher.md) · [market-researcher.md](notes/market-researcher.md) · [tech-researcher-notifications.md](notes/tech-researcher-notifications.md) (owner notification channels, added 2026-12-06). The four first files were written before the client call of 2026-12-06 and may still mention stock numbers, a Gmail sender and up to 2,000 products; this report and `requirements.md` carry the current decisions.
Tags used below: **[F]** fact with a source, **[J]** judgement, **[U]** unknown, **[ASSUMPTION]** unverified.

## 1. Executive summary

PREGMAT is a real Serbian construction-materials supplier whose customers are mostly contractors ordering by phone, often on a building site. The existing Lovable-generated single page works as a demo, but it lacks what contractors need (product and category pages, šifra, unit, packaging, per-unit price), shows two empty ad blocks, and has no database, admin or real order handling. Competitors in Serbia are thin on exactly this information, so showing unit, packaging and price per unit on the list card, with a quantity stepper, is a real differentiator [F, market]. After the client call of 2026-12-06 the shop is a catalogue with non-binding order requests: it holds no stock numbers, and the owner only flags a product as out of stock. There is no fixed launch date: the aim is to launch as soon as possible (the earlier aim was about one month from December 2026), by a solo developer, with a shop owner who has basic computer skills and must run the catalogue (up to about 500 products, CSV import) alone.

Four findings change the existing plans:

1. **Payload needs React 19 and a newer Next than the repo can use.** `@payloadcms/next@3.94.2` supports Next 15.2.9–15.4.x and 16.4.5+, **not 15.5.x**, which is what `^15.0.0` installs today. It requires React 19, and Node `^22.23.5 || ^24.22.3`. Next 15 gets security fixes only until 2027-01-31 [F, tech]. Phase 0 should target Next 16 + React 19 + Node 24.
2. **Vercel Hobby (the "free tier" in the plans) is non-commercial.** Hosting needs a paid plan or a VPS. The best-scoring option is Vercel Pro (Frankfurt) + Neon + Cloudflare R2 at about $20–25 per month [F/J, tech].
3. **A new Serbian consumer law (ZZP, Sl. glasnik 35/2026) now applies** and adds duties the plans don't cover: prices including PDV, unit prices, legal pages, order confirmation, withdrawal information, and a machine-readable price list whose bylaw is unclear [F, domain]. The client has decided that the shop needs no such list but does need unit prices (Q-08).
4. **The scope is large for "as soon as possible".** The UI redesign alone is estimated at 9–11 working days in the UI plan, the Payload plan gives no estimate, and several launch dependencies sit with the client (domain, legal text, company data, catalogue data). There is no fixed launch date (Q-01, resolved 2026-12-06), so the risk is a late launch, which the plan controls through phase order and the cut list.

**Recommended MVP direction:** version/platform spike first, then the redesigned catalogue (category, product, search, request cart, request form, trust bar, legal pages), then Payload with admin, requests, email and CSV import. Defer B2B pricing, Cyrillic/English, grid/list toggle, related products and e-commerce extras.

## 2. Original idea (as stated)

> goal is to redesign the PREGMAT webshop UI and add Payload CMS, find context in: @plans/payload-cms-migration-plan.md and @plans/ui-redesign-plan.md those are for guidelines, those plan md files are created earlier from my prompt of what is my goal for this project, ignor wordpress-migration folder and parts done by lovable, @SITE_DESCRIPTION.md was my initial description prompt that was created by Lovable when first version was created and exported, i want to improve that version

### 2.1 Clarifications received

| # | Question | Answer / Assumption |
|---|---|---|
| C1 | Where should the shop be hosted? | Undecided. Research compares options and ends with one recommendation (section 7.2). |
| C2 | Delivery order of the two parts | Payload compatibility spike first, then redesign on static placeholder data, then Payload phases (matches the UI plan, section 5). |
| C3 | Catalogue size and how products get in | 200–2,000 products at the first answer; **corrected on 2026-12-06 to at most about 500**. **Updated 2026-12-07 (Q-17):** the client has no ERP or other product system. The catalogue is created from scratch in an Excel template, loaded once by the developer's seed script, and then maintained by hand in the admin. No recurring import, so the admin CSV import is only a Could. |
| C4 | Order email and domain | The client has **no domain yet**. |
| C5 | Scope boundaries from the prompt | Ignore `wordpress-migration/`. Treat Lovable's UI as a baseline to improve, not to preserve. |
| C6 | Not asked, assumed | Order email recipient is one shop address. The customer gets no email (client decision 2026-12-06, Q-05). |
| C7 | Client call 2026-12-06: how orders work | The site is a catalogue with non-binding order requests ("zahtev"). The owner agrees price, quantity and delivery with the customer by phone, or by email when the customer left one and does not answer. The visitor sees only a confirmation screen. |
| C8 | Client call 2026-12-06: stock | No stock numbers and no stock updates. The owner only flags a product "Nema na stanju"; the product then shows a badge and "Pozovite za dostupnost" and cannot be added to a request. |
| C10 | Client call 2026-12-07: product data and business answers | Every product has images and a category; brand, unit and packaging are separate fields. Developer decisions the same day: price is required (no price on request), the product name may include a model or size, the brand is an optional plain-text field shown on cards, rows and the request. Prices include PDV for consumers and companies (Q-04); payment is cash on delivery or bank transfer (Q-10); the developer drafts the legal texts for the client's approval (Q-16); a pickup customer need not give an address (Q-27); the internal note records the final price and quantity (Q-29). |
| C9 | Client call 2026-12-06: scale, notifications, accounts | At most about 500 products; about 5 requests per week today, aiming at 10. The owner is notified by email and a second channel: Viber was asked for, and **Telegram was chosen on 2026-12-07** (Q-26, free; Viber costs about €100 a month). The client's company owns the hosting accounts and registers the `.rs` domain as soon as possible. |

Decisions already recorded in `CLAUDE.md` and the two plans are treated as given inputs (D1–D8): Next.js app embedding Payload v3; orange accent with dark text; Serbian Latin UI; mobile-first at 390 px; grids over carousels; quick-add stepper on every card; trust bar and an editable promo banner replacing the ad blocks; no online payment. Details are in `CLAUDE.md` and `plans/*.md`, not repeated here.

## 3. Problem statement

- **Problem:** The shop has no way for a contractor to find a specific product, check unit, packaging and price per unit, and send an order request quickly from a phone, and the owner cannot manage products without a developer.
- **Current workaround:** Customers phone or message the shop. Competitors' sites mostly hide unit/packaging and stock, so buyers phone anyway [F, market].
- **Cost of the problem:** About 5 requests per week today; the client aims at 10 per week (the target was written with a question mark) [F, client call 2026-12-06, Q-12]. Conversion and call volumes are still unknown [U].
- **Why now:** The developer wants a launchable, showable product as soon as possible. The Serbian consumer law changed in 2026 [F, domain], and Payload 3 is stable while Payload 4 is in beta [F, tech], so the stack choice is timely.

## 4. Users and stakeholders

### 4.1 Personas

| Persona | Role / context | Goals | Pain points | Tech comfort |
|---|---|---|---|---|
| P1 Contractor / tradesperson (majstor, izvođač) | Buys often and in volume; usually on a phone on a building site | Find a product by name or šifra, see unit/packaging/price per unit, add several items fast, order | Poor mobile sites, unclear price units (e.g. "66 rsd" with no unit), no stock info, phones instead of ordering online [F, market] | Medium; phone-first, Viber user [J, domain] |
| P2 Private buyer (consumer) | Homeowner buying smaller quantities | Check price including PDV, delivery or pickup, read terms | Unclear delivery cost and terms; legally protected as a consumer (ZZP) [F, domain] | Varies |
| P3 Shop owner / staff | Runs the catalogue and receives orders | Add/edit products, prices, images and the out-of-stock switch; see and process requests; edit banner and contact details | Basic computer skills; up to about 500 products to maintain; stale prices and forgotten out-of-stock flags are the likely failure [J, market] | Low |
| P4 Developer (solo) | Builds and maintains the site, acts as admin | Ship as soon as possible, low maintenance, a showcase for foreign clients | Time; many launch dependencies sit with the client | High |

### 4.2 Stakeholders (non-users)

- **The client company:** supplies legal data, texts, catalogue and photos; owns the domain.
- **Lawyer / accountant (not yet engaged):** needed for the open legal questions in section 5.3 [U].
- **Email, hosting, database and storage providers:** act as data processors under ZZPL and must be named in the privacy notice [F, domain].
- **Poverenik, consumer authorities:** regulators (ZZPL, ZZP).

### 4.3 Key user journeys (as-is)

1. **Contractor today (current site):** opens the single page → picks one category in a dropdown (there is no "all categories" view) → searches within that category only → adds a product to the cart → fills a form → the browser submits nothing: the "Pošalji" button sits outside the `<form>`, no service is called, and nothing is sent [F, codebase section 3].
2. **Owner today:** edits `data/products.ts` in code. No admin exists [F, codebase].
3. **Contractor in practice:** phones or messages the shop [J].

## 5. Domain analysis

### 5.1 Glossary

| Term | Meaning in this product |
|---|---|
| Šifra (SKU) | The shop's unique product code, assigned by the client (for example a category prefix and a number). It names the image files and links the seed import to products. |
| Jedinica mere (unit) | kom, kg, m², m, l, pak: the unit the price refers to. |
| Pakovanje (packaging) | Text such as "vreća 25 kg" or "pak = 6 m²". |
| Cena po jedinici (price per unit) | Price in RSD per one unit, including PDV. |
| Jedinična cena (unit price) | Legal term: price per kg, l, m, m² or m³ for prepackaged goods [F, domain]. |
| Akcija | Promotion: product with an old price and a lower current price. |
| Zahtev (porudžbina) | A non-binding order request, emailed to the shop. The contract is concluded when the shop and the customer agree by phone or email. No payment online. Visitors see "zahtev", never "korpa". |
| Predračun | Pro-forma invoice for company customers. Deferred. |
| PIB / matični broj | Tax ID (9 digits) / company registration number. |
| ZZP, ZOT, ZET, ZZPL | Consumer protection, trade, e-commerce and personal data laws. |
| Reklamacija | A complaint about goods; has legal deadlines. |
| Nema na stanju | An owner-set switch on a product. The site holds no stock numbers, and a product that is not flagged shows no availability label. |

### 5.2 Core concepts and rules

- **Entities:** category, product (with images and specs), order with lines, site settings and legal text, users (owner, developer).
- **Product facts contractors need on the list card:** unit, packaging, price per unit, šifra, brand [F, market; J, domain]. Stock was on this list in the first research; the shop now tracks none (C8).
- **Prices are integer RSD including PDV** (Zakon o trgovini Art. 35 requires final prices including taxes) [F, domain]. Do not hard-code a PDV rate: the VAT law was amended twice in 12 months [F, market].
- **Availability:** there are no stock numbers. The owner flags a product "Nema na stanju"; the badge always carries its text, never colour alone [D, CLAUDE.md]. A flagged product cannot be added to a request and shows "Pozovite za dostupnost" [F, client call 2026-12-06].
- **Order handling:** the web order is a non-binding request. The contract is concluded when the shop and the customer agree on price, quantity and delivery by phone or email [F, client call 2026-12-06]. Whether that reading is legally sufficient was not checked by a lawyer [U, RR-02 in requirements].
- **Edge cases to design for:** price changes between cart and submit (the total is only an estimate); fractional quantities (e.g. 2,5 m², accepted without minimum or step checks); units that differ from the pricing unit; tinted or cut goods that cannot be returned; a customer who gives no email; bots filling the form [J, domain].

### 5.3 Regulations, standards and compliance

| Topic | Applies? | Impact on product | Source |
|---|---|---|---|
| ZZP, new consumer law (Sl. glasnik 35/2026) | Yes, for private buyers | Pre-order information (business data, price, delivery, payment, complaints, withdrawal); clear order button; confirmation on a durable medium; 14-day withdrawal right; complaints page with 8-day reply and 15-day resolution; unit price; machine-readable price list (bylaw unclear) | [Paragraf ZZP](https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html); [Paragraf 2026-06-08](https://www.paragraf.rs/dnevne-vesti/080626/080626-vest1.html) |
| Zakon o trgovini (52/2019, 35/2026) | Yes | Footer shows name, matični broj, PIB, addresses. Price includes taxes, in RSD, with a unit price. Both retail and wholesale price if both are sold. | [Paragraf ZOT](https://www.paragraf.rs/propisi/zakon_o_trgovini.html) |
| Zakon o elektronskoj trgovini (ZET) | Yes | Seller identification; clear ordering steps; correct input errors before sending; **electronic confirmation of the order "without delay"** (the client reads this as not applying to a non-binding request that is concluded by phone or email, so email stays optional and the visitor gets no email; no lawyer has checked this, see RR-02 in the requirements and Q-05) | [Paragraf ZET](https://www.paragraf.rs/propisi/zakon_o_elektronskoj_trgovini.html) |
| ZZPL (data protection) | Yes | Privacy notice naming processors; a record of processing may be required; breach notice within 72 h; do not collect JMBG | [Paragraf ZZPL](https://www.paragraf.rs/propisi/zakon_o_zastiti_podataka_o_licnosti.html) |
| Cookies (ZEK Art. 160, unverified) | Only if non-essential cookies are used | None at launch means no banner. Analytics would need consent first. | [scidar.kg.ac.rs](https://scidar.kg.ac.rs/bitstream/123456789/23248/1/Majsko26-617-636.pdf) |
| Fiscalisation | The retail sale itself | The shop's own fiscal process handles receipts. The website issues none. | [PURS 2022-10-19](https://www.purs.gov.rs/lat/eFiskalizacija/novosti/8613/efiskalizacija---prodaja-robe-preko-interneta.html) |
| Accessibility: WCAG 2.2 AA | Not legally for this shop; chosen as a showcase level | Target size, focus not obscured by the sticky header, consistent help, no drag-only filters | [W3C 2023-10-05](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) |
| European Accessibility Act | No (Serbian shop, likely a microenterprise) | None legally; relevant only as a reference for EU clients | [EUR-Lex 2019/882](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0882) |
| Google merchant listings | Uncertain: pages must allow purchase; Merchant Center free listings don't list Serbia | Emit Product/Offer/BreadcrumbList markup; treat Shopping as a bonus | [Google docs](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing); [Merchant Center](https://support.google.com/merchants/answer/13692890?hl=en) |

Unresolved legal items (details in `notes/domain-researcher.md`): the ZZP Art. 6 bylaw on the price list; exact wording of the order button; whether an optional email is acceptable; whether "cena na upit" is allowed; which products need a unit price; the Art. 38 withdrawal exceptions; order retention periods; application date (1 or 2 August 2026, sources disagree). **All need a lawyer or accountant [U].** Client decisions of 2026-12-06 (Q-05, Q-06, Q-08, Q-25) settle the first four items for this shop: no machine-readable price list, unit prices yes, no previous-price rule, the button wording "Pošalji zahtev za porudžbinu", and an optional email. No lawyer was asked; the client approves the legal texts and these decisions in writing before go-live. A related market finding: a proposal defines the "previous price" for discounts as the lowest price in the prior 30 days, but it is unconfirmed whether the adopted law contains it [U, market], which matters for the "Akcija" old-price display.

## 6. Market and competitor analysis

Serbian and reference shops, from live pages on 2026-12-05 (WebFetch only: no mobile layout, JSON-LD or checkout was tested; Madras returned HTTP 429; Toolstation, Screwfix and Würth were unreachable and are described from snippets):

| Product | Target | Key features | Pricing shown | Strengths | Weaknesses | Source |
|---|---|---|---|---|---|---|
| Gradim.rs | Consumers and small trade | 15 categories, attribute filters, pagination, SEO text, product page with šifra, unit, stock, delivery time | "725 RSD /kom", "PDV je uračunat u cenu" | Best Serbian product page; clear delivery and payment | List cards show no unit or stock; search needs 3+ characters | [Gradim](https://gradim.rs/proizvod/sika-thermocoat-uni-25kg-6945) |
| Eveta.rs | Contractors, homebuilders | Quantity stepper, "kom/pal." packaging, confirm-by-phone after order, Viber | "66 rsd" (unit unstated) | Same order model as PREGMAT; diacritics-insensitive search | No stock, filters or PDV wording | [Eveta](https://eveta.rs/proizvod/blok-giter-25x19x19/) |
| Jonimpex.rs | Contractors, local delivery | Up to 5 category levels, "Zatražite ponudu" | "940 RSD /tabla" | Unit in the price; quote fallback | Very heavy pages; delivery only in Smederevo area | [Jonimpex](https://jonimpex.rs/shop/gipsani-program/gips-ploce/gips-karton-ploce-rigips-125mm-12m-x-2m/) |
| Madras.rs | Builders, B2B | B2B portal, Akcije, outlet | 1,345 RSD (was 1,550) per snippet | Only Serbian B2B portal found | Inconsistent delivery thresholds | [Madras](https://madras.rs/) |
| Jugosistem WebShop | Builders | Price and availability filters, grid 2–6 columns plus list | "2.600,00 din sa PDV-om" | Closest to the planned filters and views | Unit only in names; English leftovers | [Jugosistem](https://www.jugosistem.rs/materijali/) |
| Plana Promet, Prodavnica Alata, Opra, Super Alati | Mixed | Stock label on card (Plana); brand filter (Prodavnica Alata); pallet price and quote cart (Opra) | Varies | Phone and stock on cards (Plana) | No SKU, unit or PDV on cards | see `notes/market-researcher.md` |
| Hornbach.ro (EU reference) | DIY and pros | Per-store stock count, price per kg, pallet volume price | "24,50 lei /sac", "toate prețurile conțin TVA" | Per-unit comparison; filters including brand | Some items reserve-only | [Hornbach](https://www.hornbach.ro/p/beton-uscat-predozat-baumit-all-in-25-kg-gri/12108674/) |
| Merkur.si (reference) | Consumers and companies | Pallet count in title, visible B2B link, safety data sheet | 4,99 € | Visible B2B path | B2C-only promo price | [Merkur](https://www.merkur.si/cement-lafarge-klasik-ii-b-s-42-5n-hun-25-kg-64-vrec-paleta/) |

Not found: a Bauhaus Serbia webshop (bauhaus.rs redirects to the corporate site), a Hornbach Serbia shop, Leroy Merlin .rs; regional coverage beyond Serbia is thin [F, market].

### 6.1 Gaps and differentiation opportunities

1. Unit, packaging and price per unit on the **list card**, not only on the product page; avoid the ambiguous "66 rsd" [F].
2. ~~Honest three-state stock label plus delivery wording; stock mistakes cost trust (Toolstation reviews) [F].~~ Superseded 2026-12-06: the shop tracks no stock. The owner-set "Nema na stanju" badge with "Pozovite za dostupnost" is the honest minimum; no green "Na stanju" is shown, because nobody would keep it true.
3. "Cena sa PDV-om" and delivery terms stated once, clearly: few Serbian sites do this [F].
4. A cheap B2B path ("Poručujem kao firmu" with PIB); only Madras offers a portal [F]. Whether others collect PIB at checkout is [U].
5. Search that ignores diacritics, matches šifra and brand, and has no 3-character minimum [F, Eveta works; Gradim's minimum is a counter-example].
6. A visible phone and a Viber link (Eveta offers Viber) [F].
7. Mobile performance as a bar to beat: not measured [U]; run Lighthouse on Gradim, Madras and Eveta before design lock.

### 6.2 Feature benchmark (table stakes vs differentiating)

| Feature | Status | Evidence |
|---|---|---|
| Category tree, search, visible phone | Table stakes | Plana, Gradim, Eveta, Jonimpex |
| Product page with šifra, unit, pack | Table stakes (missing on cards almost everywhere) | Gradim, Eveta, Jonimpex, Hornbach, Merkur |
| Old price and discount badge, Akcije section | Table stakes | Gradim, Plana, Prodavnica Alata |
| Delivery, complaint and company-data pages | Table stakes (also legal) | Gradim, Plana, Madras |
| Stock status | Differentiator in Serbia (inconsistent). Not pursued: the shop holds no stock numbers (2026-12-06); only an owner-set "Nema na stanju" badge | Gradim, Plana, Jugosistem, Hornbach |
| **Brand filter** | Expected; **missing from the planned filter list** | Gradim, Hornbach, Prodavnica Alata |
| Pallet or pack quantity hint | Differentiator | Eveta, Opra, Merkur, Hornbach |
| **Quantity stepper on the list card** | Differentiator (not seen on any competitor card) | Eveta has it on the product page only |
| Grid/list toggle | Weakly supported | Jugosistem only |
| Quote fallback ("Zatražite ponudu") | Common pattern | Jonimpex, Opra, Prodavnica Alata |
| Price per kg/m², volume tiers, B2B portal | Differentiator, out of reach for the first release | Hornbach, Madras, Merkur |

## 7. Technology landscape

### 7.1 Hard problems in this product

1. **Platform versions:** Payload 3 vs the repo's Next 15.5 / React 18.3.
2. **Hosting and cost** for a commercial site, with a solo maintainer.
3. **A one-time seed import** of up to about 500 products from an Excel template, with images named by SKU (updated 2026-12-07; the admin CSV import is only a Could).
4. **Search** over names, šifra and brand without diacritics.
5. **Order integrity:** server-side price and availability checks, spam control, owner notification (email plus a second channel) with no domain yet.
6. **A simple admin** for a non-technical owner (Serbian UI, restricted role).

### 7.2 Options per hard problem

**Versions.** `@payloadcms/next@3.94.2` accepts Next `>=15.2.9 <15.3.0 || >=15.3.9 <15.4.0 || >=15.4.11 <15.5.0 || >=16.4.5 <17`, React `~19.0.9 || ~19.1.10 || ~19.2.9 || ^19.3.1`, Node `^22.23.5 || ^24.22.3 || >=26.13.1` [F, [npm](https://registry.npmjs.org/@payloadcms/next/latest), 2026-12-05]. Payload 4.0 is in beta (since 2026-10-19) and needs Next 16.4.5+ and Node 24 [F, [Payload](https://payloadcms.com/posts/releases/payload-4-beta-redesigned-admin-tanstack-mcp)]. Next 15 gets security fixes only until 2027-01-31 [F, [Next.js](https://nextjs.org/support-policy)]. **[J]** Target Next 16.4.5+, React 19.2.9+, Node 24, Payload 3.94.x pinned. The installed project also has CI on Node 20 (`.github/workflows/nextjs.yml:54`) [F, codebase], which Payload does not support, and `next lint` prints a deprecation notice saying it will be removed in Next 16 [F, codebase]. Both need work in Phase 0.

**React 19 dependency impact** (peer ranges checked on npm): vaul 0.9.9, next-themes 0.3.0 and react-day-picker 8.10.1 exclude React 19; recharts needs a `react-is` override; sonner, cmdk, embla, react-resizable-panels are fine [F, [tech notes §2](notes/tech-researcher.md)]. Codebase finding: 40 of 48 shadcn components are unused, and charts, calendar and drawer are not used at all [F, codebase], so deleting them removes most of the problem [J].

**Hosting** (weighted matrix, scores are judgement on verified facts; totals out of 500; see [tech notes §6](notes/tech-researcher.md) for the full table and sources):

| Option | Monthly cost (verified) | Weighted score | Key facts |
|---|---|---|---|
| A. Vercel Pro (fra1) + Neon + Cloudflare R2 | about $20–25 | **385** | Commercial use allowed; Frankfurt; almost no ops; Neon cold start and restore window [U] |
| E. Railway Hobby | at least $5, total [U] | 355 | Commercial terms and region [U] |
| C. Hetzner VPS + Docker | about €6–8, new servers restricted since 2026-06-26 | 345 | Lowest lock-in; you are on call |
| B. Vercel Pro + Supabase Pro | $45+ | 340 | Supabase Free pauses after a week and has no backups |
| D. Serbian VPS + Docker | about 1.490–1.790 RSD | 335 | Closest to users; no provider confirms Node or Postgres managed |
| G. Fly.io + managed Postgres | about $42 | 320 | No free tier |
| F. Render free; H. Vercel Hobby | free | knock-out | DB expires after 30 days; Hobby is non-commercial [F, [Vercel](https://vercel.com/docs/limits/fair-use-guidelines)] |

**[J] Recommendation: A**, using `@payloadcms/db-postgres` and `storage-s3` against R2 (not Vercel Blob or the Vercel-specific Postgres adapter) to keep a VPS fallback. Choose differently if the client won't pay about €20 per month (then C or D), if data must stay in Serbia (D), if the CSV import needs long jobs that don't fit the function time limit [U], or if Neon cold starts are noticeable in the spike. Payload Cloud is not an option (new deployments paused) [F]. **Scale note (2026-12-06):** with at most about 500 products and 5 to 10 requests per week, the cost and cold-start assumptions deserve a second look; the cheaper options (C, D, E) gain weight. The client's company owns and pays for the accounts (Q-02), so the final choice is theirs.

**CSV/Excel import.** Official `@payloadcms/plugin-import-export` supports create/update/upsert with `matchField` (e.g. `sku`), CSV and JSON only, a jobs queue that stays pending without a runner, and no documented image import [F, [docs](https://payloadcms.com/docs/plugins/import-export)]. Options: plugin for price and stock updates by SKU; images via a filename convention (`SKU.jpg`); a custom importer with a dry-run report and Excel support (about 2–4 days [J]) after launch. Excel in the Serbian locale saves CSV with `;` and encoding issues [J]. At about 500 rows the job-queue and time-limit worries shrink [J]. The stock column is gone (no stock numbers); an optional "out of stock" column and the unit column remain.

**Search.** Best fit: a normalized, diacritic-free search field populated by a hook (map đ to dj as well as d), queried with Payload's `like`; add `pg_trgm` only if users need typo tolerance; a client-side index (MiniSearch/Fuse) only for the static phase [J, [tech notes §5](notes/tech-researcher.md)]. The Payload search plugin has no fuzzy or diacritic matching [F].

**Order integrity.** With no stock numbers there is nothing to oversell, so the atomic stock decrement of the first research is no longer needed (client call 2026-12-06). The server still reloads prices and the out-of-stock flag and rejects lines whose product is flagged, hidden or deleted [J]. No built-in rate limiter was found in v3 [U]; use a honeypot plus a database-backed limiter [J]. Local API calls default to `overrideAccess: true`, so storefront reads must select fields explicitly [F, [docs](https://payloadcms.com/docs/local-api/overview)].

**Email with no domain.** Resend's `onboarding@resend.dev` only delivers to the account owner's own address [F, [Resend](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)]. **Client decision (2026-12-06, Q-19): no order email is sent from Gmail.** During development and on the preview environment, use a test email service, so that nothing reaches real inboxes. At go-live, send through a transactional service (Resend, Postmark or Brevo) on the client's own domain with SPF, DKIM and DMARC. The visitor gets no email; when a customer needs one, the owner writes it by hand from their own inbox. The client's company registers the `.rs` domain as soon as possible (Q-03). The order stored in the admin is the source of truth; email is only a notification [J]. Registering `.rs` goes through RNIDS-accredited registrars; current retail price is [U] [F, [RNIDS](https://www.rnids.rs/en/accredited-registrars)].

**Owner notification channel (second channel besides email).** The client asked for Viber [F, client call 2026-12-06]. A focused check (`notes/tech-researcher-notifications.md`, accessed 2026-12-06) found: a new Viber bot needs a commercial agreement with Viber or a partner and costs about €100 a month, and the owner must subscribe to it first; Viber Business Messages through a partner has a €115 monthly minimum per sender; the only free route, a private Channel posted to through the Channels Post API, has no delivery receipts and an unverified terms status [F/U]. At about 43 messages a month that is roughly €2.50 to €3 per notification [J]. Closest equivalents: SMS through an EU gateway (about €4–14 a month, delivery reports, nothing new for the owner to install), Pushover (US$4.99 once, can alarm until acknowledged, US servers) and Telegram (free, the owner must install it) [F]. **[J] Recommendation:** email with full details, plus an SMS with no customer data (only the request number, the number of lines, the estimated total and an admin link), which also avoids naming a second processor of customer data. Choose differently if the client accepts about €115 a month for Viber (Business Messages through a partner), or if the owner prefers an alarm app (Pushover). The decision is Q-26; the requirement FR-127 is Should, and email stays the only mandatory channel.

**Admin for a non-technical owner.** Payload's admin ships Serbian Latin (`rsLatin`) and Cyrillic translations [F, [GitHub](https://github.com/payloadcms/payload/tree/main/packages/translations/src/languages)]. Roles via access functions; labels and descriptions accept per-language strings [F, [docs](https://payloadcms.com/docs/configuration/i18n)]. Do not enable drafts on products: an extra "Publish" step confuses a basic user [J].

### 7.3 Stack constraints and preferences

TypeScript, npm (no yarn/pnpm lockfiles), Tailwind 3 + shadcn/ui, React Hook Form + Zod, a feature branch per phase merged locally, `main` auto-deploys today to GitHub Pages [D, CLAUDE.md]. The .NET preference in the user's global instructions does **not** apply here: the stack is fixed by the project. Static export (`output: "export"`) stays until the Payload phase. Server Actions, ISR and default image optimisation are unavailable under static export [F, [Next.js 2026-12-02](https://nextjs.org/docs/app/guides/static-exports)]. Search and filters therefore run client-side in the static phase and move to the server later.

### 7.4 Existing codebase findings

Summary of [notes/codebase-analyst.md](notes/codebase-analyst.md):

- **One route, all client-side.** `app/layout.tsx` and `app/page.tsx` are both `"use client"`; `<html lang="en">`; no metadata (`app/layout.tsx:1,15`).
- **Data layer unused.** Components import `data/products.ts` directly (`ProductsSection.tsx:4`, `CategoriesSection.tsx:3`, `SpecialOffersSection.tsx:3`). `productService.ts`, `orderService.ts` and TanStack Query are never used. Dead Supabase comments remain.
- **Orders do not work.** The "Pošalji" button is outside the `<form>`, so the `required` checks never run. It shows a toast and clears the cart, discarding the data (`CartDrawer.tsx:73-140` vs `:211-216`). `OrderData` has no line items.
- **Cart:** in-memory only, no SKU, unit or stock in the item (`context/CartContext.tsx:5-11`).
- **Images likely 404 on GitHub Pages:** raw `/images/...` paths ignore `basePath` (`ProductCard.tsx:38-42`, `HeroSection.tsx:12-15`) [F from code; not verified on the live site].
- **Config:** `strictNullChecks: false` (`tsconfig.json:34`) is also off, which `CLAUDE.md` doesn't mention; no ESLint config file exists, so `npm run lint` needs interactive setup; CI deploys on every push to `main` with no lint or test step; no test framework.
- **Design deviations from the guidelines:** two carousels, hover lift and zoom, gradients over content, two ad placeholders, no header search or `tel:` link, no `aria-label` on icon buttons, orange text on white and white text on orange.
- **Data:** 4 categories, 16 products, no SKU, unit, stock, slug or old price. Every product reuses its category image. The listing always filters by one category.

### 7.5 Security review (added 2026-12-09)

Scope: the planned stack (Next.js 16 server app, Payload 3 with Drizzle on PostgreSQL, S3-compatible storage, SMTP email). The review is from the repository documents and the developer's knowledge of the OWASP Top 10; it is **[J]** judgement, not a penetration test, and the framework behaviours named below are to be confirmed against the pinned versions' current docs in Phase 0 and Phase 7.

| Threat | Exposure in this project | Existing control | Gap closed by |
|---|---|---|---|
| SQL injection | Low by design: Payload and Drizzle send bound parameters. Real risks are the hand-written order-counter SQL (ADR-003), the "SQL `like`" fallback for search (plan ADR-001) and a `where` object built from URL parameters | Server-side Zod validation (FR-042) | NFR-036 |
| Cross-site scripting | React escapes by default. Risk points: JSON-LD `<script>` with product text, rich-text pages, email HTML, admin custom cells | Escaping rule (NFR-034) | NFR-037 |
| Missing headers, clickjacking | None specified anywhere | none | NFR-038 |
| CSRF and session theft | Admin cookie flags and Payload `csrf` list; Server Action origin check | `SITE_URL` feeds `csrf` and `cors` (plan §2.4) | NFR-039 |
| Malicious upload, SSRF | Editor uploads; Payload can fetch a file from a URL | Mime list and 10 MB limit (NFR-034) | NFR-040 |
| Order spam and abuse | Public form, 5 orders a week normally | Honeypot, per-IP limit (FR-044, FR-045) | NFR-041, Q-30 |
| Weak admin credentials | Non-technical owner | 12 characters, lockout (NFR-010) | NFR-042, RR-06 |
| Email header injection | Customer email goes into Reply-To (FR-119) | none | NFR-043 |
| CSV or Excel formula injection | Product export (FR-086), client Excel import | none | NFR-044 |
| Vulnerable dependencies | Next.js and React had critical advisories in 2025, including a middleware authorisation bypass (CVE-2025-29927); pre-launch Basic auth may live in the proxy or middleware layer | Pinned versions (C-01) | NFR-045; plan ADR-008 (defence in depth: the Basic-auth check does not rely on the proxy alone) |
| Excess privilege, data exposure | Database account, backups, error messages, order lookup by number | Access rules, NFR-011 | NFR-046, NFR-047 |

**Decided 2026-12-09:** the developer patches monthly and for critical advisories, requires TOTP for the Administrator role (Editor optional, off by default) and signs off scan findings alone. **[U]** Whether the pinned Payload version offers a second factor (TOTP) for admin users without a paid plugin, whether it checks upload content or only the declared type, and how its URL-upload option is configured: confirm in Phase 0 (spikes S9 and S10 of the plan).

## 8. Risks

| ID | Risk | Likelihood | Impact | Mitigation idea |
|---|---|---|---|---|
| R-01 | Large scope against "as soon as possible": redesign (9–11 days per the UI plan) plus Payload (no estimate) | H | H | Enforce the cut list; run Payload phases 1–5 before polish; go live when the go-live gate passes (requirements G-04) |
| R-02 | Version jump to Next 16 / React 19 / Node 24 breaks UI or CI | M | H | Phase 0 spike; delete unused shadcn components, charts, calendar; update CI Node version |
| R-03 | Hosting cost or free-tier terms: Hobby is non-commercial; Neon free commercial terms and restore window [U] | H | M | Client approves a monthly budget (Q-02; the client's company owns the accounts); keep VPS fallback via portable adapters; at about 500 products and 5–10 requests per week the cheaper options may fit |
| R-04 | Legal exposure from the new ZZP: pre-order information, order button, price list bylaw, optional email | M | H | The client's written approval of the legal texts and of the decisions on Q-05, Q-06 and Q-08 before go-live (requirements G-04 gate); a lawyer's review is optional; keep legal texts editable in admin |
| R-05 | Client dependencies late: domain, company data, legal text, catalogue and photos | H | H | Ask now; placeholders marked and a launch-gate check that none remain |
| R-06 | No domain: orders by email may land in spam or fail | M | M | Order stored in admin as source of truth; test email service in development (no Gmail); the client's company registers the domain as soon as possible (Q-03); real-inbox tests on the production domain |
| R-07 | Import quality and long imports on serverless | M | M | The developer loads the first full catalogue with the seed script (2026-12-07); spike with 500 rows and about 1,000 images |
| R-08 | Spam requests flooding the owner (no stock exists to lock) | M | L | Honeypot, rate limit, owner can cancel |
| R-09 | Stale prices and forgotten out-of-stock flags with a non-technical owner | H | M | the switch in the admin product list (requirements FR-078), "last updated" later |
| R-10 | Payload 4 goes stable soon after launch | M | L | Pin 3.94.x; Node 24 and Next 16 already match its requirements |
| R-11 | Placeholder content mistaken for real | M | M | Marked placeholders; a script check for `[PLACEHOLDER` before go-live |
| R-12 | Competitors' range (e.g. Gradim claims 80,000+ items [U]) | M | L | Win on clarity, speed and local relationship, not breadth |
| R-13 | The client asked for Viber notifications, which cost about €100–115 a month through the paid routes | H | L | Q-26 decided on 2026-12-07: Telegram (free); email stays mandatory; the note had recommended SMS (§7.2) |
| R-14 | A break-in to the admin (reused or phished owner password) exposes customer contact data and lets an attacker change prices or page text | M | H | Requirements NFR-010, NFR-042, RR-06; separate backups; owner guide section on account safety |
| R-15 | Injection or script flaws in code written under time pressure (search, filters, email, rich text) | L | H | NFR-036, NFR-037, NFR-043 with automated injection tests; NFR-048 scan before go-live |
| R-16 | A security advisory in Next.js, React or Payload lands after go-live while the developer is busy elsewhere | M | H | NFR-045: audit in CI, automated update pull requests, a 7-day patch window; uptime monitor (NFR-008) |

## 9. Assumptions

| ID | Assumption | How to validate |
|---|---|---|
| A-01 | The client sells to both private buyers (ZZP applies) and companies | Ask the client (Q-04) |
| A-02 | The client already has a fiscal device or POS for in-store and delivery sales | Ask the client / accountant (Q-10) |
| A-03 | There is no fixed launch date; launch as soon as possible. A staged go-live (Must first, Should after) is acceptable | Both parts confirmed on 2026-12-06 (Q-01 by the developer, Q-24 by the client) |
| ~~A-04~~ | (Dropped 2026-12-06: the site holds no stock.) | Q-07 no longer relevant |
| A-05 | Four order statuses are enough: Nova, Potvrđena, Završena, Otkazana | Owner walkthrough of the admin |
| ~~A-06~~ | (Dropped 2026-12-06: there is no low-stock status.) | Q-09 no longer relevant |
| A-07 | The shop has fewer than 10 employees (EAA microenterprise exemption irrelevant anyway) | Not needed |
| A-08 | A quantity is any positive number with up to 2 decimals; the final quantity is agreed by phone | Confirmed by the client on 2026-12-06 (Q-13) |
| A-09 | Rate limit of 5 orders per 10 minutes per IP is sensible | Test with real use |
| A-10 | Phone formats: 06x…, +3816x…, 003816x…, 011… are the common ones | Check the RATEL numbering plan |
| A-11 | The product photos the client provides are phone photos up to about 10 MB | Ask for samples |
| A-12 | The UI-plan "recommended" decisions apply: toast without auto-opening the drawer, `localStorage` cart, compact hero (decisions 3–5 were never confirmed) | Confirm in plan review |
| A-13 | The static GitHub Pages site stays unlisted until the Payload phase: every page `noindex`, and `robots.txt` does not block crawling | Confirmed on 2026-12-06 (Q-21) |
| A-14 | At most about 500 products; about 5 requests per week today, aiming at 10 | Confirmed on 2026-12-06 (Q-12); the target of 10 carries a question mark |

## 10. Recommendations for requirements

- **MVP focus:** product listing with šifra, unit, packaging, price per unit with "sa PDV-om", the "Nema na stanju" badge and a quick-add stepper; category, product, search and request (cart) pages; a server-validated request that is stored and emailed to the shop; an admin the owner can use alone (products, images, the out-of-stock switch, requests, banner, contact data, legal texts); CSV update by SKU; the legal and info pages; the trust bar and a hidden-when-empty promo banner; WCAG 2.2 AA and 390 px / 1280 px checks.
- **Must not miss:** the "Nema na stanju" badge with the disabled add state, šifra/unit/packaging, readable contrast, mobile header with search, call and cart, order-form validation, server-side price and availability checks, company legal data in the footer, the request stored even if email fails.
- **Defer:** B2B price tiers and predračun, Cyrillic and English, grid/list toggle, related products, XLSX import, dry-run import preview, order line editing, customer accounts, analytics, Viber/WhatsApp widgets, price-per-kg comparison, backorders.
- **Add to the plans' scope:** an optional plain-text `brand` field and filter (not a collection, 2026-12-07); legal pages `/uslovi-kupovine`; withdrawal form; an owner notification on a second channel (Q-26); the Node 24 and CI update; an `.env.example`; a CSV export of products for backup (Could, Q-08 answered); the "Nema na stanju" switch, minimum quantity, quantity step and SEO fields on products.
- **Correct in the plans:** replace "free tiers (Vercel + Neon)" with a commercial-use-compliant option; replace "Payload with Next 15 / React 18" with Next 16 / React 19 / Node 24; add the ESLint setup.

## 11. Open questions

| ID | Question | Who decides | Blocking? |
|---|---|---|---|
| Q-01 | ~~What is the real launch date, and is a staged go-live with a reduced scope acceptable?~~ **Resolved 2026-12-06:** no fixed date, launch as soon as possible. The staged-go-live part is carried as an assumption in A-03. | Developer | No |
| Q-02 | What monthly running cost will the client accept? **Answered 2026-12-06:** the client's company owns and pays for all hosting accounts; the amount is still open. | Client | Not blocking the plan; needed before the deploy phase |
| Q-03 | ~~Who buys and owns the domain (client company name), and when?~~ **Resolved 2026-12-06:** the client's company registers the `.rs` domain in its own name as soon as possible. | Client | No |
| Q-04 | ~~Consumers, companies, or both? PDV for both?~~ **Resolved 2026-12-07:** both, with PDV shown for both. | Client | No |
| Q-05 | ~~Is an on-screen confirmation enough, or must email be required (ZET Art. 14)?~~ **Resolved 2026-12-06:** phone required, email optional, confirmation screen only, no email to the customer. The client's reading is that a non-binding request needs no electronic confirmation; no lawyer has checked it. | Client | No |
| Q-06 | ~~What is the exact order-button wording, and when is the contract concluded?~~ **Resolved 2026-12-06:** the contract is concluded when the shop and the customer agree by phone or email. Button "Pošalji zahtev za porudžbinu", with a note above it that the request is non-binding and that nothing is paid in this step. | Client | No |
| Q-07 | ~~Should stock be decremented on submit or on phone confirmation?~~ **No longer relevant (2026-12-06):** no stock tracking. | Owner | No |
| Q-08 | ~~Does ZZP Art. 6 require a machine-readable price list for this shop, and which products need a unit price?~~ **Resolved 2026-12-06:** no price list; unit prices yes; no previous-price rule. | Client | No |
| Q-09 | ~~What stock count means "Malo na stanju"?~~ **No longer relevant (2026-12-06):** no stock numbers. | Owner | No |
| Q-10 | ~~How do receipts, cash on delivery and bank transfer work today?~~ **Answered 2026-12-07:** cash on delivery and bank transfer; receipts stay with the shop's own process. | Client / accountant | No |
| Q-11 | ~~Should the data model hold translated fields now (Payload `localized`)?~~ **Resolved 2026-12-06:** yes, now; name, description and SEO fields are localizable, only sr-Latn active. | Developer + client | No |
| Q-12 | ~~What are the current order and call volumes, and what does success look like in numbers?~~ **Answered 2026-12-06:** about 5 requests per week, aiming at 10 (question mark); at most about 500 products. | Client | No |
| Q-13 | ~~Are any products sold in fractional quantities (m², m) or with minimum order and step?~~ **Resolved 2026-12-06:** decimal quantities are accepted with the unit and no minimum or step checks; the data model stores unit, minimum quantity and step. | Owner | No |
| Q-14 | ~~Should orders beyond stock be allowed ("na poručivanje")?~~ **No longer relevant (2026-12-06):** no stock tracking. | Owner | No |
| Q-15 | ~~Is there a pickup option, and does it need an address? Delivery area and fees?~~ **Resolved 2026-12-06:** delivery and its cost are agreed by phone for each order; a short delivery and pickup page gives the general terms, the area and rough prices or "po dogovoru", with text from the owner. | Owner | No |
| Q-16 | ~~Who drafts the legal texts?~~ **Resolved 2026-12-07:** the developer drafts them from a template; the client approves them in writing. | Client | No (launch gate) |
| Q-17 | ~~In what format is the client's product data?~~ **Resolved 2026-12-07:** no ERP or other system; the catalogue is created from scratch in an Excel template (requirements FR-135) and loaded once by a seed script (FR-134). | Client | No |
| Q-18 | Retention period for orders and invoices? | Accountant | No |
| Q-19 | ~~Which email address sends the order notifications before the domain exists?~~ **Resolved 2026-12-06:** none from Gmail; a test email service in development, then Resend, Postmark or Brevo on the owned domain with SPF, DKIM and DMARC. | Developer | No |
| Q-20 | ~~Is stock kept anywhere else, and how often will the owner update the website stock?~~ **No longer relevant (2026-12-06):** no stock on the site. | Owner | No |
| Q-21 | ~~Should the static GitHub Pages site stay unlisted (`noindex`) until the Payload phase?~~ **Resolved 2026-12-06:** yes; `noindex` on every page, no block in `robots.txt`. | Owner + developer | No |
| Q-22 | ~~Who is alerted when order emails keep failing, and through which channel?~~ **Resolved 2026-12-06:** every request is stored and visible in the admin, which shows new requests and failed notifications clearly; the owner is notified by email and a second channel (Q-26). | Developer + owner | No |
| Q-23 | ~~If stock is not kept current, should "Nema na stanju" block ordering, or show "Pozovite za dostupnost"?~~ **Resolved 2026-12-06:** badge, adding disabled, "Pozovite za dostupnost" with the phone, product stays visible and searchable. | Owner | No |
| Q-24 | ~~Does the owner accept a staged go-live?~~ **Resolved 2026-12-06:** yes. | Client | No |
| Q-25 | ~~Must a lawyer review the legal texts and answer Q-05, Q-06 and Q-08 before go-live?~~ **Resolved 2026-12-06:** the client's written approval is enough. | Client | No |
| Q-26 | ~~Which second channel should notify the owner?~~ **Resolved 2026-12-07:** Telegram (free). | Client + developer | No |
| Q-27 | ~~Pickup, and may a pickup customer leave the address empty?~~ **Resolved 2026-12-07:** yes, address not required. | Owner | No |
| Q-28 | ~~Show the minimum quantity? Unit price in whole RSD or 2 decimals?~~ **Resolved 2026-12-07:** minimum hidden for now; whole RSD on cards, rows and the product page. | Owner + developer | No |
| Q-29 | ~~Where does the owner record the final price and quantity?~~ **Resolved 2026-12-07:** in the internal note only. | Owner | No |

## 12. Sources

Each agent's file in `notes/` carries its complete source list with access dates (accessed 2026-12-05). The sources that drive decisions are:

1. @payloadcms/next npm `latest` (3.94.2), peer ranges — https://registry.npmjs.org/@payloadcms/next/latest
2. Payload installation docs — https://payloadcms.com/docs/getting-started/installation
3. Payload 4 beta announcement (2026-10-19) — https://payloadcms.com/posts/releases/payload-4-beta-redesigned-admin-tanstack-mcp
4. Payload release post with the React range (2026-11-17) — https://payloadcms.com/posts/releases/new-in-payload-admin-access-helpers-job-reliability-and-draft-fixes
5. Payload import-export plugin — https://payloadcms.com/docs/plugins/import-export
6. Payload Local API — https://payloadcms.com/docs/local-api/overview
7. Payload i18n and translations — https://payloadcms.com/docs/configuration/i18n ; https://github.com/payloadcms/payload/tree/main/packages/translations/src/languages
8. Next.js support policy — https://nextjs.org/support-policy
9. Next.js static exports (updated 2026-12-02) — https://nextjs.org/docs/app/guides/static-exports
10. Vercel fair use guidelines — https://vercel.com/docs/limits/fair-use-guidelines
11. Vercel pricing — https://vercel.com/pricing
12. Neon pricing and free tier — https://neon.com/pricing ; https://neon.com/docs/introduction/free-tier
13. Cloudflare R2 pricing (modified 2026-10-30) — https://developers.cloudflare.com/r2/pricing/
14. Better Stack Hetzner review (updated 2026-10-29) — https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/
15. Resend: `resend.dev` is testing only — https://resend.com/docs/knowledge-base/403-error-resend-dev-domain
16. RNIDS accredited registrars — https://www.rnids.rs/en/accredited-registrars
17. Zakon o zaštiti potrošača (Sl. glasnik 35/2026) — https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html
18. Paragraf news on the application date (2026-06-08) — https://www.paragraf.rs/dnevne-vesti/080626/080626-vest1.html
19. Zakon o trgovini — https://www.paragraf.rs/propisi/zakon_o_trgovini.html
20. Zakon o elektronskoj trgovini — https://www.paragraf.rs/propisi/zakon_o_elektronskoj_trgovini.html
21. Zakon o zaštiti podataka o ličnosti — https://www.paragraf.rs/propisi/zakon_o_zastiti_podataka_o_licnosti.html
22. Poreska uprava, online retail fiscalisation (2022-10-19; older than 18 months) — https://www.purs.gov.rs/lat/eFiskalizacija/novosti/8613/efiskalizacija---prodaja-robe-preko-interneta.html
23. Google merchant listing structured data — https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
24. Google pagination guidance — https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading
25. W3C, What's new in WCAG 2.2 (2023-10-05) — https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
26. Gradim product page — https://gradim.rs/proizvod/sika-thermocoat-uni-25kg-6945
27. Eveta product page — https://eveta.rs/proizvod/blok-giter-25x19x19/
28. Jonimpex product page — https://jonimpex.rs/shop/gipsani-program/gips-ploce/gips-karton-ploce-rigips-125mm-12m-x-2m/
29. Jugosistem WebShop — https://www.jugosistem.rs/materijali/
30. Hornbach.ro product page — https://www.hornbach.ro/p/beton-uscat-predozat-baumit-all-in-25-kg-gri/12108674/
31. Merkur.si product page — https://www.merkur.si/cement-lafarge-klasik-ii-b-s-42-5n-hun-25-kg-64-vrec-paleta/
32. KPMG Serbia VAT amendments (2025-12 and 2026-09) — https://kpmg.com/rs/sr/insights/tax-alerts/2025/12/usvojene-su-izmene-i-dopune-zakona-o-pdv.html ; https://kpmg.com/rs/sr/analize-i-istrazivanja/poreske-vesti/2026/09/usvojene-su-izmene-i-dopune-zakona-o-porezu-na-dodatu-vrednost.html
33. Repo evidence: `CLAUDE.md`, `plans/payload-cms-migration-plan.md`, `plans/ui-redesign-plan.md`, `SITE_DESCRIPTION.md`, and the code files cited in section 7.4.
34. Client call of 2026-12-06: the developer's answers on Q-02 to Q-25 (as pasted into `/rpi:iterate`; not independently verified).
35. Notification channels (Viber, SMS, Pushover, Telegram, WhatsApp, ntfy), accessed 2026-12-06: see `notes/tech-researcher-notifications.md` for the full list, including https://developers.viber.com/docs/api/rest-bot-api/ and https://infobip.com/viber-business/pricing

Not found or not verified (see `notes/` for detail): Serbian review data for competitors, mobile and checkout testing of competitors, current `.rs` retail prices, Serbian keyword data, Neon free-tier commercial terms and restore window, Vercel Pro function time limit, Next 16 lint changes, TanStack Query React 19 peers.
