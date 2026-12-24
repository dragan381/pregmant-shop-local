---
title: "Requirements Specification — PREGMAT webshop redesign + Payload CMS"
slug: pregmat-redesign-payload
phase: research
status: draft
version: 0.14
date: 2026-12-24
source: research.md
next: plan.md
---

# Requirements Specification — PREGMAT webshop redesign + Payload CMS

## 1. Introduction

### 1.1 Purpose
This document defines what the redesigned PREGMAT webshop and its Payload CMS back office must do. It is the input to `/rpi:plan`. It states behaviour and measurable qualities, not architecture. The planner, the developer and the reviewer read it. Evidence for each requirement is in `research.md` and in `notes/`. Where a decision already lives in `CLAUDE.md` or the two earlier plans, it is cited as **D**.

### 1.2 Product vision
For **professional contractors and tradespeople** who order construction materials from a phone on site, **PREGMAT webshop** is a **clean product catalogue with quick order requests** that shows unit, packaging and price per unit on every product and sends a non-binding request, after which the shop agrees price, quantity and delivery with the customer by phone or email. Unlike the single-page Lovable demo and most Serbian competitors, it has category and product pages, search that ignores diacritics, and a quantity stepper on every list item. The shop owner, who has basic computer skills, runs the catalogue, the requests and the site texts alone in a Serbian admin, and marks a product as out of stock with one switch.

### 1.3 Goals and success metrics

| ID | Goal | Metric | Target | Measured how |
|---|---|---|---|---|
| G-01 | The owner runs the catalogue without a developer | Time for a first-time owner (after 30 min of training) to add a product with a photo, and to change a price | ≤ 5 min and ≤ 1 min, no help | One moderated session with the owner (NFR-028) |
| G-02 | Contractors can order quickly from a phone | Time for a first-time tester on a 390 px phone to add 3 named products from a category and submit the request | ≤ 3 min, with 3 testers | Timed manual test; Playwright flow for the same path |
| G-03 | Submitted orders reach the shop | Orders stored and notified | 100 % of 20 test orders stored; ≥ 19 of 20 notification emails in the inbox within 2 min | Test orders against production before go-live (NFR-029) |
| G-04 | Go live as soon as the go-live gate passes | (1) Share of go-live gate items checked; (2) working days from the last gate item checked to go-live; (3) working days from the start of the Payload compatibility spike (Phase 0) to go-live | (1) 100 %; (2) ≤ 2 working days; (3) recorded only, no target and no fixed date (A-03) | The go-live gate checklist in §2.2, dated and signed by the developer and the owner [ASSUMPTION]; the date of the first real order on the production domain |
| G-05 | Showcase-quality front end | Lighthouse mobile scores on home, category and product pages | Accessibility ≥ 95, SEO ≥ 95, Performance ≥ 85 | Lighthouse run per phase (NFR-001, NFR-015, NFR-018; the indexability audit is excluded in pre-launch environments, see NFR-018) |
| G-06 | The full catalogue (about 500 products at most, A-14) is loaded once from the client's Excel template and then kept current by hand in the admin | Time for the developer's one-time seed import of 500 products (FR-134) | ≤ 10 min, 0 failures on valid rows | Seed import test on the production host (NFR-007) |
| G-07 | The site meets its legal information duties | Required pages and company data present, no placeholder text | 100 % of the items in FR-062, FR-066 to FR-072 and FR-129 present at go-live | Pre-launch checklist and crawl (NFR-030) |
| G-08 | The shop receives more requests through the site | Number of stored requests per week, excluding test requests | At least 10 per week, from about 5 per week today [ASSUMPTION: the client wrote the target of 10 with a question mark, Q-12] | A count of requests by date in the admin order list, excluding test and cancelled requests, from the first full week after go-live |

### 1.4 Definitions
See the glossary in `research.md` §5.1. Additional terms:

| Term | Meaning |
|---|---|
| Owner / Editor | The shop owner or staff with the restricted admin role |
| Administrator | The developer, with full admin rights |
| Visitor | Any person using the public site (consumer or contractor) |
| Placeholder-data phase | The period before the Payload data swap, when the server-rendered app reads bundled placeholder data and orders are a mock that stores nothing. The app runs only on the developer's machine and is not deployed anywhere in this period. |
| Pre-launch environment | Every preview deployment, and production until the go-live action of §2.2; FR-105 applies to it |
| Preview environment | A deployed copy of the app with its own database and storage (NFR-032); always a pre-launch environment |
| Payload phase | The period when the site runs on a server with the database and the admin |
| Domain modules | Cart calculations, order schema, price validation, availability, search normalisation, seed-row mapping (FR-134), price formatting |
| Go-live | The day the Payload site on the production domain (INT-004) first accepts real orders and is open to search engines. Deploys of a pre-launch environment (FR-105, A-13) are not go-live. |
| Request (zahtev) | The cart and the order that a visitor submits. Visitors see it as "zahtev", never as "korpa". It is a non-binding request: the contract is concluded only when the shop and the customer agree by phone or email (BR-020). In this document "cart" and "order" mean this request. |
| Nema na stanju | A switch on each product, set by the Editor. It is the only availability information the site holds: there are no stock quantities. |
| Okvirni iznos | The estimated total of a request: the sum of price times quantity of its lines, rounded to whole RSD (BR-002). The final price is agreed by phone. |

### 1.5 Precedence over earlier decisions
The client call of 2026-12-06 replaces these statements in `CLAUDE.md`, `plans/payload-cms-migration-plan.md` and `plans/ui-redesign-plan.md`, which were updated on that date to match: the stock number and the statuses "Na stanju" and "Malo na stanju" → only the "Nema na stanju" switch (BR-003); reload and decrement of stock → reload of price, unit and availability with no decrement (FR-046, FR-126); "Dodaj u korpu", disabled when out of stock → "Dodaj u zahtev", replaced by "Pozovite za dostupnost" (FR-016, FR-017); `/korpa` → `/zahtev`; low-stock placeholder products → dropped (C-10); a required note → optional (FR-039). Where an older document still differs from this one, this document applies.

## 2. Scope

### 2.1 In scope (this release)
1. Redesign of the public shop: home, category, product, search, cart and order pages, info and legal pages, header, footer, trust bar and promo banner (page map in `CLAUDE.md`).
2. Payload CMS admin at `/admin`: categories (two levels), products, images, orders, site settings, promo banner, info and legal pages, and two roles.
3. Database-backed order requests with server-side validation, and notification of the owner by email and, if Q-26 selects one, by a second channel (FR-127, Should).
4. A one-time seed import of the client's catalogue from an Excel template, run by the developer (FR-134, FR-135); after it, products are maintained by hand in the admin. A CSV export for backup (FR-086, Should). The admin CSV import is Could (FR-082 to FR-084, FR-087).
5. Delivery of the redesign as one server-rendered application on bundled placeholder data (at least 100 products, edge cases included) before the Payload data swap; in this period the app runs only on the developer's machine and is not deployed anywhere (decision 2026-12-08, replaces the static GitHub Pages preview of C2).
6. Vitest unit tests for the domain modules and Playwright end-to-end flows.

### 2.2 MVP cut
The MVP is every requirement with priority **Must** (FR, NFR and BR). In plain words:
- Category, product, search and request pages with šifra, unit, packaging, price per unit with "sa PDV-om", the "Nema na stanju" badge and a quick-add stepper.
- Search and filters that work without diacritics, with URL state.
- A request that is validated on the server, stored with a number and emailed to the shop; it is kept even if the email or the second notification fails, and the visitor sees only a confirmation screen.
- A Serbian admin where the owner manages products, images, the out-of-stock switch, requests, contact data, promo banner and legal texts.
- A one-time seed import of the catalogue from the client's Excel template, with two-level categories and images attached by šifra.
- Company legal data in the footer and the legal pages (kontakt, dostava, reklamacije, privatnost, uslovi kupovine).
- Trust bar, hidden-when-empty promo banner, no ad placeholders.
- WCAG 2.2 AA, 390 px and 1280 px checks, 44 px tap targets, readable contrast.

**Go-live gate** (G-04). Go-live happens when all of the following are true, checked in this order and recorded in a dated checklist:

1. Every Must FR, NFR and BR is met, including NFR-027 (approved budget) and NFR-028 (owner session).
2. The restore drill of NFR-009 is logged.
3. The production domain is live with SPF, DKIM and DMARC (INT-004, Q-03), and NFR-029 passes on the production host, sending through that domain and the email service of C-09.
4. The legal texts are approved in writing by the client (C-08, Q-25), including the decisions on Q-05, Q-06 and Q-08 recorded in this document. A lawyer's review is optional (Dep-2).
5. The client's catalogue is loaded by the seed script (FR-134, Dep-1), and the owner confirms in writing that 20 randomly chosen products show the correct price, unit price (FR-026), unit, packaging and availability.
6. The reset of FR-115 has run after all test orders.
7. With the protection still active and using the pre-launch credentials: NFR-030 passes; the sitemap of FR-103 lists only production-domain URLs; and the automated US-019 scenario "Switch off at go-live" passes against a production build with `PRELAUNCH_PROTECTION=off` (local or CI).

**Go-live action** (after the gate, reversible): set `PRELAUNCH_PROTECTION=off` on production. Within 1 hour check on the production domain: the home page answers 200 without credentials; no public response carries `X-Robots-Tag`; `/robots.txt` references the sitemap; and, among public pages (excluding `/admin`), only those listed in FR-102 carry `noindex`. If a check fails, switch the protection back on and log the failure. The old GitHub Pages URL must return 404 before the gate (C-05).

**Deferral order for Should and Could items** (A-03: they are not in the go-live gate; the plan builds them before go-live only where that does not delay the gate, and the rest follow after go-live. If work must be dropped from this release, drop it in this order, first item first; adapted from UI plan §8): (1) grid/list toggle (FR-010); (2) related products (FR-024) and datasheets (FR-025); (3) gallery thumbnails (FR-023); (4) reduce the Playwright suite to the checks that verify NFR-013, NFR-016 and NFR-019 plus the order flow (NFR-023); (5) the other Should items, starting with the home hero (FR-120), the `/akcije` page (FR-114) and the desktop filter sidebar (FR-121). **Never cut:** the "Nema na stanju" badge with "Pozovite za dostupnost" in place of the add controls, šifra/unit/packaging, quick add from the list, readable contrast, mobile header with search, call and cart, order form validation, server-side checks.

**Size of the Must set (version 0.5, 2026-12-07):** 89 of 133 active functional requirements (67 %) and 21 of 34 active non-functional requirements are Must, after version 0.6 removed FR-136 and added the Must item FR-140 (the review of that version counted 88 of 132 before FR-140). Version 0.5 moved FR-082 to FR-084 from Must to Could, FR-087 from Should to Could and FR-086 from Could to Should, raised FR-085 and FR-109 from Should to Must, and added the Must items FR-134 to FR-139, so the Must set is 5 items larger. The figures below describe version 0.4: **Size of the Must set (after review 3, 2026-12-06):** 84 of 127 active functional requirements (66 %) and 21 of 34 active non-functional requirements are Must. The client call removed the stock logic (FR-018, FR-047, FR-050, FR-092) and the customer email (FR-054), added the Must items FR-126, FR-129 and FR-132, and promoted FR-026 to Must through the Q-08 answer. That is above the 60 % rule of thumb, although the rule is about effort and not about count. Review 1 added Must items for failure handling, the static preview and go-live (FR-105 to FR-108, FR-110 to FR-112, FR-115, FR-116, FR-036) and moved the items below from Must to Should. They are the first candidates for the 14 days after go-live: the sort options beyond name A–Ž and price ascending (FR-007, FR-122), the desktop filter sidebar (FR-012, FR-121), the add-to-cart toast (FR-019), the home promotion grid (FR-057), the home hero (FR-120), the 500-row import time (NFR-007) and the domain-module coverage target (NFR-022). The "Must ≤ 60 % of effort" rule cannot be checked before the plan sizes the work; the plan shall size the Must set first and order the phases so that go-live happens as early as the go-live gate of G-04 allows.

### 2.3 Out of scope / Won't (this release)
- Online payment and delivery-cost calculation (D).
- Contractor price tiers, quantity discounts, wholesale prices, predračun and customer accounts.
- Cyrillic and English versions (the data must stay ready for them, NFR-021).
- Search suggestions and autocomplete; typo-tolerant search.
- Checks of a minimum order quantity or a quantity step: the data model stores both, but the form accepts any positive quantity (BR-008, Q-13).
- Stock counts, stock reservation, stock updates by the owner and any stock check at ordering: the site holds no stock quantity, only the "Nema na stanju" switch (Q-07, Q-09, Q-14, Q-20).
- Any automatic email or message to the customer after ordering: the owner writes to the customer by hand from their own inbox when needed (Q-05, Q-19).
- Price on request ("cena na upit") for products shown to consumers (legal risk, `notes/domain-researcher.md` §1). Every product has a price: the "optional price" idea in the Q-17 answer was dropped on 2026-12-07 (Q-04: the shop sells to consumers too).
- A price history and the 30-day lowest-price rule for discounts: Q-08 decided that there is no previous-price rule; the old price is a plain optional field and the owner is responsible for honest discounts.
- A Brands collection, brand pages and brand logos: the brand is a plain optional text field (FR-076).
- Analytics, advertising and any non-essential cookies.
- Dark-mode redesign or a theme toggle (tokens stay working, D).
- Could items that are not planned unless time remains: editing order lines after the phone confirmation, order export, the admin CSV import and its error report, XLSX import and import preview (FR-082 to FR-084, FR-087, FR-088, FR-089, FR-094, FR-096). The product CSV export (FR-086) is Should.
- Fiscal receipts and e-invoicing (SEF) issued by the website.
- Processes the shop runs outside the website: the complaint log kept for 2 years (ZZP Art. 63), the record of processing and the 72-hour breach procedure (ZZPL Art. 47, 52), the withdrawal form packed with deliveries, and the Art. 27 information on a durable medium (paper or the owner's own email) by delivery at the latest (ZZP Art. 32(2)), because the site sends no email to customers.

### 2.4 Future considerations
- B2B pricing: do not hard-code one price per product; keep the price field extensible to tiers (D).
- A second locale (NFR-021, Q-11).
- Volume tiers, a complaint log in the admin, "made to order / not returnable" flag, a Viber or WhatsApp link on the site, checks of minimum quantity and quantity step, stock counts if the shop later wants them, a custom importer with dry run, Payload 4 upgrade.

## 3. Users, roles and permissions

| Role | Description | Key permissions |
|---|---|---|
| Visitor (anonymous) | Contractor or private buyer using the public shop | Browse, search, use the cart, submit an order. No login. |
| Editor (shop owner or staff) | Non-technical admin user | Products, categories, media, site settings, banner, the title and body of info and legal pages; view orders and change their status; export products (CSV) |
| Administrator (developer) | Full control | Everything the Editor can do, plus users, roles and system settings |

### 3.1 Permission matrix

| Capability | Visitor | Editor | Administrator |
|---|---|---|---|
| Browse catalogue, search, use cart | Yes | Yes | Yes |
| Submit an order | Yes | Yes | Yes |
| Log in to `/admin` | No | Yes | Yes |
| Create, edit, delete products, categories, media | No | Yes | Yes |
| Edit site settings, promo banner, and the text of info and legal pages | No | Yes | Yes |
| Create or delete info and legal pages, or change their URL (slug) | No | No | No (the set and the URLs are fixed by FR-066 and FR-067; a change needs a code change and a new requirement; the seed creates the pages) |
| Export products (CSV); import products (CSV, Could) | No | Yes | Yes |
| View orders | No | Yes | Yes |
| Change order status (including cancel) | No | Yes | Yes |
| Edit any other order field | No | No (internal note only) | Yes |
| Delete an order | No | No | Yes |
| Anonymise an order's personal data | No | Yes | Yes |
| Manage users and roles | No | No | Yes |
| Change system configuration | No | No | Yes |

## 4. Functional requirements

Priorities: Must, Should, Could. "D" in the Source column means the decision is recorded in `CLAUDE.md` or the plans. Strings in quotes are the exact Serbian UI text (Serbian Latin). New IDs added after review 1 (FR-105 onward) sit in the feature tables where they belong; IDs are never renumbered. Removed requirements stay in the tables, struck through. Visitors call the cart and the order a "zahtev" (Q-06): every Serbian string below uses "zahtev" and "Dodaj u zahtev", never "korpa", and the route is `/zahtev`. In the English requirement text, "cart" and "order" mean that request.

### 4.0 Delivery phases

The redesign is one server-rendered Node.js application from the start (decision 2026-12-08; the static GitHub Pages preview and the S/P split of C2 are dropped). First it reads bundled placeholder data and its order submit is a mock that stores nothing, and only the developer runs it (placeholder-data phase); then the data source switches to Payload (Payload phase). Each requirement belongs to the phase(s) in which it must work:

| Phase | Requirements | Notes |
|---|---|---|
| Placeholder-data phase and Payload phase | FR-001 to FR-043, FR-055 to FR-072, FR-100 to FR-104, FR-106, FR-107, FR-114, FR-120 to FR-122, FR-129 | Lists, search and filters run on the server in both phases; only the data source changes. In the placeholder-data phase the request form of FR-039 to FR-043 and FR-106 works with a mock submit that stores nothing (it can be set to fail, so FR-107 is testable) and the app is never deployed. |
| Phase 0 (handed to the client at the start of Phase 0, RR-01) | FR-135 | The client fills the template while the redesign is built. |
| Payload phase only | FR-044 to FR-054, FR-073 to FR-099, FR-134, FR-137 to FR-141, FR-105, FR-142 to FR-144, FR-108 to FR-113, FR-115 to FR-119, FR-123 to FR-128, FR-130 to FR-133 | Needs the server, the database or the admin. |

### 4.1 Feature: Category browsing and product lists

**Description:** Category pages and the shared list used by categories and search.

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-001 | The system shall provide a page at `/kategorije/[slug]` for each category, showing the category name, the number of products and a short description. | Must | D; research §6.2 |
| FR-002 | When a visitor opens a product list, the system shall show 24 products per page in both grid view and list view. | Must | [ASSUMPTION] changed from UI plan R3 (12 grid, 20 list) so that one URL shows the same products in both views (review #5) |
| FR-003 | The system shall store the current page, sort order, availability filter, price range and brand in the URL query string (`strana`, `sort`, `dostupno`, `cenaOd`, `cenaDo`, and, where FR-008 is built, `brend` holding the keys of the ticked brands (BR-022) separated by commas, for example `brend=ceresit,knauf`), so that opening the URL in a new tab shows the same list. | Must | D |
| FR-004 | When a visitor changes any filter or the sort order, the system shall return the list to page 1. | Must | D (current code keeps the page only in component state, codebase "Conventions" section) |
| FR-005 | The system shall let a visitor hide products flagged "Nema na stanju" from a list with the control "Sakrij nedostupne". | Must | D; Q-23 (availability is the owner's switch, not a stock count); research §6.2 |
| FR-006 | The system shall let a visitor limit a list to a price range in RSD by two number inputs, "Cena od" and "Cena do". | Must | D; WCAG 2.5.7 (domain §4) |
| FR-007 | The system shall sort a list by name A–Ž by default and shall let a visitor sort it by price ascending, using Serbian Latin alphabetical order (č and ć after c, đ after d, š after s, ž after z). | Must | D; review #37 |
| FR-008 | Where at least one product of the current category or search result, after the availability and price filters, has a brand, the system shall show the filter "Brend" with one checkbox per distinct brand (brands are equal when their keys under BR-022 are equal; the label is the most frequent spelling and, on a tie, the first in the order of FR-007), sorted in the order of FR-007. With one or more brands ticked, the list shows the products of any ticked brand, and products without a brand are not shown. A ticked brand that no longer occurs stays shown and ticked. When no product of the list has a brand, the filter is not shown. | Should | research §6.2 (competitor gap); developer decision 2026-12-07: the brand is an optional text field, so the filter is built from the values present. It stays Should because of the wish to launch as soon as possible (A-03). |
| FR-009 | When a visitor activates "Resetuj filtere", the system shall clear all filters and the sort order and return to page 1. | Must | Current-code bug (codebase §8c) |
| FR-010 | Where the grid/list toggle is available, the system shall remember the visitor's choice on that device. | Could | D; weak market support (research §6.2) |
| FR-011 | If a list has no results, then the system shall show "Nema proizvoda koji odgovaraju kriterijumima pretrage.", the "Resetuj filtere" control and the shop's phone number as a `tel:` link. | Must | D; research §6.1 |
| FR-012 | The system shall open the filters in a bottom sheet from a "Filteri" button. | Must | D |
| FR-121 | While the viewport is 1024 px or wider, the system shall show the filters in a sidebar instead of the bottom sheet. | Should | D |
| FR-122 | The system shall let a visitor also sort a list by name Ž–A and by price descending. | Should | D |

#### User stories
**US-002 — Browse a category and filter** (Priority: Must; covers FR-001 to FR-007, FR-009, FR-011, FR-012; FR-008, FR-010, FR-121 and FR-122 are Could or Should)
As a contractor, I want to filter and sort a category and share the URL, so that I can find a product fast and send the same view to a colleague.

```gherkin
Scenario: Filter by availability and price and keep it in the URL
  Given a category has 30 products, at least one flagged "Nema na stanju" and at least one priced above 1000 RSD, and I am on page 2
  When I tick "Sakrij nedostupne" and enter "Cena do" 1000
  Then the list returns to page 1
  And the list shows no flagged product and no product priced above 1000 RSD
  And the URL contains dostupno=1 and cenaDo=1000
  And opening that URL in a new tab shows the same products

Scenario: No results
  Given I filter a category with 30 products so that no product matches
  When the list is empty
  Then I see "Nema proizvoda koji odgovaraju kriterijumima pretrage."
  And I see "Resetuj filtere" and the shop's phone number as a call link
  And activating "Resetuj filtere" shows all 30 products again in the default order, 24 on page 1 and 6 on page 2, and the URL contains none of strana, sort, dostupno, cenaOd, cenaDo

Scenario: Filters on a phone
  Given my viewport is 390 px wide
  When I tap "Filteri"
  Then the filters open in a bottom sheet that I can close with the keyboard Escape key

Scenario: Page size
  Given a category has 30 products
  When I open it in grid view and then in list view
  Then both views show 24 products on page 1 and 6 products on page 2

Scenario: Default and price sort
  Given a category with "Čelični čekić", "Cement", "Šrafovi"
  When I open it
  Then the order is "Cement", "Čelični čekić", "Šrafovi"
  And choosing price ascending orders the products from the lowest price to the highest

Scenario: Filter by brand
  Given "Lepkovi" has 3 products with brand "Ceresit", 1 with "ceresit", 2 with "Knauf" and 2 with no brand
  When I open the filter "Brend"
  Then I see "Ceresit" and "Knauf" in that order
  When I tick "Ceresit"
  Then the list shows 4 products, the URL contains brend=ceresit and the list is on page 1
  When I also tick "Knauf"
  Then the list shows 6 products and none without a brand
```

### 4.2 Feature: Product card and list row

**Description:** The most important component: everything needed to decide and order from the list.

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-013 | The system shall show on each product card and list row: the image, the name (at most 2 lines), the brand (when it is filled in), the šifra, the unit and packaging, the price per unit with the unit (for example "850 RSD / kom"), and, only for a product flagged "Nema na stanju", the badge "Nema na stanju". | Must | D; Q-23; research §6.1 |
| FR-014 | If a product has no image, then the system shall show a neutral placeholder with the category icon. | Must | D |
| FR-015 | Where a product has an old price greater than its price, the system shall show an "Akcija" badge and the old price struck through. | Must | D; Q-08: no previous-price rule, so no price history is kept (§2.3) |
| FR-016 | The system shall provide on each card and row a quantity field with "−" and "+" buttons and a "Dodaj u zahtev" button that work without opening the product page. The field starts at 1, or at the quantity step when the step is greater than 1. "+" adds the step (1 if there is none) and "−" subtracts it, rounded to 2 decimals; "−" is disabled while the value minus the step would be 0 or less. A typed value is accepted under BR-008 even when it is below the step or not a multiple of it. | Must | D (priority per the project decision; the market agent rated it a differentiator) |
| FR-017 | While a product is flagged "Nema na stanju", the system shall show the badge "Nema na stanju" on its card, list row and product page, shall replace the stepper and "Dodaj u zahtev" with the text "Pozovite za dostupnost" and the shop's phone number as a `tel:` link, and shall keep the product visible and searchable. | Must | D; Q-23 |
| ~~FR-018~~ | (Removed 2026-12-06: the site holds no stock quantity, so there is no cap; Q-07, Q-14.) | — | — |
| FR-019 | When a visitor adds an item to the cart, the system shall show a toast with the product name, quantity and unit, and shall update the cart count in the header, without opening the cart drawer. | Should | [ASSUMPTION] UI plan decision 4 (recommended, unconfirmed) |
| FR-020 | The system shall make the product name and the image of each card and row a link to the product page. | Must | D |

#### User stories
**US-003 — Scan list cards and add quickly** (Priority: Must; covers FR-013 to FR-020)
As a contractor on a phone, I want unit, packaging and price visible on the card with a quantity stepper, so that I can order without opening each product.

```gherkin
Scenario: Quick add from the list
  Given the card "Portland cement 25 kg", šifra "CEM-001", "vreća 25 kg", "850 RSD / kom"
  When I set the quantity to 10 and tap "Dodaj u zahtev"
  Then a toast shows "Portland cement 25 kg" with 10 kom
  And the count in the header increases by 1
  And the cart drawer stays closed

Scenario: Adding the same product twice
  Given the cart holds 10 kom "Portland cement 25 kg"
  When I add 5 more
  Then the line shows 15 kom and the header count stays 1

Scenario: Product flagged out of stock
  Given the owner has switched on "Nema na stanju" for a product
  When I view its card
  Then I see the badge "Nema na stanju"
  And there is no quantity stepper and no "Dodaj u zahtev"
  And I see "Pozovite za dostupnost" with the shop's phone as a call link
  And the product still appears in search results

Scenario: Available product shows no availability label
  Given a product that is not flagged
  When I view its card
  Then no availability badge is shown

Scenario: Decimal quantity
  Given the product "Keramičke pločice 30×60" costs 1251 RSD per m²
  When I type "2,5" or "2.5" as the quantity
  Then the line shows "2,5 m²" and the line total "3.128 RSD"

Scenario: Ambiguous or invalid quantity
  When I type "1.200", "0" or "abc" as the quantity
  Then I see "Unesite količinu veću od 0, sa najviše 2 decimale (npr. 2,5 ili 1200)."
  And the quantity stays unchanged

Scenario: On promotion
  Given "Lepak za pločice" costs 900 RSD and its old price is 1100 RSD
  When its card is shown
  Then I see the "Akcija" badge and "1.100 RSD" struck through

Scenario: Open the product page from the card
  When I tap the product name or the image on a card
  Then the product page of that product opens

Scenario: Product without a photo
  Given a product with no images
  When its card is shown
  Then a neutral placeholder with the category icon is shown instead of the photo
```

### 4.3 Feature: Product page

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-021 | The system shall provide a page at `/proizvodi/[slug]` showing breadcrumbs (category, and subcategory where there is one), the image gallery, the name, the brand (when it is filled in), the šifra, the price per unit, the packaging, the badge "Nema na stanju" where the product is flagged, the quantity stepper with "Dodaj u zahtev" (or "Pozovite za dostupnost" under FR-017), the description and a specification table. | Must | D |
| FR-022 | The system shall show next to every displayed price the text "cena sa PDV-om". | Must | research §5.3 (Zakon o trgovini Art. 35); competitor gap |
| FR-023 | Where a product has more than one image, the system shall show thumbnails that change the main image. | Should | D; cut list |
| FR-024 | Where the category has other products, the system shall show up to 4 related products from the same category, excluding the current product. | Could | D; cut list |
| FR-025 | Where a product has an attached datasheet file, the system shall show a download link. | Could | research §6.2 (Gradim, Merkur) |
| FR-026 | Where a product's unit is kom or pak and it has a package quantity with a package quantity unit (kg, l, m, m² or m³), the system shall show next to its price, on the card, the list row and the product page, the price per 1 package quantity unit, calculated as price ÷ package quantity, rounded half up to whole RSD and formatted under BR-018 (for example "60 RSD / kg"); where the unit is kg, l, m or m², the system shall show no second price. | Must | research §5.3 (Zakon o trgovini Art. 35); Q-08 answered 2026-12-06: unit prices are required; [ASSUMPTION] rounding and places shown (Q-28) |

#### User stories
**US-004 — Check everything on the product page** (Priority: Must; covers FR-021, FR-022, FR-023, FR-026; FR-024 and FR-025 are Could)
As a contractor or private buyer, I want full product facts and the final price, so that I can decide and order.

```gherkin
Scenario: Product page contents
  Given the product "Beli cement 25 kg", šifra "CEM-002", price 1200 RSD per kom
  When I open /proizvodi/beli-cement-25kg
  Then I see breadcrumbs, the name, "CEM-002", "1.200 RSD / kom" and "cena sa PDV-om"
  And I see a quantity stepper and "Dodaj u zahtev"
  And I see a specification table

Scenario: Unit price of a prepackaged product
  Given the product "Lepak za pločice 25 kg" costs 1500 RSD per kom with a package quantity of 25 kg
  When I open its product page
  Then I see "1.500 RSD / kom" and "60 RSD / kg"

Scenario: No unit price without a package quantity
  Given the product "Šrafovi 5×50 mm" has the unit kom and no package quantity
  When I open its product page
  Then no second price is shown

Scenario: No second price for a product sold per m²
  Given a product sold per m² with a package quantity of 6 m²
  When I open its product page
  Then only the price per m² is shown
```

### 4.4 Feature: Search

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-027 | The system shall show a search field in the header of every page. | Must | D |
| FR-028 | When a visitor submits a query, the system shall show the results at `/pretraga?q=` with the same list layout, filters, sort and pagination as a category page. | Must | D |
| FR-029 | The system shall split the query into words and list a product when every word occurs (under FR-030) in its name, šifra or brand, in any order and in any of those fields. | Must | research §6.1 |
| FR-030 | The system shall treat letters with and without diacritics as equal and ignore letter case, including č and c, ć and c, š and s, ž and z, and đ with dj and d. | Must | research §7.2 (search); domain §3 |
| FR-031 | If a query has fewer than 2 characters, then the system shall show the message "Unesite najmanje 2 znaka" and no results. | Must | [ASSUMPTION]; market (a 3-character minimum blocks "M8") |
| FR-032 | If a search has no results, then the system shall show links to all categories and the text "Niste našli? Pozovite nas" with the phone number as a `tel:` link. | Should | D (UI plan R6) |

#### User stories
**US-001 — Find a product by search** (Priority: Must; covers FR-027 to FR-032)
As a contractor, I want to search by name, šifra or brand without typing diacritics, so that I find products on a phone keyboard.

```gherkin
Scenario: Search without diacritics
  Given a product named "Čelični čekić 500 g" exists
  When I search for "celicni cekic"
  Then the results include "Čelični čekić 500 g"

Scenario: Search by šifra
  Given a product has šifra "CEM-001"
  When I search for "cem-001"
  Then the results include that product

Scenario: Query too short
  When I submit the query "a"
  Then I see "Unesite najmanje 2 znaka" and no product list

Scenario: No results
  When I search for "xyzzy"
  Then I see category links and "Niste našli? Pozovite nas" with the phone number

Scenario: Search by brand and name
  Given a product named "Lepak za pločice CM 11" with brand "Ceresit"
  When I search for "ceresit cm 11"
  Then the results include that product

Scenario: đ written as dj
  Given a product named "Đubrivo NPK 25 kg" exists
  When I search for "djubrivo"
  Then the results include "Đubrivo NPK 25 kg"
```

### 4.5 Feature: Cart

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-033 | The system shall let a visitor add products, change the quantity of an item under BR-008, and remove items, in the cart drawer and on `/zahtev`. When a visitor adds a product that is already in the cart, the system shall add the new quantity to that line and shall not create a second line. | Must | D; Q-13 answered 2026-12-06 |
| FR-034 | The system shall show for each cart row the name, the brand (when it is filled in), šifra, unit, packaging, quantity stepper, line total and a remove action, and shall show the running "Okvirni iznos" (BR-002) at all times. | Must | D |
| FR-035 | The system shall keep the cart contents in the visitor's browser for 30 days, so that reloading the page does not empty the cart. | Must | [ASSUMPTION] UI plan decision 3 (recommended, unconfirmed) |
| FR-036 | When the cart or `/zahtev` is opened, the system shall show the current name and brand of each item and check it against the current product data: if the price changed, it shall use the new price in the line total and the "Okvirni iznos" and show "Cena proizvoda [naziv] je promenjena na [cena]."; if the product is flagged "Nema na stanju", it shall mark the item "Nema na stanju"; if the product is in "Nacrt" or deleted, it shall mark the item "Proizvod više nije dostupan". Marked items are left out of the "Okvirni iznos". | Must | D (Payload plan Phase 6); review #15 |
| FR-037 | The system shall show in the header on every page the number of lines in the cart (distinct products, a whole number, whatever their quantities) and shall open the cart drawer from the header cart control, whose visible label is "Zahtev". | Must | D |
| FR-038 | When a visitor activates "Isprazni zahtev", the system shall remove all items from the cart. | Should | Existing behaviour (codebase §3) |

#### User stories
**US-005 — Manage the cart** (Priority: Must; covers FR-033 to FR-038)
As a contractor, I want a cart that survives a page reload and shows exact totals, so that I do not lose my selection on site.

```gherkin
Scenario: Cart survives a reload
  Given I added 10 "Portland cement 25 kg" at 850 RSD each
  When I reload the page
  Then the cart still contains 10 "Portland cement 25 kg" with the "Okvirni iznos" "8.500 RSD"

Scenario: Price changed since the item was added
  Given my cart holds an item priced 850 RSD and the shop has since changed the price to 900 RSD
  When I open the cart
  Then I see a message naming that item and the new price "900 RSD"

Scenario: Remove an item
  Given the cart holds two products
  When I remove one
  Then the total is recalculated from the remaining product only

Scenario: Product no longer available
  Given my cart holds a product that the shop has since set to "Nacrt" or deleted
  When I open the cart
  Then the item is marked "Proizvod više nije dostupan" and is not included in the total

Scenario: Product flagged out of stock since I added it
  Given my cart holds a product that the owner has since flagged "Nema na stanju"
  When I open the cart
  Then the item is marked "Nema na stanju" and is not included in the total
```

### 4.6 Feature: Order submission

**Description:** The request form on `/zahtev`, validated on client and server, stored in the database, and reported to the owner. The request is non-binding (BR-020).

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-039 | The system shall provide on `/zahtev` a request form with the required fields "Ime i prezime", "Telefon" and, unless FR-040 applies, "Adresa dostave", and the optional fields "Email" and "Napomena". | Must | D; Q-05 answered 2026-12-06: phone required, email optional |
| FR-040 | Where pickup is switched on in the site settings, the system shall offer the choice "Dostava" or "Preuzimanje u radnji" (default "Dostava") and shall not require "Adresa dostave" when "Preuzimanje u radnji" is chosen. | Should | Q-27 answered 2026-12-07: the shop offers pickup and a pickup customer need not give an address (the trust bar of D, the delivery and pickup page of Q-15) |
| FR-041 | When a visitor ticks "Poručujem kao firmu", the system shall show the required fields "Naziv firme" and "PIB". | Should | D (B2B-ready) |
| FR-042 | The system shall validate the order form with the same rules on the client and on the server and shall show a Serbian message next to each invalid field. | Must | D |
| FR-043 | The system shall normalise a Serbian phone number written as 0 followed by 8 to 10 digits, or with the prefix +381 or 00381 and no leading 0, ignoring spaces and the characters "/", "-" and ".", to the form +381 followed by the digits. | Must | [ASSUMPTION] A-10; domain §3; review #8 |
| FR-044 | If the hidden honeypot field of the order form is filled, then the system shall discard the order without storing it and show the normal confirmation screen without an order number. | Must | D |
| FR-045 | If the same IP address submits more than 5 orders within 10 minutes, then the system shall reject further orders for that period with a Serbian message. | Must | D; [ASSUMPTION] A-09 |
| FR-046 | When an order is submitted, the system shall reload the price, unit and availability of every line from the database and shall calculate the "Okvirni iznos" itself, ignoring any price sent by the browser. | Must | D |
| ~~FR-047~~ | (Removed 2026-12-06: there is no stock check; replaced by FR-126.) | — | — |
| ~~FR-048~~ | (Removed 2026-12-06: the request is non-binding and the total is an estimate, so the visitor need not confirm a price change; the cart still reports it under FR-036; BR-020.) | — | — |
| FR-049 | When an order passes validation, the system shall store it with a number of the form `PG-YYYY-NNNNNN`, the customer data, a timestamp, the status "Nova", and for each line the name, brand (empty if none), packaging, šifra, unit, unit price and quantity as they were at that moment. | Must | D; BR-005, BR-015 |
| ~~FR-050~~ | (Removed 2026-12-06: there is no stock to reduce; Q-07.) | — | — |
| FR-051 | When an order is stored, the system shall show a confirmation screen with the order number, the lines (each with name, brand when filled in, šifra, quantity with unit and line total), the "Okvirni iznos" and the text "Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci.", shall empty the cart, and shall send no email to the visitor (Q-05). | Must | D |
| FR-052 | When an order is stored, the system shall send to the order-notification address set in the site settings an email with the subject "Novi zahtev [broj]" containing: the order number; the date and time (Europe/Belgrade); the name; the phone as a `tel:` link; the delivery address or "Preuzimanje u radnji"; the email, company name and PIB if entered; the note; for each line the šifra, name, brand (if any), quantity with unit (BR-021), packaging, unit price and line total; the "Okvirni iznos"; and a link to the order in the admin. | Must | D |
| FR-053 | If the email service does not accept the notification email, then the system shall keep the order, log the error, and mark the order "Email nije poslat" in the admin order list until a later attempt (FR-113, FR-125) is accepted, which removes the mark. | Must | research §7.2 (email) |
| ~~FR-054~~ | (Removed 2026-12-06: the visitor gets only the confirmation screen and no email; the owner writes to the customer by hand when needed; Q-05, Q-19.) | — | — |
| FR-055 | The system shall show on `/zahtev` the cart lines, the "Okvirni iznos", the payment methods, the delivery or pickup terms and costs from the site settings (default text: "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu."), the payment methods (default text: "Plaćanje pouzećem ili uplatom na račun.", Q-10), the text "Cene su sa PDV-om" (for consumers and companies alike, Q-04), and, next to the submit button, links to "Uslovi kupovine" and "Politika privatnosti". In the placeholder-data phase the settings come from the placeholder settings file. | Must | domain §2 (ZZP Art. 12, 32; ZET Art. 12); review #26 |
| FR-106 | The system shall label the submit button "Pošalji zahtev za porudžbinu" and show directly above it the note "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku.", both read from the site settings with these defaults. | Must | Q-06 answered 2026-12-06 |
| FR-107 | If the order cannot be stored, then the system shall keep the cart and the form data and show "Zahtev nije poslat. Pokušajte ponovo ili nas pozovite." with the phone as a `tel:` link. | Must | review #11 |
| FR-108 | If the order form is submitted more than once within 60 seconds with the same cart and customer data, then the system shall store only one order. | Must | review #11 |
| FR-113 | When an order email fails, the system shall retry it at least 3 times within 15 minutes. | Should | review #10 |
| FR-125 | While an order is marked "Email nije poslat" or "Obaveštenje nije poslato", the system shall offer the Editor the action "Pošalji email ponovo" or "Pošalji obaveštenje ponovo" on that order. | Should | review #10 |
| FR-117 | The system shall store with each order the version of "Uslovi kupovine" that was shown when the order was submitted. | Should | domain §2 ("So what"); review (missing) |
| FR-118 | Where the visitor has ordered before on the same device, the system shall prefill the order form with the previous name, phone, address and email. | Could | WCAG 3.3.7 (domain §4); review (missing) |
| FR-119 | Where the visitor entered an email address, the system shall set it as the Reply-To of the shop's notification email. | Should | review (missing); Q-05 (the owner emails the customer by hand when the customer does not answer the phone) |
| FR-126 | If, when a request is submitted, any line refers to a product that is flagged "Nema na stanju", in "Nacrt" or deleted, then the system shall store no order, keep the cart and the form data, mark those items as in FR-036 and show "Neki proizvodi više nisu dostupni. Uklonite ih i pošaljite zahtev ponovo." | Must | Q-23 (replaces FR-047) |
| FR-127 | Where the second notification is switched on (FR-131), the system shall, when an order is stored, send the owner through the channel of INT-007 the message "PREGMAT: novi zahtev [broj], stavki: [n], okvirno [iznos]. [link]", with no customer personal data (name, phone, address, email, note, company name, PIB); if the provider rejects the message or reports it as failed, the system shall retry under FR-113 and mark the order "Obaveštenje nije poslato" until an attempt succeeds. | Should | Q-22 (the client asked for email and Viber); [ASSUMPTION, not legally checked] a minimal message reduces the data the provider receives, and whether `/privatnost` must still name the provider is for the client's approval (Dep-2); `notes/tech-researcher-notifications.md`; the channel is Telegram (Q-26, 2026-12-07); Telegram is the controller and sits outside the EEA, so `/privatnost` names it as a recipient of the message (FR-071), although the message holds no customer data |
| FR-130 | While the cart holds an item marked under FR-036, the system shall disable the submit button and show "Uklonite označene proizvode da biste poslali zahtev." | Should | review 3 (2026-12-06) |
| FR-131 | Where FR-127 is built, the system shall let the Editor switch the second notification on or off and connect its Telegram recipient ("Obaveštenje na Telegram"; a link "Poveži Telegram" opens the bot, and when the owner presses Start the system stores that chat and shows "Telegram povezan"; the action "Pošalji probnu poruku" sends a test message); while it is off or has no recipient, the system shall send no second message, set no "Obaveštenje nije poslato" mark, and show on the admin first page "Obaveštenje na Telegram je isključeno". | Should | Q-22; Q-26 answered 2026-12-07: Telegram; review 3 |
| FR-132 | While the order-notification address in the site settings is empty, the system shall show on the admin first page "Adresa za obaveštenja o zahtevima nije uneta" and shall mark each new order "Email nije poslat". | Must | Q-22 (a stored order must never go unnoticed); review 3 |
| FR-133 | The system shall offer on the confirmation screen the action "Odštampaj ili sačuvaj zahtev", which prints the order number, the lines (with the same fields as the confirmation screen) and the "Okvirni iznos". | Could | Q-05 (the visitor receives no email); review 3 |

#### User stories
**US-006 — Fill in and submit the order form** (Priority: Must; covers FR-039 to FR-045, FR-055, FR-106 to FR-108; FR-040, FR-041 are Should)
As a contractor, I want a short form with clear errors, so that I can send the order from my phone.

```gherkin
Scenario: Valid order form
  Given my cart holds 2 products
  When I enter "Marko Marković", "064 123 4567" and "Industrijska zona bb, Beograd" and submit
  Then the order is accepted and the stored phone number is "+381641234567"

Scenario: Email is optional
  Given my cart holds 1 product
  When I submit the form with a name, a phone and an address but no email
  Then the request is accepted

Scenario: Missing required fields
  When I submit the form with an empty "Ime i prezime"
  Then I see a Serbian error next to "Ime i prezime"
  And no order is stored

Scenario: Company order
  When I tick "Poručujem kao firmu" and enter the PIB "12345"
  Then I see an error that the PIB must have 9 digits

Scenario: Bot submission
  Given the hidden field of the form contains text
  When the form is submitted
  Then no order is stored

Scenario: Too many orders from one IP
  Given 5 orders were submitted from my IP in the last 10 minutes
  When I submit another
  Then I see a Serbian message that I must wait, and no order is stored

Scenario: Phone formats
  When I enter "021/123-456", "+381 64 123 4567" or "00381641234567" as the phone
  Then the form accepts each and stores "+38121123456", "+381641234567" and "+381641234567"

Scenario: Information next to the submit button
  When I open /zahtev with items in the cart
  Then I see the lines, the "Okvirni iznos", the payment methods, the delivery or pickup terms, "Cene su sa PDV-om" and links to "Uslovi kupovine" and "Politika privatnosti" next to the submit button
  And directly above the button I see "Ovo je neobavezujući zahtev. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci. Ništa se ne plaća u ovom koraku."
  And the button text is "Pošalji zahtev za porudžbinu"

Scenario: Submit fails
  Given the server cannot store the order
  When I submit the form
  Then I see "Zahtev nije poslat. Pokušajte ponovo ili nas pozovite." with the phone as a call link
  And my cart and form data are still there

Scenario: Double tap
  When I tap the submit button twice within 2 seconds
  Then exactly one order is stored
```

**US-007 — The order is checked on the server** (Priority: Must; covers FR-046, FR-126)
As the shop owner, I want prices and availability rechecked on the server, so that nobody sends a request at a wrong price or for a product I cannot supply.

```gherkin
Scenario: Tampered price
  Given a product costs 850 RSD in the database
  When an order arrives claiming 1 RSD for it
  Then the stored line price is 850 RSD and the total uses 850 RSD

Scenario: Product flagged out of stock before I submit
  Given my cart holds a product that the owner flagged "Nema na stanju" after I added it
  When I submit the request
  Then no order is stored
  And I see which product cannot be requested

Scenario: Price changed since I added the product
  Given the cart shows 850 RSD and the database price is now 900 RSD
  When I submit
  Then the request is stored with the line price 900 RSD
  And the "Okvirni iznos" uses 900 RSD
```

**US-008 — The order is stored and the shop is notified** (Priority: Must; covers FR-049, FR-051 to FR-053; FR-127 is Should)
As the shop owner, I want every request saved and reported to me, so that I can call the customer.

```gherkin
Scenario: Successful order
  Given a valid order for 2 products
  When it is submitted
  Then the visitor sees the order number "PG-2026-000001" and "Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci."
  And the cart is empty
  And the shop's notification address receives an email with the subject "Novi zahtev PG-2026-000001" showing the customer data, each line with its quantity and unit (for example "2,5 m²") and the "Okvirni iznos"

Scenario: Email provider down
  Given the email service is unavailable
  When a valid order is submitted
  Then the visitor still sees the confirmation
  And the order appears in the admin marked "Email nije poslat"

Scenario: Customer gave an email
  Given the visitor entered "kupac@example.com"
  When the order is stored
  Then no email is sent to that address
  And the shop's notification email shows "kupac@example.com" so that the owner can write to the customer

Scenario: Second channel fails
  Given the second notification channel is unavailable
  When a valid order is submitted
  Then the visitor still sees the confirmation
  And the order appears in the admin marked "Obaveštenje nije poslato"
```

### 4.7 Feature: Home page and site-wide elements

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-056 | The system shall show on the home page a grid of all categories, without a carousel. | Must | D |
| FR-057 | The system shall show on the home page up to 8 products on promotion (old price greater than price), ordered by the largest discount, with a link to `/akcije`. | Should | D; review #6 |
| FR-058 | The system shall show, directly below the header on every page, a trust bar with 3 to 4 items of at most 40 characters each from the site settings, and shall hide the bar while fewer than 3 items are set. | Must | D; review #40 |
| FR-059 | While no promo banner is active, the system shall render nothing in the banner position; while a banner is active and its end date has not passed, the system shall show it with its title, text, image and link. | Must | D |
| FR-060 | The system shall keep the header visible while the visitor scrolls, with the "PREGMAT" wordmark, the search field, a call button (`tel:`) and the cart control. | Must | D |
| FR-061 | The system shall provide category navigation in the header, as a menu on desktop and a menu sheet on mobile. | Must | D |
| FR-062 | The system shall show in the footer of every page the company name, address of the seat and of the shop, matični broj, PIB, phone, email, working hours and links to the legal and info pages. | Must | domain §2 (Zakon o trgovini Art. 32; ZET Art. 6) |
| FR-063 | The system shall contain no third-party advertising and no "Reklamni prostor" block. | Must | D |
| FR-064 | If a visitor opens an address that does not exist, then the system shall show a Serbian "not found" page with a search field and category links. | Should | D (UI plan R8) |
| FR-065 | The system shall show on the home page a contact strip with the phone number, email and working hours. | Should | D (UI plan R5) |
| FR-114 | The system shall provide a page at `/akcije` listing all products on promotion with the same layout, filters, sort and pagination as a category page. | Should | review #6 |
| FR-120 | The system shall show on the home page a compact hero with a headline and a subheadline that the Editor can edit, the search field and the call button. | Should | D (UI plan R5); review #41 |

#### User stories
**US-009 — Reach the shop and navigate from any page** (Priority: Must; covers FR-058, FR-060 to FR-063, FR-064)
As a contractor on site, I want search, cart and a call button always within reach, so that I can phone the shop instead when I am stuck.

```gherkin
Scenario: Sticky header on a phone
  Given I am on a category page at 390 px width
  When I scroll to the bottom
  Then the header with the search field, the call button and the cart count is still visible

Scenario: Call the shop
  When I tap the call button
  Then my phone starts a call to the shop's number from the site settings

Scenario: Company data in the footer
  When I open any page and scroll to the footer
  Then I see the company name, matični broj, PIB, address, phone, email and working hours

Scenario: Trust bar
  Given the site settings hold 4 trust-bar items
  When I open any page
  Then the 4 items are shown directly below the header
  And with only 2 items set the bar is not shown

Scenario: Category navigation
  When I open the menu on a phone or look at the header on a desktop
  Then I see all categories and each one opens its category page

Scenario: No advertising
  When I open any page
  Then there is no "Reklamni prostor" block and no third-party ad

Scenario: Unknown address
  Given the slug "ne-postoji" matches no product
  When I open /proizvodi/ne-postoji
  Then I see the Serbian "not found" page with a search field and category links
```

**US-010 — Home page** (Priority: Must; covers FR-056, FR-059, FR-063; FR-057, FR-065, FR-114 and FR-120 are Should)
As a visitor, I want the home page to show categories and current promotions, so that I can start shopping.

```gherkin
Scenario: No active promotion
  Given no promo banner is active
  When I open the home page
  Then no banner or empty box is shown

Scenario: Expired promotion
  Given a banner whose end date was yesterday
  When I open the home page
  Then the banner is not shown

Scenario: Categories and promotions
  Given 12 categories and 10 products on promotion
  When I open the home page
  Then I see all 12 categories in a grid
  And I see the 8 promoted products with the largest discounts and a link to /akcije
```

### 4.8 Feature: Info and legal pages

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-066 | The system shall provide the pages `/kontakt`, `/dostava`, `/reklamacije`, `/privatnost` and `/uslovi-kupovine`, each with a unique title and one h1. | Must | D; domain §2 |
| FR-067 | The system shall provide the page `/o-nama`. | Should | D |
| FR-068 | The system shall show on `/kontakt` the address, the phone as a `tel:` link, the email as a `mailto:` link, the working hours, a link "Otvori u Google mapama" and a control "Prikaži mapu" that loads the embedded map only when it is activated. | Must | D; review #14 (the map sets third-party cookies) |
| FR-069 | The system shall state on `/reklamacije` where and how complaints are accepted, the 8-day reply deadline and the 15-day resolution deadline. | Must | domain §2 (ZZP Art. 63); Q-16 |
| FR-070 | The system shall state on `/uslovi-kupovine` how a request is made, that it is non-binding, that the contract is concluded only when the shop and the customer agree on price, quantity and delivery by phone or email (BR-020), that prices include PDV, the payment methods, the delivery terms, the 14-day right of withdrawal with its exceptions, and the out-of-court dispute body. | Must | domain §2 (ZZP Art. 12, 27); Q-06 answered 2026-12-06; Q-16 |
| FR-071 | The system shall state on `/privatnost` who processes the data, for what purpose, on what legal basis, which providers receive it (hosting, database, file storage, email, and Telegram where FR-127 is built) and the country where each one stores it (C-04), for how long it is kept, and the data subject's rights including the right to complain to the Poverenik. | Must | domain §2 (ZZPL Art. 23) |
| FR-072 | Where the shop supplies a withdrawal form file, the system shall offer it for download on `/uslovi-kupovine`. | Should | domain §2 (ZZP Art. 29) |
| FR-129 | The system shall state on `/dostava` the delivery area, whether pickup in the shop is possible, the delivery prices or the words "po dogovoru", and that delivery and its cost are agreed by phone for each order, using text that the owner supplies. | Must | Q-15 answered 2026-12-06; domain §2 (ZZP information before the contract) |

#### User stories
**US-011 — Read the info and legal pages** (Priority: Must; covers FR-066 to FR-072, FR-129)
As a private buyer, I want delivery, complaint and privacy information, so that I trust the shop before ordering.

```gherkin
Scenario: Legal pages exist
  When I open /kontakt, /dostava, /reklamacije, /privatnost and /uslovi-kupovine
  Then each page loads with a unique title and one h1

Scenario: Click-to-call and map
  When I open /kontakt
  Then the phone number is a call link
  And no map is requested until I activate "Prikaži mapu"
  And after I activate it the map is shown

Scenario: Delivery information
  When I open /dostava
  Then I see the delivery area, whether pickup is possible, and the delivery prices or "po dogovoru"
  And I see that delivery and its cost are agreed by phone for each order

Scenario: Owner updates a legal text
  Given the owner edits the text of /reklamacije in the admin
  When the owner saves
  Then the public page shows the new text
```

### 4.9 Feature: Admin — categories, products and images

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-073 | The system shall provide an admin at `/admin` in Serbian Latin, which Editors and Administrators enter with email and password. | Must | D; research §7.2 (admin) |
| FR-074 | The system shall give the Editor role access only to products, categories, media, site settings, the promo banner, the title and body of info and legal pages (FR-099, FR-141), orders (view and change status) and the product export (and the product import, where FR-082 is built). | Must | D |
| FR-075 | The system shall let the Editor create, edit and delete categories with the fields name, slug, optional parent category (FR-137), optional image, icon, short description and sort order, each with a Serbian label and help text. | Must | D; Q-17 answered 2026-12-07 |
| FR-076 | The system shall let the Editor create, edit and delete products with these fields, each with a Serbian label and help text: **šifra** (required, unique regardless of letter case, BR-011; assigned by the client, for example a category prefix and a number such as `LEP-001`; never reused and not changed after go-live, because images and stored orders refer to it); **name** (required; the name may include the model or size, which is optional; the brand and packaging have their own fields); **slug** (FR-110); **category** (required, a category or subcategory, FR-137); **brand** (optional text with the brand name, for example "Ceresit"; shown on cards, list rows, cart rows and the product page when it is filled in; BR-022; help text "Opciono. Upišite brend uvek istim nazivom (npr. Ceresit), bez zareza."); **unit** (required: kom, kg, m², m, l, pak; the unit the price applies to); **packaging** (optional text, for example "džak 25 kg"); **package quantity** (number, optional) with its **unit** (kg, l, m, m² or m³, optional) (FR-026); **price** (required, whole RSD including PDV, BR-001); **old price** (optional, whole RSD, FR-015); the switch **"Nema na stanju"** (off by default); **description** (optional, rich text); **specification rows** (optional label and value pairs, for example "Potrošnja" and "4 kg/m²"); **images** (0 to 8, ordered, the first is the main image, FR-079; at least 1 is expected, and a product with none shows the placeholder of FR-014); **barcode (EAN)** (optional text); **minimum quantity** and **quantity step** (numbers, optional); an **SEO title** and **SEO description** (optional); and the **draft or published** state (FR-109). The system shall store no stock quantity. The minimum quantity and the step are not shown or enforced on the site in this release (Q-28, BR-008); the admin shows the minimum quantity with the help text "Za sada se ne prikazuje na sajtu." | Must | D; domain §1; Q-11, Q-13 and Q-23 answered 2026-12-06; Q-17 answered 2026-12-07 (the price stays required, the old price follows Q-08). The šifra help text: "Ne menjajte šifru posle objave; slike i zahtevi se vezuju za nju." The name help text: "Naziv proizvoda; model ili veličina su opcioni. Brend i pakovanje unesite u posebna polja." The price help text: "Cena po jedinici mere, sa PDV-om. Obavezna je." |
| FR-077 | If an Editor saves a product whose šifra already exists, then the system shall reject the save with a Serbian message naming the existing product. | Must | D; BR-011 |
| FR-078 | The system shall show the "Nema na stanju" switch in the admin product list and let the Editor change it there without opening the product. | Should | D; Q-23 |
| FR-079 | When an Editor uploads an image, the system shall accept files up to 10 MB, generate resized WebP versions for thumbnails, cards and the gallery, keep the original, and show the hint "preporučeno najmanje 1200 px na dužoj strani, beli ili neutralni fon" next to the upload field. | Must | D; [ASSUMPTION] A-11; Q-17 answered 2026-12-07 (sources: the client's own photos, or manufacturer images used with permission, never images copied from other shops' websites) |
| FR-080 | The system shall hide technical fields and collections from the Editor role. | Must | D |
| FR-081 | When an Editor deletes a product, the system shall leave all stored orders unchanged. | Must | BR-015 |
| FR-109 | The system shall let the Editor set a product to "Nacrt" or "Objavljen" (new products default to "Objavljen"), and shall omit a "Nacrt" product from every public page, from search, from the sitemap and from public data endpoints. When the Editor saves a product that is "Objavljen", the change is public on save, with no separate publish step. | Must | review #17; Q-17 answered 2026-12-07 (draft and publish replace the earlier "Aktivan" and "Sakriven" switch, so products can be prepared before they go live) |
| FR-110 | When the Editor saves a category or product without a slug, the system shall create one from the name (for a product, the full name of BR-023, FR-140) in Serbian Latin without diacritics, adding a number if the slug already exists. | Must | review #18 |
| FR-111 | If an Editor deletes a category that still has products or subcategories, then the system shall refuse and state the number of products and subcategories. | Must | review #18; FR-137 |
| FR-112 | The system shall let the Administrator create Editor accounts and reset their passwords. | Must | review #19 |
| FR-123 | When the slug of a category or product changes, the system shall redirect the old URL to the new URL with HTTP 301. | Should | review #18 |
| FR-124 | When an Editor requests a password reset, the system shall email a link that is valid for 1 hour. | Should | review #19 |
| ~~FR-136~~ | (Removed 2026-12-07: the brand is an optional text field on the product, not a collection; developer decision. FR-076 holds the field.) | — | — |
| FR-138 | The system shall show on the category page of a parent category links to its subcategories and the products of the parent and of all its subcategories, and the count of FR-001 shall include them. The home grid (FR-056) shows top-level categories only; the header menu (FR-061) shows top-level categories with their subcategories beneath. A subcategory uses `/kategorije/[slug]` with a slug unique across all categories (BR-011). | Must | Review of 2026-12-07 (public behaviour of FR-137) |
| FR-139 | When a product is saved (in the admin or by the seed script), the system shall set every empty alt text of its images to the product's full name (BR-023) for the main image and to the full name followed by ", slika N" for the others, and shall not overwrite an alt text that is filled in. | Must | Review of 2026-12-07; NFR-015 |
| FR-140 | When the SEO title of a product is empty, the system shall use "[full name] \| PREGMAT" (BR-023) as its page title, and FR-110 shall build a missing product slug from the full name, so that two products with the same name and different brands keep unique titles (FR-100). | Must | Review of 2026-12-07 |
| FR-137 | The system shall allow at most two category levels (a category and its subcategories) and shall refuse a save that would create a third level. A product belongs to exactly one category or subcategory. The system shall show the categories in the order set by the sort order field. | Must | Q-17 answered 2026-12-07 (about 8 to 15 top-level categories for about 500 products; the client defines the list before data entry starts, Dep-1) |

#### User stories
**US-012 — Owner logs in to a safe admin** (Priority: Must; covers FR-073, FR-074, FR-080, FR-112; FR-124 is Should)
As the shop owner, I want a simple Serbian admin with only the tools I need, so that I cannot break the site.

```gherkin
Scenario: Editor login
  Given I have an Editor account
  When I log in at /admin
  Then the interface is in Serbian Latin
  And I see only products, categories, media, site settings, banner, pages and orders

Scenario: Editor cannot reach technical areas
  Given I am logged in as Editor
  When I open the users collection by URL
  Then I am denied access

Scenario: Administrator creates an Editor
  Given I am logged in as Administrator
  When I create an Editor account for the owner's email
  Then the owner can log in with a password that I reset for them
```

**US-013 — Owner manages the catalogue** (Priority: Must; covers FR-075 to FR-079, FR-081, FR-109 to FR-111, FR-137 to FR-140; FR-123 is Should)
As the shop owner, I want to add products with photos and mark a product as out of stock, so that the shop shows the truth.

```gherkin
Scenario: Add a product with a photo
  Given I am logged in as Editor
  When I create a product with šifra "CEM-050", price 900, unit "kom", packaging "vreća 25 kg", one 6 MB photo, and save
  Then the product page shows the product with the photo at the right sizes

Scenario: Mark a product out of stock
  Given the product "CEM-050" is shown with "Dodaj u zahtev"
  When I switch on "Nema na stanju" and save
  Then its card and product page show the badge "Nema na stanju" and "Pozovite za dostupnost" with the shop's phone as a call link
  And there is no "Dodaj u zahtev"
  And a search for "CEM-050" still finds it

Scenario: Duplicate šifra
  Given a product with šifra "CEM-050" exists
  When I save another product with šifra "CEM-050"
  Then the save is rejected with a Serbian message naming the existing product

Scenario: Delete a product that was ordered
  Given order "PG-2026-000001" contains the product "CEM-050"
  When I delete "CEM-050"
  Then order "PG-2026-000001" still shows its lines unchanged

Scenario: Slug is created automatically
  When I save a product named "Čelični čekić 500 g" without a slug
  Then its address is /proizvodi/celicni-cekic-500-g

Scenario: Product without a brand
  Given I am logged in as Editor
  When I save a product with an empty brand
  Then its card, list row, product page and cart row show no brand text and no empty brand line
  And the order email line for it has no brand label

Scenario: Alt text of images
  Given a product "Lepak za pločice CM 11", brand "Ceresit", 2 images without alt text
  When I save it
  Then the alt texts are "Lepak za pločice CM 11 Ceresit" and "Lepak za pločice CM 11 Ceresit, slika 2"

Scenario: Third category level
  Given "Malteri" is a subcategory of "Cement i malteri"
  When I set "Malteri" as the parent of a new category
  Then the save is refused

Scenario: Category with products
  Given the category "Cement i malteri" has 24 products
  When I try to delete it
  Then the deletion is refused and the message states 24 products
```

### 4.10 Feature: First load, export and optional import of products

**Description (version 0.5):** the client has no ERP or other product system, so the catalogue is created from scratch in an Excel template and loaded once by the developer's seed script. After that the owner maintains products by hand in the admin; there is no recurring import or sync. The admin CSV import (FR-082 to FR-084, FR-087) is Could. FR-088 and FR-089 stay Could.

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-082 | When an Editor uploads a CSV file, the system shall create products with a new šifra and update existing products matched by šifra, using the columns `sifra;naziv;kategorija;cena;stara_cena;jedinica;pakovanje;kolicina_pakovanja;jedinica_pakovanja;nema_na_stanju;brend;opis` (header names matched ignoring case and diacritics), where `kategorija` holds the category name matched ignoring case and diacritics, `jedinica` accepts kom, kg, m2 or m², m, l or pak, `nema_na_stanju` accepts da or ne, and `kolicina_pakovanja` accepts a positive number with up to 2 decimals written with a comma or a dot. Minimum quantity and quantity step are not CSV columns in this release. | Could | C3; research §7.2 (import); Q-17 answered 2026-12-07: the data is loaded once by the seed script (FR-134) and then kept by hand, so the admin import is not needed for go-live (was Must). If it is built, its columns follow the product model of FR-076 (add `ean`, and `brend` is stored as plain text). |
| FR-083 | The system shall accept CSV files in UTF-8 or Windows-1250, with a comma or a semicolon as separator, with "." as thousands separator in prices, and with an empty or missing column leaving the existing value unchanged (only the šifra is required for an update). | Could | research §7.2 (Excel in the Serbian locale); review #20; downgraded 2026-12-07 with FR-082 |
| FR-084 | If a CSV row is invalid (missing šifra, price not a whole number, unknown unit, unknown category, a `nema_na_stanju` value other than da or ne, a `kolicina_pakovanja` that is not a positive number, an unknown or missing `jedinica_pakovanja` where `kolicina_pakovanja` is set, or a new šifra without naziv, kategorija, cena or jedinica), then the system shall skip that row, import the other rows, and show a report with the row number and the reason in Serbian. | Could | research §7.2; D; downgraded 2026-12-07 with FR-082 |
| FR-085 | Where an image file is named `<šifra>.jpg`, `<šifra>.png` or `<šifra>.webp` (the first image) or `<šifra>-2.jpg`, `<šifra>-3.jpg` and so on up to `-8` (further images, in that order), the seed script shall attach it to the product with that šifra, with the unnumbered file as the main image. A file whose šifra matches no product is listed in the seed report. | Must | research §7.2 (image convention; file extensions jpg, jpeg, png, webp; šifra match ignores letter case); Q-17 answered 2026-12-07 (now for the seed script; it also applies to the admin import where FR-082 is built) |
| FR-086 | When an Editor requests an export, the system shall produce a CSV with the same columns as the Excel template of FR-135 for all products. | Should | Q-08 answered 2026-12-06: no machine-readable price list is required; Q-17 answered 2026-12-07: the export is a backup of the catalogue (was Could) |
| FR-087 | The system shall let a first-time Editor, after the training in NFR-028, import a 50-row CSV and read the error report within 5 minutes without help. | Could | C3; G-01; review #29; downgraded 2026-12-07 with FR-082 |
| FR-134 | The system shall provide a seed script that the developer runs once on an empty or test database to load the client's catalogue from the filled Excel template (FR-135) and the image files (FR-085): it shall create the categories (at most two levels) that the file names, create the products with every field of FR-076 that the template holds, create no stock quantity, skip each invalid row (missing or duplicate šifra, unknown unit or package unit, a price that is not a whole number, a missing category, a new šifra without name, category, unit or price) and import the other rows, and print a report with the row number and the reason. Categories are created only from the sheet "Kategorije" of FR-135, matched ignoring case and diacritics; a row naming a category that is not on it is skipped and reported, as is any row containing "[PLACEHOLDER". The script runs against the production database after the FR-115 reset (or against the preview database, NFR-032); it does not mark its products as test data, sets each to "Objavljen" and creates slugs under FR-110. A re-run shall create no duplicates, shall update every template column for products matched by šifra (an empty cell in an optional column — brend, pakovanje, količina pakovanja, jedinica pakovanja, stara cena, opis, specifikacija, EAN — clears the field; an empty required cell makes the row invalid; this is deliberately the opposite of FR-083), shall re-use media with the same file name, and shall refuse to run while the database holds any order unless started with an explicit override flag. | Must | Q-17 answered 2026-12-07 (a one-time first load; later changes happen by hand in the admin); replaces the Must role of FR-082 to FR-084 |
| FR-135 | The system shall provide an Excel template (XLSX) for the client, with one row per product and the columns of FR-076 (šifra, naziv, kategorija, podkategorija, brend, jedinica, pakovanje, količina pakovanja, jedinica pakovanja, cena, stara cena, nema na stanju, opis, specifikacija, EAN), a sheet "Kategorije" (kategorija, podkategorija, redosled) that the client fills first, a dropdown list for category read from it and for unit, a free-text optional column "brend", "specifikacija" written as pairs "Naziv: vrednost" separated by "|", a sheet that explains each column in Serbian with one example row marked "[PLACEHOLDER primer", and the image naming rule of FR-085. | Must | Q-17 answered 2026-12-07 (the client fills in a template that we provide); the owner then confirms 20 random products in writing (go-live gate item 5) |
| FR-088 | Where the import preview is available, the system shall show the counts of rows to create, update and reject before any data is changed. | Could | research §7.2 (custom importer) |
| FR-089 | Where XLSX import is available, the system shall accept an XLSX file with the same columns as the CSV. | Could | C3; research §7.2 |

#### User stories
**US-020 — Developer loads the client's catalogue once** (Priority: Must; covers FR-085, FR-134, FR-135)
As the developer, I want to load the filled Excel template and the images in one run and read a report, so that the owner can check the catalogue before go-live.

```gherkin
Scenario: First load
  Given a filled template with 500 rows, 12 categories and images named by šifra
  When I run the seed script
  Then 500 products exist, each with its category, unit and price, and its brand where the row has one
  And the files "LEP-001.jpg" and "LEP-001-2.jpg" are the first and second image of product LEP-001

Scenario: One bad row
  Given row 7 has a price that is empty
  When I run the seed script
  Then the other rows are imported
  And the report names row 7 and says in Serbian that the price is missing

Scenario: Re-run clears a removed brand
  Given LEP-001 was loaded with brand "Ceresit"
  When I empty its "brend" cell and run the seed script again
  Then LEP-001 has no brand

Scenario: Run twice
  When I run the seed script again on the same file
  Then no product is duplicated

Scenario: Unmatched image
  Given a file "XYZ-999.jpg" and no product with that šifra
  When I run the seed script
  Then the report lists the file as unmatched
```

**US-014 — Owner updates prices and availability by CSV** (Priority: Could, downgraded 2026-12-07; covers FR-082 to FR-084, FR-087; FR-088 and FR-089 are Could)
As the shop owner, I want to update many prices and out-of-stock flags from one file, so that I do not edit 500 products by hand.

```gherkin
Scenario: Update by šifra
  Given products CEM-001 (price 850) and CEM-002 (price 1200) exist
  When I import a CSV with CEM-001 at 900, CEM-002 at 1250 and a new šifra CEM-099
  Then CEM-001 costs 900, CEM-002 costs 1250 and CEM-099 exists

Scenario: One bad row
  Given a CSV of 100 rows where row 7 has the price "12,5"
  When I import it
  Then 99 rows are imported
  And the report names row 7 and says in Serbian that the price must be a whole number

Scenario: Excel semicolons
  Given a CSV saved by Excel with ";" separators and the text "Čelični čekić"
  When I import it
  Then the product name is stored as "Čelični čekić"

Scenario: Windows-1250 file
  Given a CSV saved by Excel in Windows-1250 with the name "Šrafovi 5×50 mm" and a price "1.200"
  When I import it
  Then the product name is stored as "Šrafovi 5×50 mm" and the price as 1200

Scenario: Price-only update
  Given a CSV with only the columns šifra and price
  When I import it
  Then the prices change and the names, availability and images of those products stay unchanged

Scenario: Flag a product out of stock by CSV
  Given CEM-001 is not flagged
  When I import a CSV row for CEM-001 with `nema_na_stanju` set to "da"
  Then CEM-001 shows "Nema na stanju"
```

### 4.11 Feature: Admin — orders

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-090 | The system shall show Editors a list of orders, newest first, with the number, date, customer name, phone, "Okvirni iznos", status and the mark "Email nije poslat" and, where FR-127 is built, the mark "Obaveštenje nije poslato", with the orders of status "Nova" highlighted, and an order view with the customer data (including the email address if entered) and the lines, each with its quantity and unit (BR-021) and its line total. | Must | D |
| FR-091 | The system shall let the Editor change an order's status between "Nova", "Potvrđena", "Završena" and "Otkazana" as allowed by BR-006 after a confirmation dialog that names the new status, and edit an internal note. | Must | D; [ASSUMPTION] A-05 |
| ~~FR-092~~ | (Removed 2026-12-06: there is no stock to restore when a request is cancelled; Q-07.) | — | — |
| FR-093 | The system shall let the Editor filter orders by status and by the marks "Email nije poslat" and "Obaveštenje nije poslato", and search them by number or phone. | Should | domain §6 |
| FR-094 | Where order editing is available, the system shall let the Editor change line quantities after the phone confirmation and require a reason. | Could | domain §6 |
| FR-095 | When an Editor requests it, the system shall replace the name, phone, address and email of an order with "Obrisano" and keep the lines and the total. | Should | domain §2 (ZZPL rights) |
| FR-145 | The system shall, once a day, replace the name, phone, address, email, company name, PIB and note of every order that is older than the retention period with "Obrisano" and keep the number, the lines and the total; the retention period is a number of months in the site settings, changeable only by the Administrator, with the default 12. | Should | Q-18 answered 2026-12-08 (12 months, configurable); anonymise instead of delete keeps BR-005 numbering and the totals; the `/privatnost` text states the period (FR-071) |
| FR-096 | Where order export is available, the system shall produce a CSV of orders with their lines. | Could | domain §6 |
| FR-128 | When an Editor opens the admin, the system shall show on the first page the number of orders with the status "Nova" and the number of orders marked "Email nije poslat" or "Obaveštenje nije poslato", each linking to the matching filtered list. | Should | Q-22 (the admin shows new requests and failed notifications clearly) |

#### User stories
**US-015 — Owner processes orders** (Priority: Must; covers FR-090, FR-091, FR-093, FR-095, FR-132; FR-094, FR-096 are Could; FR-128 is Should)
As the shop owner, I want to see new requests and failed notifications, confirm the requests and cancel the ones that fall through, so that no request is lost.

```gherkin
Scenario: See and confirm
  Given a new order "PG-2026-000001" with 10 kom "Portland cement 25 kg"
  When I open the orders list
  Then I see it first with status "Nova" and the customer's phone
  And after I phone the customer and set "Potvrđena" the status changes and the lines stay unchanged

Scenario: Cancel a request
  Given a request with the status "Nova"
  When I set it to "Otkazana"
  Then its status is "Otkazana" and its lines stay unchanged

Scenario: New requests and failed notifications are visible
  Given 2 requests with the status "Nova" and 1 request whose notification failed
  When I log in to the admin
  Then the first page shows 2 new requests and 1 failed notification
  And each number links to the matching list

Scenario: Notification address missing
  Given the order-notification address in the site settings is empty
  When I log in to the admin
  Then the first page shows "Adresa za obaveštenja o zahtevima nije uneta"

Scenario: Editor cannot delete
  Given I am logged in as Editor
  When I look at an order
  Then I have no delete action

Scenario: Customer asks for data removal
  When I request anonymisation of an order
  Then name, phone, address and email show "Obrisano" and the lines and total remain

Scenario: Confirmation dialog
  When I choose the status "Otkazana"
  Then a dialog asks me to confirm "Otkazana" before anything is saved
```

### 4.12 Feature: Admin — site content

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-097 | The system shall let the Editor edit the phone, email, address, working hours, company legal data (name, matični broj, PIB), up to 4 trust-bar items, the payment methods text, the delivery and pickup terms text, the order-button label and the note above it, the order-notification address, whether pickup is offered (FR-040), and the hero headline and subheadline. | Must | D; Q-06 and Q-22 answered 2026-12-06 |
| FR-098 | The system shall let the Editor edit the promo banner with the fields title, text, image, link, active switch and optional end date. | Must | D |
| FR-099 | The system shall let the Editor edit the title and the body of each info and legal page (the pages of FR-066 and, where built, FR-067) in a rich-text editor that offers paragraphs, headings of level 2 and 3, bold, italic, lists and links, and no level-1 heading. | Must | D; domain §2; developer decision 2026-12-08 (v0.7) |
| FR-141 | The system shall not let the Editor create or delete an info or legal page, or change its URL (slug); the admin shall show the Editor no create or delete action for these pages and shall show the slug as read-only. | Must | Developer decision 2026-12-08 (v0.7); split from FR-099 |

#### User stories
**US-016 — Owner edits site content** (Priority: Must; covers FR-097 to FR-099)
As the shop owner, I want to change my phone number, promotions and legal texts myself, so that I do not wait for a developer.

```gherkin
Scenario: Change the phone number
  When I change the phone number in the site settings and save
  Then the call button, the footer and /kontakt show the new number

Scenario: Schedule a banner end
  Given I activate a banner with end date 2027-01-31
  When the date 2027-02-01 arrives
  Then the banner is no longer shown

Scenario: Trust bar
  When I enter 4 trust-bar items and save
  Then the strip shows those 4 items on every page

Scenario: Edit a legal page text
  Given I am logged in as Editor
  When I change the body of /reklamacije and save
  Then /reklamacije shows the new text

Scenario: Editor cannot add, delete or move a page
  Given I am logged in as Editor
  When I open the pages list in the admin
  Then I see no "Kreiraj novo" and no "Obriši" action
  And the slug field of /privatnost is read-only
  And a create, delete or slug-change request sent with my session is refused and the page is unchanged
```

### 4.13 Feature: Search-engine visibility

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-100 | The system shall give every page a unique title, a meta description and one h1. | Must | D |
| FR-101 | The system shall publish on each product page Product and Offer data (with `brand` when the brand is filled in; currency RSD, availability InStock, or OutOfStock when the product is flagged "Nema na stanju") and BreadcrumbList data, and on each category page BreadcrumbList data. | Must | D; domain §5; [ASSUMPTION] a product that is not flagged is reported as InStock |
| FR-102 | The system shall give each category page and each page of a list (`?strana=N`) a canonical link to itself, and shall mark pages with a filter or sort parameter, `/pretraga` and `/zahtev` as `noindex, follow`. | Must | domain §5 (Google pagination guidance) |
| FR-103 | The system shall publish at `/sitemap.xml` the absolute URL of every published category, product and info page, built from the environment's configured site URL; while FR-105 is inactive it shall serve a `/robots.txt` that references that sitemap and blocks no public page (FR-143 applies otherwise); and every page shall declare the language `sr-Latn`. | Must | D; codebase §4 (`lang="en"` today) |
| FR-104 | Where Open Graph data is available, the system shall publish title, description and image for sharing. | Could | D (UI plan R9) |

#### User stories
**US-017 — Be found in Google** (Priority: Must; covers FR-100 to FR-103; FR-104 is Could)
As a person searching for a product, I want the shop's pages to be indexable and described, so that the right page appears in results.

```gherkin
Scenario: Product structured data
  Given the product "Portland cement 25 kg" costs 850 RSD and is not flagged "Nema na stanju"
  When I read the structured data of its page
  Then it has Offer price 850, priceCurrency "RSD" and availability InStock

Scenario: Out of stock stays indexable
  Given a product is flagged "Nema na stanju"
  When I read its structured data
  Then availability is OutOfStock and the page has no noindex

Scenario: Sitemap and robots after go-live
  Given production with the protection off and 1 product in "Nacrt"
  When I read /robots.txt and /sitemap.xml
  Then robots.txt contains "Sitemap: https://<production domain>/sitemap.xml"
  And the sitemap lists every published product URL on the production domain and not the draft product
  And the html element of every page has lang="sr-Latn"

Scenario: Filter variants
  Given a category with 30 products, listed with ?sort=cena-rastuce
  When I read the page head
  Then it has "noindex, follow"
  And page 2 of the same category without filters (?strana=2) has a canonical link to itself and no noindex
```

### 4.14 Feature: Pre-launch protection and go-live

| ID | Requirement (EARS style) | Priority | Source |
|---|---|---|---|
| FR-105 | While the pre-launch protection is active, the system shall answer every HTTP request that lacks valid pre-launch credentials with HTTP 401, a Basic authentication challenge and the body "Sajt je u pripremi.", for every page, `/admin`, `/api/*`, form and Server Action submissions, files and `/sitemap.xml`; only `GET /robots.txt` (FR-143) and `GET /health` (FR-144) are exempt. The protection is active on every deployed environment unless the environment is production and its setting `PRELAUNCH_PROTECTION` has the exact value `off`; a missing, empty or different value keeps it active, and if no credentials (`PRELAUNCH_USER`, `PRELAUNCH_PASSWORD`) are set, every request except those of FR-143 and FR-144 gets 401. | Must | Developer decision 2026-12-08 (replaces the static GitHub Pages preview, review #2 and Q-21 of 2026-12-06); fail-closed default from the v0.8 review; assumption: the admin sits behind the Basic login too (the owner gets two logins) |
| FR-142 | While the pre-launch protection is active, the system shall add `X-Robots-Tag: noindex, nofollow` to every HTTP response, including 401 responses and files, and every page shall carry exactly one `<meta name="robots" content="noindex, nofollow">`, which replaces the value of FR-102. | Must | v0.8 review (split from FR-105) |
| FR-143 | While the pre-launch protection is active, the system shall serve `/robots.txt` without authentication with the content `User-agent: *` and `Disallow: /`. | Must | v0.8 review |
| FR-144 | The system shall answer `GET /health` without authentication with HTTP 200 and a body that holds no product, order, customer or configuration data. | Must | v0.8 review (the uptime probe, INT-006) |
| FR-115 | When the production database is prepared for go-live, the system shall contain no seeded test product, no test order and an order counter that starts at 000001. | Must | review #12, #13 |
| FR-116 | The system shall provide a command that loads the placeholder catalogue of C-10 into an empty database and marks every seeded record as test data. | Must | C-10; review #13 |

#### User stories
**US-018 — Developer prepares a clean go-live** (Priority: Must; covers FR-115, FR-116)
As the developer, I want a seed for testing and a clean reset for production, so that no placeholder product or test order reaches customers.

```gherkin
Scenario: Seed an empty database
  Given an empty database
  When I run the seed command
  Then at least 10 categories and 100 products exist and each is marked as test data

Scenario: Go-live reset
  Given it is 2027-02-15 in Europe/Belgrade and the database holds seeded products and 20 test orders
  When I prepare it for go-live
  Then no seeded product and no test order remain
  And the next order number is "PG-2027-000001"
```

**US-019 — Pre-launch environment stays closed** (Priority: Must; covers FR-105)
As the developer, I want the preview and the pre-launch production site closed to strangers and search engines, so that nobody places a test order or indexes placeholder data.

```gherkin
Scenario: Anonymous visitor on a pre-launch environment
  Given the protection is active
  When I open the home page without credentials
  Then the answer is 401 with a Basic authentication challenge
  And the answer carries "X-Robots-Tag: noindex, nofollow"
  And /robots.txt disallows everything
  And the health check answers 200 without credentials

Scenario: With credentials
  Given the protection is active
  When I open /kategorije/cement?sort=cena-rastuce with the Basic credentials
  Then the page loads, the response carries "X-Robots-Tag: noindex, nofollow"
  And the page has exactly one robots meta "noindex, nofollow"

Scenario: Wrong credentials
  Given the protection is active
  When I open the home page with a wrong password
  Then the answer is 401 and holds no shop content

Scenario: Anonymous order attempt
  Given the protection is active and production holds 0 orders
  When an order is submitted without credentials (form, Server Action or POST /api/orders)
  Then the answer is 401 and production still holds 0 orders

Scenario: Setting missing
  Given production with PRELAUNCH_PROTECTION unset
  When I open the home page without credentials
  Then the answer is 401

Scenario: Preview cannot be opened
  Given a preview deployment with PRELAUNCH_PROTECTION=off
  When I open the home page without credentials
  Then the answer is still 401

Scenario: Switch off at go-live
  Given production with PRELAUNCH_PROTECTION=off
  When I open the home page without credentials
  Then it loads without a challenge and without "X-Robots-Tag"
  And /robots.txt references /sitemap.xml
  And ?sort=cena-rastuce carries "noindex, follow"
```

## 5. Business rules

| ID | Rule | Applies to | Source |
|---|---|---|---|
| BR-001 | Prices are whole numbers of RSD and include PDV. No PDV rate is hard-coded in the system. | All prices | research §5.2 |
| BR-002 | A product's price refers to one unit of its unit field. The line total is the price multiplied by the quantity, rounded half up to whole RSD; the "Okvirni iznos" is the sum of the line totals. Every total shown to the visitor and in the owner's notification is labelled "Okvirni iznos", because the final price is agreed by phone (BR-020). | Cart, orders | D; Q-06 |
| BR-003 | A product flagged "Nema na stanju" shows that badge, cannot be added to the cart, shows "Pozovite za dostupnost" with the shop's phone, and stays visible and searchable. A product that is not flagged shows no availability label. The system stores no stock quantity. | Product list, page, admin | D; Q-23 |
| BR-004 | The server never trusts prices, units or availability sent by the browser. | Orders | D |
| BR-005 | Order numbers have the form `PG-YYYY-NNNNNN`, rise by 1 within a calendar year starting at 000001, and are never reused. | Orders | domain §6 |
| BR-006 | An order moves "Nova" → "Potvrđena" → "Završena". "Nova" and "Potvrđena" can move to "Otkazana". Only the Administrator can leave "Završena" or "Otkazana". "Potvrđena" records that price, quantity and delivery were agreed (BR-020). | Orders | [ASSUMPTION] A-05; review #28 |
| ~~BR-007~~ | (Removed 2026-12-06: the site holds no stock quantity; Q-07.) | — | — |
| BR-008 | A quantity is a number greater than 0 and at most 99999,99, with at most 2 decimals. The visitor may type "," or "." as the decimal separator; no thousands separator is accepted. If a typed value is 0, empty, negative, not a number, above the maximum, or has a separator followed by 3 or more digits (for example "1.200"), the system shall keep the previous valid quantity and show "Unesite količinu veću od 0, sa najviše 2 decimale (npr. 2,5 ili 1200)." next to the field. The system never rejects a quantity because of a minimum quantity or a quantity step. | Cart, orders | Q-13 answered 2026-12-06; NFR-034 |
| BR-009 | A product is on promotion ("Akcija") when its old price is greater than its price. No separate flag exists. | Product display, home, `/akcije` | D; review #6 |
| BR-010 | A promo banner is visible only while it is active and its end date is empty or not earlier than today. | Banner | D |
| BR-011 | A šifra is unique regardless of letter case, and so is a slug. | Products, categories | D |
| BR-012 | The system collects only the fields listed in FR-039 to FR-041, and never a JMBG. | Orders | domain §3 |
| BR-013 | A PIB has exactly 9 digits. The checksum is checked as a warning only. | Company orders | domain §3 |
| BR-014 | Placeholder content is marked with the text "[PLACEHOLDER" and none remains in published pages at go-live. | All content | D |
| BR-015 | A stored order keeps the product name, šifra, unit and unit price from the time of ordering, whatever happens to the product later. | Orders | domain §6 |
| BR-016 | Editors cannot delete orders. | Orders | domain §6 |
| BR-017 | The company data shown in the footer is the data from the site settings only. | Footer | domain §2 |
| BR-018 | Prices display as whole numbers with "." as thousands separator and the suffix " RSD", for example "1.200 RSD". | All prices | D; review #38 |
| ~~BR-019~~ | (Removed 2026-12-06: the site holds no stock quantity; Q-20.) | — | — |
| BR-020 | An order is a non-binding request. The contract is concluded only when the shop and the customer agree on price, quantity and delivery by phone or email. Nothing is paid on the site, and every total on the site is an estimate. | Orders, cart, legal pages | Q-06 answered 2026-12-06 |
| BR-022 | The system stores a brand without leading or trailing spaces and with runs of spaces reduced to one, at most 40 characters, and rejects a comma with "Brend ne sme da sadrži zarez." The brand key is the brand in lower case without diacritics under FR-030 (đ = dj = d); two brands are the same brand when their keys are equal. | Products, brand filter, URL | Review of 2026-12-07 (FR-003, FR-008) |
| BR-023 | A product's full name is its name, followed by a space and the brand when the brand is filled in and the name does not already contain it (compared under FR-030). | Alt text, page title, slug | Review of 2026-12-07 (FR-139, FR-140) |
| BR-021 | Quantities display with "," as the decimal separator, no trailing zeros and no thousands separator, followed by the unit, for example "2,5 m²", "1200 kom", "0,75 l", on cards, in the cart, on the confirmation screen, in the notification email and in the admin. | Cart, orders, email, admin | Q-13; BR-018 covers prices only |

## 6. Data requirements

### 6.1 Core entities (conceptual, not a schema)

| Entity | Description | Key attributes | Owner role | Retention |
|---|---|---|---|---|
| Category | A group of products, at most two levels (FR-137) | name, slug, parent (optional), image, icon, description, sort order | Editor | Until deleted |
| Product | A sellable item | šifra, name, slug, description, category, brand (optional text), price, old price, unit, packaging, package quantity and unit, minimum quantity, quantity step, the "Nema na stanju" switch, images (ordered, the first is the main image), specs, barcode (EAN), SEO title and description, draft or published state, optional datasheet | Editor | Until deleted |
| Media | An uploaded image or file with generated sizes | file, alt text, sizes | Editor | Until deleted |
| Order | A submitted order | number, timestamp, status, customer data, company data, note, internal note, estimated total, email-failed flag, notification-failed flag, terms version | Administrator (Editor: status, internal note, anonymise) | 12 months by default, then anonymised (FR-145, Q-18) |
| Order line | One product in an order | name, brand (may be empty), šifra, unit, packaging, unit price, quantity (all snapshots) | System | With the order |
| Site settings | Shop-wide editable values | hero text, contact data, company legal data, working hours, trust-bar items, order address, pickup switch, second-notification switch and recipient, delivery and pickup text | Editor | Until changed |
| Promo banner | The editable promotion | title, text, image, link, active, end date | Editor | Until changed |
| Info page | Legal and info page text; a fixed set of pages (FR-066, FR-067) | slug (fixed), title, rich-text body, versions (FR-117) | Administrator (Editor: title and body, FR-099) | Until changed |
| User | An admin account | email, role | Administrator | Until deleted |

### 6.2 Data quality, privacy and retention
- **Personal data:** customer name, phone, address and email in orders; admin user emails; IP addresses used for rate limiting. No JMBG (BR-012). The second notification channel carries no customer data (FR-127).
- **Legal basis and notice:** contract; the privacy page lists the processors (FR-071).
- **Retention:** order retention is open (Q-18). IP addresses used for rate limiting are kept at most 30 days (NFR-014). An Editor can anonymise an order (FR-095).
- **Backups:** daily database backup kept at least 7 days and a media backup (NFR-009). Backups contain personal data and are access-controlled.
- **Data quality:** šifra and slug unique; price a whole number; quantities with at most 2 decimals; the seed script reports invalid rows (FR-134).

## 7. External interfaces and integrations

| ID | System | Direction | Purpose | Protocol / format | Criticality |
|---|---|---|---|---|---|
| INT-001 | Transactional email service (Resend, Postmark or Brevo, C-09) | out | Order notification to the shop and admin password-reset emails (FR-124). No email goes to the customer. | HTTPS API or SMTP | Must |
| INT-002 | PostgreSQL database | in/out | Products, orders, settings | PostgreSQL protocol | Must |
| INT-003 | S3-compatible object storage | in/out | Product images and files | S3 API over HTTPS | Must |
| INT-004 | Domain registrar and DNS | out | Production domain, registered by the client's company in its own name (Q-03), and email authentication records | DNS | Must (launch dependency) |
| INT-005 | Map embed | out | Shop location on `/kontakt`, loaded only when the visitor asks for it | HTTPS embed | Should |
| INT-006 | Uptime monitor | out | Outage alerts | HTTPS probe | Should |
| INT-007 | Telegram bot, the second notification channel for the owner (Q-26, decided 2026-12-07; the client had asked for Viber, which costs about €100 a month or more) | out | A short message to the owner for each new request (FR-127) | HTTPS (Telegram Bot API) | Should |

### 7.1 User interface requirements
- **Platforms:** responsive web, designed at 390 px first, then 768 px and 1280 px+; supported browsers in NFR-019.
- **Language:** Serbian Latin with correct diacritics for the shop, emails, validation messages and the admin (NFR-020). The `<html>` language is `sr-Latn` (FR-103).
- **Visual rules (D):** orange accent for buttons, badges and small highlights, dark text on orange buttons, one sans-serif family, `tabular-nums` for prices, quantities and šifra, no hover lift or zoom, no auto-playing carousel, at most one carousel and only for promotions, theme tokens instead of hard-coded colours, status never shown by colour alone.
- **Accessibility:** WCAG 2.2 AA (NFR-015 to NFR-017); visible focus; labelled inputs; `alt` text on every product image; keyboard-usable drawers and menus; `prefers-reduced-motion` respected; the sticky header must not hide a focused element.
- **Consistent help:** the phone number and the call button sit in the same place on every page.
- **Admin:** the admin login allows paste and password managers (WCAG 3.3.8); the rest of the admin is outside the NFR-015 audit.
- **Fonts and scripts:** served from the site's own domain, not from Google Fonts or other third parties (NFR-013); the current Google Fonts `@import` is removed.

## 8. Non-functional requirements

| ID | Category | Requirement | Target | Verification | Priority |
|---|---|---|---|---|---|
| NFR-001 | Performance | Lighthouse mobile Performance score for the home page, a category page with 20 products and a product page | ≥ 85 | Lighthouse run on the production build with simulated mobile 4G, per phase | Should |
| NFR-002 | Performance | Largest Contentful Paint on the same three pages | ≤ 2.5 s | Same Lighthouse run | Should |
| NFR-003 | Performance | Server response time (TTFB) for category, product and search pages | p95 ≤ 800 ms warm; p95 ≤ 3 s for the first request after at least 10 minutes idle | 100 sequential warm requests and 20 requests after 10 minutes idle, from a machine in Serbia against production | Should |
| NFR-004 | Performance | Search results for a query over 500 products | p95 ≤ 1 s | 100 queries against a catalogue of 500 products | Must |
| NFR-005 | Performance | Time from submitting a valid order to the confirmation screen, with email and second-channel sending not blocking the screen | p95 ≤ 3 s | 50 test orders against production | Must |
| NFR-006 | Performance | Time for a change saved in the admin (product in "Objavljen", price, availability switch, image, banner, text) to show on the public site | ≤ 60 s | Manual test of each change type | Must |
| NFR-007 | Performance | The seed import (FR-134) of 500 products with their images on the production host | Completes within 10 min with no failure on valid rows | Timed seed run | Should |
| NFR-008 | Availability | Monthly uptime of the public site, excluding maintenance announced 24 h ahead | ≥ 99.5 % | Uptime monitor report | Should |
| NFR-009 | Reliability | Automated database backup at least daily, kept at least 7 days, plus a media backup; a restore into a clean environment tested once before go-live | RPO ≤ 24 h, RTO ≤ 4 h | Restore drill with a written log | Must |
| NFR-010 | Security | The site is served over HTTPS only (HTTP redirects); the admin requires login; admin passwords have at least 12 characters; 5 failed logins lock the account for 10 minutes | As stated | Manual security checklist | Must |
| NFR-011 | Security | Anonymous requests to every public data endpoint return no order, customer or user data and no product in "Nacrt" | 0 such fields in responses | Automated test that calls each public endpoint without a login | Must |
| NFR-012 | Security | No secret in the repository, its history or the browser bundle; an `.env.example` lists the variable names `DATABASE_URI`, `PAYLOAD_SECRET` (at least 32 random bytes, different per environment), `CRON_SECRET`, `TELEGRAM_BOT_TOKEN`, storage keys and email keys | 0 findings | Secret scan of the repository history and the build output before go-live | Must |
| NFR-013 | Privacy | At launch the site sets no cookie other than strictly necessary ones and sends no request to third-party tracking or advertising services; fonts and scripts are served from the site's own domain; the only third-party request is the map on `/kontakt`, and only after the visitor activates "Prikaži mapu" | 0 non-essential cookies and requests | Playwright network and cookie capture on all page types | Must |
| NFR-014 | Privacy | IP addresses stored for rate limiting are deleted or hashed after at most 30 days | ≤ 30 days | Review of the data store and a test of the cleanup | Should |
| NFR-015 | Accessibility | WCAG 2.2 level AA on home, category, product, search, cart/order and contact pages; the whole order flow can be completed with the keyboard only | 0 critical or serious axe-core findings; Lighthouse Accessibility ≥ 95 | axe-core run, Lighthouse and a manual keyboard pass | Must |
| NFR-016 | Accessibility | Primary controls (stepper buttons, the quantity field, "Dodaj u zahtev", "Pozovite za dostupnost", cart, call, menu, filters) measure at least 44×44 CSS px at 390 px width | 100 % of those controls | Playwright bounding-box test | Must |
| NFR-017 | Accessibility | Every text and background colour pair in the light theme has a contrast of at least 4.5:1 (3:1 for large text and UI parts) | 100 % of token pairs | Automated contrast test over the theme tokens | Must |
| NFR-018 | SEO | Lighthouse SEO score for the home, category and product pages | ≥ 95 | Lighthouse mobile run per phase: in the placeholder-data phase on a local production build (`next build`, `next start`); in the Payload phase on the preview environment and on production before go-live. In pre-launch environments the run sends the Basic credentials and skips the crawlability audit, because FR-105 blocks indexing by design (check the Lighthouse flags in its current docs); after go-live no audit is skipped | Should |
| NFR-019 | Compatibility | The site works in the latest two versions of Chrome, Edge, Firefox and Safari (macOS and iOS) and Chrome on Android, from 360 px to 1920 px, with no horizontal scrolling | 0 blocking defects (a blocking defect prevents completing a Must flow) | Manual check at 390 px and 1280 px, plus Playwright on Chromium, Firefox and WebKit | Must |
| NFR-020 | Localisation | Every string shown to a visitor or an Editor (pages, emails, validation, admin labels) is Serbian Latin with correct diacritics | 0 English UI strings | Review checklist and an automated scan for a list of English UI words and for any word starting with "korp" | Must |
| NFR-021 | Localisation | The system shall store the product name, description and packaging, the category name and description, the info page titles and bodies, the trust-bar items, the banner texts and the SEO titles and descriptions as localizable fields, with Serbian Latin as the only active language | 0 customer text fields that cannot hold a second language | Review of the data model and the admin schema in the plan | Must |
| NFR-022 | Maintainability | Automated test coverage of the domain modules | ≥ 80 % of lines | Vitest coverage report | Should |
| NFR-023 | Maintainability | Playwright flows pass: browse, filter, add to cart, submit the request; a flagged product shows "Pozovite za dostupnost" instead of the add controls; search without diacritics | 3 flows green | Playwright run before each release | Should |
| NFR-024 | Maintainability | Lint, type check, unit tests and build pass before any deployment to production | 100 % of deployments | CI configuration and run history | Must |
| NFR-025 | Portability | The system can be rebuilt on a clean Docker host from the repository, environment variables and a backup, without a host-specific database or storage adapter | ≤ 2 h, documented | One timed drill | Should |
| NFR-026 | Observability | Errors in order submission, email sending and second-channel sending are logged with time and order number, kept at least 30 days; the uptime monitor alerts the developer within 5 minutes of an outage | As stated | Forced-failure test and monitor test | Should |
| NFR-027 | Cost | Total recurring cost of hosting, database, storage, email and domain | ≤ the monthly amount the client approved in writing before the deploy phase (Q-02) | Provider price pages and invoices at provisioning | Must |
| NFR-028 | Usability | A first-time Editor after 30 minutes of training adds a product with a photo in at most 5 minutes and changes a price in at most 1 minute, without help | 1 owner, both tasks | Moderated session with timing | Must |
| NFR-029 | Reliability | Order notification emails reach the shop's inbox, not the spam folder, within 2 minutes | ≥ 19 of 20 test orders | 20 test orders through the email service and domain of C-09, on the preview environment (NFR-032) or on production before go-live (then removed by FR-115) | Must |
| ~~NFR-035~~ | — | (Removed 2026-12-06: no email is sent to customers; Q-05.) | — | — | — |
| NFR-030 | Quality | The published pages contain no "[PLACEHOLDER" text and no placeholder contact or company data at go-live, and the database holds no seeded test product and no test order (FR-115) | 0 occurrences, 0 test records | Script crawl of all pages, a database query and the pre-launch checklist | Must |
| NFR-031 | Performance | Product images are delivered in responsive sizes with explicit dimensions | Cumulative Layout Shift ≤ 0.1 on category and product pages | Lighthouse run | Should |
| NFR-032 | Quality | A preview environment with its own database and storage and the same configuration as production (the same container image and the same set of runtime variables; the host may differ, C-04, and then the host-specific checks are repeated on production before go-live) hosts all load tests and test orders, so that production keeps clean data | 0 test orders in production at go-live (after FR-115) | Environment list and a production order count | Should |
| NFR-033 | Correctness | All business dates (the year in an order number, the banner end date, displayed timestamps) use the Europe/Belgrade time zone; a banner that ends on date D is hidden from 00:00 on D+1 | 100 % of date-dependent cases | Unit tests with timestamps around midnight and around 31 December | Must |
| NFR-034 | Security | Name is at most 100, address at most 200 and note at most 1,000 characters; a quantity is at most 99999,99 with at most 2 decimals; customer text is escaped in emails and in the admin; uploads accept JPG, PNG and WebP images and PDF datasheets only | 0 accepted values above the limits, 0 unescaped customer strings | Unit tests and a manual injection test | Must |
| NFR-036 | Security (injection) | Our code never concatenates request data into SQL, and hand-written SQL (the order-number counter, ADR-003) uses bound parameters only. The URL parameters `q`, `strana`, `sort`, `dostupno`, `cenaOd`, `cenaDo` and `brend` (FR-003) and the cart-check request (FR-036) are parsed by a Zod schema before they reach a query. A `q` longer than 100 characters is cut to 100; `%`, `_` and `\` in `q` are matched literally; an invalid `sort` or `strana` falls back to the default with HTTP 200. Payload's own REST `where` handling is covered by NFR-011 and NFR-049 | 0 string-built SQL statements; 0 unparsed query parameters; every injection string returns HTTP 200 or 400, never 500 | Code search for string-built SQL in CI; integration test sending `' OR 1=1 --`, `'; DROP TABLE products; --`, `%`, `_`, `\`, very long and Unicode strings to search, filters, sort, the order form and `/zahtev/provera`; a search for `%` returns only products whose name contains `%` | Must |
| NFR-037 | Security (output escaping, XSS) | All visitor-entered and admin-entered text is rendered through React escaping (ESLint rule `react/no-danger`), and customer text in the email is HTML-escaped by the email template (a `<b>` in the note shows as literal text). `dangerouslySetInnerHTML` is used only for JSON-LD built with `JSON.stringify` with `<` escaped as `\u003c`. Rich text of info pages renders through a serializer with a node allow-list, and link targets are limited to `https:`, `http:`, `mailto:`, `tel:` and relative URLs (no `javascript:` or `data:`). Customer text is escaped in the notification email and in any other message (extends NFR-034) | 0 executed script from injected text | Unit tests with `<script>`, `"><img onerror=…>`, `javascript:` links and `</script>` in a product name, a note and a page body; an ESLint rule that bans `dangerouslySetInnerHTML` outside the JSON-LD component | Must |
| NFR-038 | Security (headers and CSP) | Every public page and `/admin` sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` denying camera, microphone and geolocation, and a CSP with `default-src 'self'; script-src 'self' <nonce or hashes, decided in spike S9>; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: <storage origin>; connect-src 'self'; frame-src <map origin, only on /kontakt>; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`, with no `unsafe-eval`. If S9 shows that a nonce makes catalogue pages unacceptably slow (NFR-001, NFR-003, NFR-006), `script-src` uses hashes or `'unsafe-inline'` and the choice is recorded in ADR-008. On the production domain only, `Strict-Transport-Security` is `max-age=31536000` without `includeSubDomains` and `preload` | 0 missing headers on production (HSTS excepted on preview); 0 CSP violations on the public page types; admin violations listed and accepted in ADR-008 | Automated header test (Playwright or curl with the Basic credentials) on every page type on preview; Mozilla Observatory or securityheaders.com on the production domain after go-live, grade A- or better | Must |
| NFR-039 | Security (session and CSRF) | The admin session cookie is `HttpOnly`, `Secure` and `SameSite=Lax` or stricter. Payload's CSRF and CORS allow-lists contain only the origin in `SITE_URL` of that environment. The order Server Action accepts same-origin requests only. No GET request without a valid job secret changes data; scheduled-job endpoints (FR-145) accept only a request carrying `CRON_SECRET` in the `Authorization` header and answer 401 otherwise | As stated | Integration test with a foreign `Origin` header against the order action and a Payload write endpoint; cookie capture on login; a job endpoint called without the secret | Must |
| NFR-040 | Security (uploads) | The server decides the file type from its signature bytes only, stores the file under a generated name with the extension of the detected type, and rejects any file whose content is not JPG, PNG, WebP or PDF (SVG and HTML included) with "Ovaj fajl nije podržan. Dozvoljeni su JPG, PNG, WebP i PDF." Images above 50 megapixels are rejected before decoding with "Slika je prevelika (najviše 50 megapiksela). Smanjite je i pokušajte ponovo." Uploading from a URL is disabled. The storage bucket allows no public listing and no public write | 0 accepted disguised files | Integration test: a renamed `.html` and `.svg` as `.jpg` are rejected; a real JPEG named `x.php.jpg` is accepted and stored as `<generated>.jpg`; a 20,000 × 20,000 px PNG is rejected; a URL-upload attempt fails; bucket policy review | Must |
| NFR-041 | Security (abuse limits) | An order holds at most 100 lines; one that lists a product twice is rejected with "Isti proizvod je naveden dva puta."; the body limit of 100 KB applies to the order action only (Payload admin requests keep their default). If more than 100 orders are stored in a rolling 60 minutes, the system still stores further valid orders, marks them "Sumnjiv" and shows the owner on the admin first page "Neuobičajeno mnogo zahteva u poslednjih sat vremena – proverite ih." (accepting and flagging avoids letting an attacker block real customers; override through Q-30 if the owner prefers blocking). Orders discarded by the honeypot do not count | As stated | Unit and integration tests with 101 lines, a duplicated product, a 200 KB body and 101 orders in an hour | Must |
| NFR-042 | Security (admin access) | Each person has an own admin account (no shared account). Login attempts are also limited per IP address (at most 20 per 10 minutes) in addition to the account lockout of NFR-010 (the lockout can be abused to lock the owner out for 10 minutes; accepted at this traffic, RR-06). The pre-launch Basic credentials (FR-105) are at least 16 random characters and are compared in constant time | 0 shared accounts; limits as stated | Manual checklist; integration test for the per-IP login limit; unit test of the credential comparison | Must |
| NFR-055 | Security (second factor) | Every Administrator account requires a second factor (TOTP authenticator app). Editor accounts (the shop owner) may enable it, and it is off by default, protected by the strong password, the lockout and the login limits of NFR-010 and NFR-042, so the owner is not locked out. If the pinned Payload version has no native or maintained open-source TOTP, the developer builds or adds one within the budget of spike S10; if that is not feasible, the developer records the exception in the plan and the Administrator password is stored in a password manager | Administrator login asks for a code; Editor login works without one | Spike S10 result; manual login test for both roles; integration test that an Administrator without a valid code is refused | Must |
| NFR-043 | Security (email) | No customer-supplied value is placed in an email header except the validated Reply-To address of FR-119, which holds no CR, LF or comma. The subject is the fixed text "Novi zahtev" followed by the order number. The sender address is fixed in the configuration | 0 injected headers | Unit test with `a@b.rs\r\nBcc: x@y.rs` as the email and with CR/LF in the name | Must |
| NFR-044 | Security (spreadsheet injection) | Every CSV or XLSX export (FR-086, FR-096) prefixes with `'` any text cell that starts with `=`, `+`, `-`, `@`, tab or carriage return. The seed import (FR-134) and the CSV import (FR-082) remove one leading `'` added this way, read cells as values only, and reject `.xlsm` and `.xlsb` | 0 formula cells in an export | Unit test with `=HYPERLINK(...)` as a customer note and as a product name; a test of it is part of the definition of done of FR-086 and FR-096 | Should |
| NFR-045 | Security (dependencies and patching) | `package-lock.json` is committed and CI uses `npm ci`. CI runs `npm audit --omit=dev` and fails on a high or critical advisory without an exception in the audit allowlist (`audit-ci.jsonc`, committed), where each entry has a reason and a review date within 30 days. The developer (maintainer) applies dependency and security updates in a scheduled monthly maintenance run, and security releases of Next.js, React, Payload and the Node image within 7 days (critical ones within 48 hours of the advisory) outside that run; the shop owner only manages content. Automated update pull requests (Dependabot or Renovate) are enabled. Seed tooling that carries known advisories (for example the `xlsx` package) lives in `devDependencies` or is replaced by a maintained parser | 0 open high or critical advisories at go-live, except allowlisted exceptions | CI run history; `npm audit` output attached to the go-live checklist | Must |
| NFR-046 | Security (infrastructure and data) | Where the host offers a database IP allow-list at the approved cost (NFR-027), the database accepts only the app's addresses; otherwise it requires TLS (`sslmode=require`) and a generated password of at least 32 characters, recorded in ADR-008. Migrations run under an account separate from the app's run-time account, or the fallback is recorded after the spike. Backups are encrypted at rest and use credentials separate from the app (NFR-009). Production runs with `NODE_ENV=production`; error responses show no stack trace, SQL text or file path; the admin login returns the same message for an unknown account and a wrong password | 0 stack traces in 10 forced errors; the other items as stated | Host checklist; a forced-error test on a public route; a login test | Must |
| NFR-047 | Security (no public order lookup) | To visitors, the order and its number are shown only in the response to the submission. No public page, route or API call takes an order number or id and returns order data. Order numbers are sequential (BR-005) and are therefore never a secret | 0 public order lookups | Extension of the NFR-011 test with `/api/orders/<id>`, `/api/orders?where[number]…`, `POST /api/graphql` with an `Orders` query, and guessed URLs | Must |
| NFR-048 | Security (verification) | Before go-live the developer runs an OWASP ZAP baseline scan against the preview environment, with the pre-launch Basic credentials sent as a header on every request, and the injection checklist of NFR-036, NFR-037 and NFR-043 (the baseline is passive, the checklist does the injection testing); the headers check of NFR-038 is repeated on the production domain within 1 working day after the go-live action. Findings and fixes go into `docs/runbooks/security-check-<date>.md` | 0 open high findings; every medium finding fixed or accepted in writing by the developer (technical lead), who signs off all scan findings before production launch | The recorded scan report and checklist | Must |
| NFR-049 | Security (no anonymous writes) | An anonymous request to create, update or delete any Payload collection or global through REST or GraphQL (orders, products, media, users, pages, settings) is refused with 401 or 403; orders are created only by the order action through the Local API | 0 anonymous writes | Integration test sending `POST /api/orders`, `POST /api/media` and `POST /api/users` without login, with the production configuration | Must |
| NFR-050 | Security (client IP and limit store) | Per-IP limits (FR-045, NFR-042) use the client address from the hosting proxy's trusted header only, group IPv6 addresses by /64, and keep their counters in the database so that they hold across instances and restarts | As stated | Integration test with a forged `X-Forwarded-For` and with two IPv6 addresses of one /64 | Must |
| NFR-051 | Security (API surface) | GraphQL and its playground are disabled; `/api/users/first-register` and `/admin/create-first-user` are unusable once the first Administrator exists, and that user is created while FR-105 is active | As stated | Probe of the listed URLs after the first user exists | Must |
| NFR-052 | Security (event log) | Failed logins, lockouts, rate-limit rejections, rejected uploads and 5xx errors are logged with time and hashed IP and kept 30 days (NFR-014); more than 20 failed logins in an hour emails the developer | As stated | Forced-event test | Should |
| NFR-053 | Security (session lifetime) | An admin session expires after 8 hours, logout invalidates it, and "forgot password" answers the same way for known and unknown emails | As stated | Manual test | Should |
| NFR-054 | Security (incident runbook) | `docs/runbooks/incident.md` states how to rotate `PAYLOAD_SECRET`, database, storage and email keys within 4 hours, and how the client notifies the Commissioner (Poverenik) within 72 hours of a personal-data breach (ZZPL) | Document exists | Review | Should |

## 9. Constraints

- **C-01 Platform:** Node 24 (24.22.3 or later), Next.js 16.4.5 or later, React 19.2.9 or later (or 19.3.1 or later), Payload 3.94.x or a later 3.x release that fixes a published advisory, with all Payload packages on one version [F, research §7.2]. CI must use the same Node version (today `nextjs.yml:54` uses Node 20).
- **C-02 Language and tooling:** TypeScript with no implicit `any`; npm only; shadcn/ui and Tailwind tokens; React Hook Form and Zod for forms (D).
- **C-03 Database and storage:** PostgreSQL and S3-compatible object storage, through adapters that do not tie the project to one host (supports NFR-025).
- **C-04 Hosting:** a plan that allows commercial use, with data stored **in the EU or in Serbia**. The shop and its customers are in Serbia, and the ZZPL treats countries party to Council of Europe Convention 108 (which includes every EU country) as adequate for transfers [J; confirm in the legal review, C-08]. Vercel Hobby is excluded [F, research §7.2; `notes/hosting-options.md` §8.2]. **Chosen 2026-12-24** (plan §1.2 decision 6; scoring in `notes/hosting-options.md` §8): the preview on Google Cloud Run + Neon + Cloudflare R2 (EU regions) and production on Metoda VPS 2 (Serbia), with media on R2 (EU) in both. The production cost is still Q-02. The client's company owns and pays for every production hosting, database, storage, email and domain account (Q-02, answered 2026-12-06 for ownership). The preview may run on temporary developer-owned accounts, which are deleted or handed to the client's company at go-live.
- **C-05 Staging:** the app is one server-rendered Node.js application on `main` from the start, with no static export and no GitHub Pages deployment (decision 2026-12-08; the earlier static-export-first constraint of research §7.3 is withdrawn). Until Payload is added it reads bundled placeholder data and runs only on the developer's machine; from the preview environment onward every deployed environment before go-live runs under FR-105. Before the first merge of the server-rendered app to `main`, the GitHub Pages deploy job in `.github/workflows/nextjs.yml` is removed and the existing GitHub Pages site is unpublished; CI keeps lint, type check, unit tests and build (NFR-024). Every phase leaves the app buildable.
- **C-06 Workflow:** one feature branch per phase, merged locally by the developer; `main` deploys to production once the production host exists (Q-02), and to the preview environment before that; until a host exists `main` deploys nowhere; nothing is committed, pushed, merged or deleted without the developer's request (D).
- **C-07 Timeline and team:** a solo developer and no fixed launch date: the developer wants to launch as soon as possible (G-04, A-03). `CLAUDE.md` names about one month from December 2026 as an aim, not a deadline.
- **C-08 Legal:** each legal text (FR-069, FR-070, FR-071, FR-129) must be approved in writing by the client before go-live (Q-25); a lawyer's review is optional (Dep-2).
- **C-09 Domain and email:** the client has no domain yet (C4); the client's company registers a `.rs` domain in its own name as soon as possible (Q-03). No order email is sent from Gmail or any other consumer mailbox. During development and on the preview environment, emails go to a test email service. At go-live, the site sends through a transactional email service (Resend, Postmark or Brevo) on the production domain with SPF, DKIM and DMARC. The system sends no email to customers; when a customer needs one, the owner writes it by hand from their own inbox (Q-05, Q-19). The order stored in the admin is the source of truth; email is a notification.
- **C-10 Placeholder data:** until real data arrives, at least 10 categories (some with subcategories, never deeper than two levels), at least 5 distinct brand texts across the products, with some products without a brand, two spellings that differ only in letter case, two that differ only in diacritics, one product whose name already contains its brand and two products with the same name and different brands, and 10 products per category, including products without photos, flagged "Nema na stanju", on promotion, with very long names, with every unit (including m² and m), with a package quantity (FR-026) and with a quantity step greater than 1, and at least one category with exactly 30 products, at least one of them flagged "Nema na stanju" and at least one priced above 1000 RSD (US-002 paging scenarios, US-017 page 2) [D].
- **C-11 Secrets:** only in `.env.local` and the host's environment settings, never in the repository (D).
- **C-12 Spike gate:** the spikes 1 to 6 in `notes/tech-researcher.md` run before the phase that depends on them, each with a written fallback: the seed misses its time limit → the developer runs it in batches of 100 rows (NFR-007); uploads of 10 MB fail on a host's request limit → direct-to-storage upload, and if that fails too, the upload limit in FR-079 drops to 4 MB; the first request after idle on production exceeds NFR-003 → caching (plan ADR-004) or another always-on VPS (`notes/hosting-options.md` §8.5); the host checks are listed in plan Phase 7b (H1 to H5) and repeated on production in Phase 11b; the test email service or the sending service does not deliver → the order stays in the admin, which is the source of truth (C-09); the second notification channel fails its test → email stays the only channel (Q-26).

## 10. Assumptions and dependencies

| ID | Assumption / dependency | Impact if wrong |
|---|---|---|
| A-01 | The client sells to both private buyers and companies | If only companies, the withdrawal rules (FR-070, FR-072) shrink; if only consumers, FR-041 can be dropped |
| A-02 | The client already has a fiscal process for retail sales | The order flow may need an extra step for receipts |
| A-03 | There is no fixed launch date: launch as soon as possible (confirmed, Q-01). The client accepts a staged go-live: the go-live gate first, Should items after (confirmed, Q-24, 2026-12-06) | The plan orders the phases for the earliest go-live. If the client withdraws this, the Should items join the go-live gate and the deferral order in §2.2 applies only to Could items |
| ~~A-04~~ | (Dropped 2026-12-06: the site holds no stock; Q-07.) | None |
| A-05 | Four order statuses are enough | More statuses add admin complexity |
| ~~A-06~~ | (Dropped 2026-12-06: there is no low-stock status; Q-09.) | None |
| A-07 | (Dropped: the EAA microenterprise status is not relevant to this release.) | None |
| A-08 | A quantity can be any positive number with up to 2 decimals, and the shop agrees the final quantity by phone (Q-13) | If the owner needs minimum or step checks, BR-008 and FR-016 change |
| A-09 | 5 orders per 10 minutes per IP stops spam without blocking a shared office IP | Raise the limit |
| A-10 | The listed phone formats are the common ones | Customers hit false phone errors |
| A-11 | Phone photos are up to about 10 MB | The upload limit in FR-079 needs to change |
| A-12 | UI-plan decisions 3 to 5 (cart in `localStorage`, toast without drawer, compact hero) are accepted | FR-019, FR-035 and FR-120 change |
| A-13 | No public deployment exists before go-live: the preview environment and the pre-launch production site are closed with Basic authentication and `noindex` (FR-105, fail-closed; decision 2026-12-08, replaces Q-21's static preview) | If credentials leak, the developer changes them and redeploys within 1 working day; the fail-closed default stops the site opening by accident. Accepted: uploaded media may be reachable by direct storage URL before go-live |
| A-14 | The catalogue holds at most about 500 products, and the shop gets about 5 requests per week today, aiming at 10 per week (Q-12, 2026-12-06; the 500 confirmed again by the developer 2026-12-24) | If either grows tenfold, NFR-003, NFR-004, NFR-007 and the hosting cost (Q-02) are checked again |
| Dep-1 | The client delivers company legal data, texts (including the delivery text of FR-129), the category list (before data entry starts, FR-137), the šifra for every product, the filled Excel template of FR-135 with up to about 500 products (each with a category and a price; the brand is optional) and the photos named by šifra in time | Launch slips or ships with placeholders (blocked by NFR-030) |
| Dep-2 | The client approves the legal texts in writing (Q-25). A lawyer's review is optional; if one happens, it would also say whether ZET Art. 16(3) (keeping IP data for 30 days or more) applies, which affects NFR-014 | If a lawyer later disagrees with the decisions on Q-05, Q-06 or Q-08, the order flow may need late changes |
| Dep-3 | Provider free-tier terms and limits marked [U] in the research are verified in the spikes | Hosting choice may change |

## 11. Risks
Project risks R-01 to R-12 are in `research.md` §8. Requirement-specific risks:

| ID | Risk | Mitigation |
|---|---|---|
| RR-01 | The Must set is large for one developer, and client-side gate items (Dep-1, Q-03, the owner's delivery text for FR-129) can hold go-live back even when the code is ready | The deferral order and the items moved to Should in §2.2; the plan sizes the Must set first and orders the phases for the earliest go-live (G-04); Payload phases that carry the owner's daily work come before polish; the domain, company data, legal texts and catalogue are requested at the start of Phase 0 |
| RR-02 | The client's reading that a non-binding request needs no electronic confirmation (ZET Art. 14), so that email is optional and the visitor gets no email, has not been checked by a lawyer | The client accepted this (Q-05, Q-25); BR-020 and FR-070 state that the contract is concluded by phone or email; if a lawyer disagrees, a confirmation email must be added as a new requirement |
| ~~RR-03~~ | (Closed 2026-12-06: Q-08 answered, there is no previous-price rule.) | None |
| RR-04 | NFR-029 depends on a domain that does not exist yet | Run it before go-live on the production domain; the client's company registers it as soon as possible (Q-03) |
| RR-05 | Telegram (chosen in Q-26) is free, but Telegram sits outside the EEA, a bot can message only a user who pressed Start (unverified in the docs read) and the Bot API gives no delivery receipts (`notes/tech-researcher-notifications.md`). The client first asked for Viber, which costs about €100 a month or more. | The message holds no customer data (FR-127); `/privatnost` names Telegram (FR-071); the owner presses Start in a test during the spike; email stays the mandatory channel and the stored order stays the source of truth (FR-127 is Should, C-12) |
| RR-06 | The owner's admin is the most valuable target (it holds customer names, phones and addresses, and controls prices and the pages shown to visitors), and the owner has basic computer skills, so a phished or reused password is the most likely break-in | NFR-010 and NFR-042 (long password, lockout, per-IP limit, second factor if available); a one-page "Bezbednost naloga" section in the owner's guide (password manager, never share the account); the Editor role cannot create users or delete orders; backups are separate (NFR-046); the owner-guide section "Bezbednost naloga" is a deliverable of plan Phase 11b; account lockout can be abused to lock the owner out for 10 minutes, accepted at this traffic |

## 12. Open questions

| ID | Question | Options | Owner | Blocking for plan? |
|---|---|---|---|---|
| Q-01 | ~~What is the real launch date, and is a staged go-live acceptable?~~ **Resolved 2026-12-06:** there is no fixed launch date; launch as soon as possible (G-04, A-03). The staged-go-live part is carried as an assumption in A-03 and asked in Q-24. | ~~2027-01-15 (assumed) / later / staged~~ | Developer | No |
| Q-02 | What monthly running cost does the client accept? ~~Who owns the hosting accounts?~~ **Answered 2026-12-06:** the client's company owns and pays for all hosting accounts (C-04). **Provider chosen 2026-12-24** (C-04); open: the client's written approval of the amount | ~~Vercel Pro + Neon + R2 (about $20–25) / VPS (about €6–15)~~ Production on Metoda VPS 2: 1,990 RSD/month incl. VAT (11 months paid when billed yearly; recheck at provisioning), plus the email service and the `.rs` domain; the preview is free (`notes/hosting-options.md` §8.5) | Client | No (before the deploy phase) |
| Q-03 | ~~Who buys and owns the domain, and when?~~ **Resolved 2026-12-06:** the client's company registers the `.rs` domain in its own name as soon as possible (C-09, INT-004). | — | Client | No |
| Q-04 | ~~Does the client sell to consumers, companies or both, and are prices shown with PDV for both?~~ **Resolved 2026-12-07:** both consumers and companies, and prices are shown with PDV for both (A-01, BR-001, FR-022). | — | Client | No |
| Q-05 | ~~Is an on-screen confirmation enough, or must the email field be required (ZET Art. 14)?~~ **Resolved 2026-12-06:** the phone is required and the email is optional. After sending, the visitor sees only the confirmation screen and the system sends no email to the customer. The client's reading is that a non-binding request that is concluded by phone or email carries no electronic-confirmation duty (ZET Art. 14); no lawyer has checked it (RR-02, Q-25). | — | Client | No |
| Q-06 | ~~What is the exact order-button wording, and when is the contract concluded?~~ **Resolved 2026-12-06:** the contract is concluded only when the shop and the customer agree by phone or email (BR-020). Button "Pošalji zahtev za porudžbinu" with the note above it (FR-106); `/uslovi-kupovine` says so (FR-070); visitors see "zahtev", not "korpa". | — | Client | No |
| Q-07 | ~~Is stock reduced on submit (assumed) or on confirmation, and do unconfirmed orders auto-release?~~ **No longer relevant (2026-12-06):** the site tracks no stock. | — | Owner | No |
| Q-08 | ~~Is a machine-readable price list required (ZZP Art. 6)? Which products need a unit price? Is there a "previous price" rule?~~ **Resolved 2026-12-06:** no machine-readable price list; unit prices yes (FR-026 is Must); no previous-price rule (FR-015 is unchanged). | — | Client | No |
| Q-09 | ~~What stock count means "Malo na stanju", global or per product?~~ **No longer relevant (2026-12-06):** there are no stock quantities. | — | Owner | No |
| Q-10 | ~~How do receipts, cash on delivery and bank transfer work today?~~ **Answered 2026-12-07:** the payment methods are cash on delivery (pouzeće) and bank transfer (FR-055, FR-070). How receipts are issued stays with the shop's existing process (A-02, §2.3). | — | Client / accountant | No |
| Q-11 | ~~Should translated fields be stored now?~~ **Resolved 2026-12-06:** yes, now. The text fields (name, description, SEO) are localizable, with only sr-Latn active (NFR-021), because migrating later costs more. | — | Developer + client | No |
| Q-12 | ~~What are the current order and call volumes, and what is success in numbers?~~ **Answered 2026-12-06:** about 5 requests per week today, aiming at 10 per week (written with a question mark, so G-08 carries it as an assumption); the catalogue holds at most about 500 products (A-14). | — | Client | No |
| Q-13 | ~~Are any products sold in fractions (m², m) or with a minimum or step?~~ **Resolved 2026-12-06:** the quantity is agreed by phone, so the form accepts decimal quantities with the unit and no minimum or step checks. The data model stores unit, minimum quantity and step (FR-076); the owner marks m² and m products through the unit field (FR-076, FR-135). | — | Owner | No |
| Q-14 | ~~Allow orders beyond stock ("na poručivanje")?~~ **No longer relevant (2026-12-06):** there is no stock tracking; Q-23 covers flagged products. | — | Owner | No |
| Q-15 | ~~Is there a pickup option, and what are the delivery area and fees?~~ **Resolved 2026-12-06:** delivery and its cost are agreed by phone for each order. `/dostava` still gives the general terms, the area and rough prices or "po dogovoru" (FR-129); the owner supplies the text (Dep-1). | — | Owner | No |
| Q-16 | ~~Who drafts the legal texts (uslovi kupovine, reklamacije, privatnost, dostava)?~~ **Resolved 2026-12-07:** the developer drafts them from a template for the client's approval; the approval is the client's, in writing (Q-25, gate item 4). The `/dostava` text still comes from the owner (FR-129, Dep-1). | — | Client | No |
| Q-17 | ~~In what format is the client's product data, does it contain brand and units, and are photos available?~~ **Resolved 2026-12-07:** the client has no ERP, accounting export or other product system. The catalogue is created from scratch (about 500 products at most, A-14), every product has images and a category, and brand, unit and packaging are separate fields (on 2026-12-07 the developer made the brand an optional text field, not a collection, and the name may include a model or size). The client fills an Excel template (FR-135) and the developer loads it once with a seed script (FR-134); afterwards the owner maintains products by hand in the admin. The product model is FR-076, categories FR-137. Two parts of the answer were not taken over, on your decision of 2026-12-07: the price stays required (§2.3) and there is no 30-day price-history rule (Q-08). | — | Client | No |
| Q-18 | ~~How long must orders and invoices be kept?~~ **Resolved 2026-12-08 (developer decision):** orders are kept 12 months by default and then anonymised by a daily job (FR-145); the period is a setting. Invoices and fiscal records are issued outside the site (§2.3), so the accountant's retention rules for them are not a site requirement; whether the accountant needs orders kept longer is not confirmed. | — | Accountant | No |
| Q-19 | ~~Which email address sends the notifications before the domain exists?~~ **Resolved 2026-12-06:** none from Gmail. A test email service is used during development; at go-live the site sends through Resend, Postmark or Brevo on the owned domain with SPF, DKIM and DMARC. When a customer needs an email, the owner sends it by hand (C-09). | — | Developer | No |
| Q-20 | ~~Is stock kept anywhere else (POS, ERP, Excel), and how often will the owner update the website stock?~~ **No longer relevant (2026-12-06):** the site holds no stock. | — | Owner | No |
| Q-21 | ~~Should the static GitHub Pages site stay unlisted until the Payload phase?~~ **Resolved 2026-12-06:** yes. Every page carries `noindex`, and `robots.txt` does not block crawling, so that search engines can read the `noindex`; this also avoids duplicate content with the future domain (FR-105, A-13). **Superseded 2026-12-08:** there is no static preview; FR-105 now closes the preview and pre-launch production with Basic authentication and `noindex`. | — | Owner + developer | No |
| Q-22 | ~~Who is alerted when order emails keep failing, and through which channel?~~ **Resolved 2026-12-06:** every request is stored and visible in the admin, so nothing is lost if a notification fails; the admin shows new requests and failed notifications clearly (FR-090, FR-128); the owner is notified by email and by a second channel (FR-127, Q-26). | — | Developer + owner | No |
| Q-23 | ~~If stock is not kept current, should "Nema na stanju" block ordering, or show "Pozovite za dostupnost"?~~ **Resolved 2026-12-06:** when the owner flags a product, its card and page show the badge, adding it to a request is disabled, "Pozovite za dostupnost" with the phone appears instead, and the product stays visible and searchable (FR-017, BR-003). | — | Owner | No |
| Q-24 | ~~Does the owner accept a staged go-live?~~ **Resolved 2026-12-06:** yes (A-03). | — | Client | No |
| Q-25 | ~~Must a lawyer review the legal texts and answer Q-05, Q-06 and Q-08 before go-live?~~ **Resolved 2026-12-06:** the client's written approval is enough; a lawyer's review is optional (gate item 4, Dep-2). | — | Client | No |
| Q-26 | ~~Which second channel should notify the owner of a new request?~~ **Resolved 2026-12-07:** Telegram (free; INT-007, FR-127, FR-131, RR-05). The note `notes/tech-researcher-notifications.md` had recommended SMS (4.10 against 3.40 for Telegram in its scoring matrix); Telegram was chosen because it costs nothing. Whether the owner uses Telegram daily is the note's condition and has not been confirmed with the owner. FR-127 stays Should. | — | Client + developer | No |
| Q-27 | ~~Does the shop offer pickup in the store, and may a pickup customer leave "Adresa dostave" empty?~~ **Resolved 2026-12-07:** yes, and the address is not required for pickup (FR-040). | — | Owner | No |
| Q-28 | ~~Should the stored minimum quantity be shown to visitors, and should the unit price show whole RSD or 2 decimals?~~ **Resolved 2026-12-07:** the minimum quantity stays hidden for now; whole RSD on cards, rows and the product page (FR-016, FR-026, FR-076). | — | Owner + developer | No |
| Q-29 | ~~Where does the owner record the final agreed price and quantity after the phone call?~~ **Resolved 2026-12-07:** in the internal note only (FR-091); editable order lines stay Could (FR-094). | — | Owner | No |
| Q-30 | Should the order form get a bot challenge (CAPTCHA) in addition to the honeypot and the rate limits (FR-044, FR-045, NFR-041)? Default at launch: **no**, because the usual services (Google reCAPTCHA, hCaptcha, Cloudflare Turnstile) call third-party servers, which conflicts with NFR-013, and about 5 requests per week do not justify it. Add one only if spam appears (trigger: more than 5 orders a week cancelled with the internal note "spam"); a self-hosted proof-of-work challenge (no third-party request) is the preferred option then. Also decide here whether the site should block instead of flag orders above 100 an hour (NFR-041). | No challenge (default) / a challenge shown only after a failed rate-limit check / always | Developer, client | No |

Minor items from the research that the plan should settle: the ESLint setup (no config file exists and `next lint` is deprecated), unpublishing the GitHub Pages site (C-05), and removal of unused shadcn components, charts, calendar and TanStack Query in Phase 0.

## 13. Traceability matrix

| Requirement | User story | Research finding / source | Goal |
|---|---|---|---|
| FR-001 to FR-009, FR-011, FR-012, FR-121, FR-122 | US-002 | research §6.2; UI plan R3; codebase "Conventions", §8c | G-02 |
| FR-010 | none (Could; covered by acceptance check in the plan) | research §6.2 | G-02 |
| FR-013 to FR-020 | US-003 | research §6.1; market gaps 1–2 | G-02 |
| FR-021, FR-022, FR-023, FR-026 | US-004 | research §5.3; market gaps 1, 3 | G-02, G-07 |
| FR-024, FR-025 | none (Could) | research §6.2 | G-02 |
| FR-027 to FR-032 | US-001 | research §7.2; domain §3; market gap 5 | G-02 |
| FR-033 to FR-038 | US-005 | UI plan R7; codebase §3 | G-02 |
| FR-039 to FR-045, FR-055, FR-106 to FR-108 | US-006 | research §5.3; domain §2–3; codebase §3; review #3, #11; Q-05, Q-06 | G-02, G-07, G-08 |
| FR-046, FR-126 | US-007 | research §7.2; domain §6; D; Q-23 | G-03 |
| FR-049, FR-051 to FR-053, FR-127 | US-008 | research §7.2 (email); notes/tech-researcher-notifications.md; domain §2; Q-22 | G-03 |
| FR-113, FR-117, FR-118, FR-119, FR-125, FR-130, FR-131, FR-133 | none (Should or Could; checked in the plan's test list) | research §7.2 (email); domain §2; review #10 | G-03 |
| FR-056, FR-057, FR-059, FR-063, FR-065, FR-114, FR-120 | US-010 | D; codebase §8 (ad placeholders); review #6 | G-02, G-05 |
| FR-058, FR-060 to FR-062, FR-064 | US-009 | D; domain §2 (Art. 32 ZOT, ZET Art. 6) | G-02, G-07 |
| FR-066 to FR-072, FR-129 | US-011 | research §5.3; domain §2; Q-15 | G-04, G-07 |
| FR-073, FR-074, FR-080, FR-112, FR-124 | US-012 | D; research §7.2 (admin); review #19 | G-01 |
| FR-075 to FR-079, FR-081, FR-109 to FR-111, FR-123 | US-013 | D; research §7.2; review #17, #18 | G-01 |
| FR-105, FR-142 to FR-144 | US-019 | developer decision 2026-12-08; A-13; C-05 | G-04 (gate item 7), G-07 (NFR-030) |
| FR-115, FR-116 | US-018 | C-10; review #12, #13 | G-03, G-04, G-07 |
| FR-082 to FR-084, FR-087 to FR-089 | US-014 (Could) | C3; research §7.2 (import) | G-01 |
| FR-085, FR-134, FR-135 | US-020 | Q-17 (2026-12-07) | G-01, G-06 |
| FR-086 | none (Should; checked in the plan's test list) | Q-08; Q-17 | G-06 |
| FR-137 to FR-140 | US-013 (catalogue management); US-020 (seed) | Q-17 (2026-12-07) | G-01 |
| FR-090 to FR-096, FR-128, FR-132 | US-015 | D; domain §6; Q-22 | G-03, G-08 |
| FR-097 to FR-099, FR-141 | US-016; US-011 (scenario "Owner updates a legal text") | D; domain §2; developer decision 2026-12-08 | G-01, G-07 |
| FR-100 to FR-104 | US-017 | D; domain §5; codebase §4 | G-05 |
| NFR-001, NFR-002, NFR-018, NFR-031 | none (measured by Lighthouse) | research §7.3; UI plan R9 | G-05 |
| NFR-003 to NFR-006 | none (measured by timing tests) | research §7.2 | G-02, G-03 |
| NFR-007 | US-020 | Q-17; research §7.2 | G-06 |
| NFR-008, NFR-025, NFR-026 | none (operations) | research §7.2 (backups, portability) | G-03 |
| NFR-009 | none (operations; the restore drill is a go-live gate item) | research §7.2 (backups) | G-03, G-04 |
| NFR-010 to NFR-014 | US-012 (login); others by test | research §7.2; domain §2, §6 | G-03, G-07 |
| NFR-015 to NFR-017, NFR-019 | none (audit and tests) | domain §4; D | G-05 |
| NFR-020, NFR-021 | none (review) | D; domain §3 | G-07 |
| NFR-022 to NFR-024 | none (CI) | D; research §7.2 (testing) | G-05 |
| NFR-027 | none (cost gate before the deploy phase) | research §7.2 (hosting); C1; C-04 | G-04 (gate item 1); constraint C-04 |
| NFR-028 | US-013 | D (project goal in CLAUDE.md) | G-01 |
| NFR-032 to NFR-034 | none (tests and review) | review #12, #21, #46 | G-03, G-05 |
| NFR-036 to NFR-055 | none (security tests); NFR-042 via US-012 login | research §7.5 | G-03, G-04 (gate item 1), G-07 |
| NFR-029 | US-008 | research §7.2 (email); C4 | G-03, G-04 |
| NFR-030 | none (launch gate) | D; BR-014 | G-04, G-07 |
| BR-001 to BR-021 | stories that cite the matching FR | research §5.2; domain §6; Q-06, Q-13 | G-02, G-03, G-07 |

## 14. Review log

| Date | Reviewer | Result | Notes |
|---|---|---|---|
| 2026-12-05 | rpi:requirements-reviewer | READY AFTER FIXES: 3 BLOCKER, 26 MAJOR, 20 MINOR | All BLOCKER and MAJOR findings applied in version 0.2. Applied MINOR findings: #32–#42, #43, #44 (partly), #45–#48 and the A-07 note. **Not applied (MINOR):** #30 (about ten requirements still contain two "shall" clauses: FR-012 family, FR-019, FR-034, FR-037, FR-042, FR-046, FR-051, FR-059, FR-060; split them in `/rpi:iterate` if the planner finds them hard to test); #31 (rejected: `CLAUDE.md` and the UI plan both say "Poručujem kao firmu", so FR-041 is correct); #49 (the user stories stay in feature order, so US-001 follows US-004; the IDs are unique and the matrix is complete). **Decisions taken in review that you may want to override:** page size 24 in both views (FR-002, changed from the UI plan's 12 and 20); the "Akcija" flag was removed and a promotion is "old price greater than price" (BR-009); the static preview shows no working order form (FR-105); NFR-021 (translatable fields) is now Must because `CLAUDE.md` already asks for it; NFR-007 and NFR-022 moved from Must to Should; Q-04, Q-05, Q-06, Q-11 and Q-17 now carry stated defaults instead of blocking the plan. |
| 2026-12-06 | Developer feedback via `/rpi:iterate`; rpi:requirements-reviewer on the changed sections | READY AFTER FIXES: 0 BLOCKER, 6 MAJOR, 8 MINOR | Q-01 resolved: no fixed launch date, as soon as possible. Changed: G-04 (now with a definition of go-live and a gate), G-03 (target aligned with NFR-029), §1.4 (Go-live), §2.2 (go-live gate checklist, deferral-order heading, FR-054 rule), FR-008 source, C-07, US-018, A-03, RR-01, Q-01 (struck through), new Q-24 and Q-25, goals in the traceability matrix. All MAJOR findings applied. **Not applied:** reviewer finding #12, which asks for `CLAUDE.md` to be updated (it still says about 1 month); `CLAUDE.md` is not edited without your OK. **Decisions taken that you may override:** the gate requires the production domain, an owner check of 20 products, and either a lawyer's answer or the client's written acceptance of the defaults for Q-05, Q-06 and Q-08; the gate is signed by the developer and the owner. |
| 2026-12-07 | Developer feedback via `/rpi:iterate` (version 0.6); rpi:requirements-reviewer on the changed sections | READY AFTER FIXES: 0 BLOCKER, 8 MAJOR, 8 MINOR (all applied) | **Review fixes applied:** US-020 bad-row scenario; BR-022 (brand normalisation, no comma, key) and BR-023 (full name); FR-003, FR-008 (filter rules and the US-002 brand scenario); FR-029 (multi-word search, US-001 brand scenario); FR-139 (alt text on product save) and the new FR-140 (page title and slug from the full name); FR-134 re-run clears empty optional cells (US-020 scenario); FR-036, FR-051, FR-133, FR-101, C-10, §6.1 Order line, the Must-set count. **Decisions taken that you may override:** the brand is placed after the name in the full name ("Lepak CM 11 Ceresit"); the template re-run clears optional cells (the opposite of FR-083); the brand filter stays Should. The plans in `plans/` and `research.md` were updated to match. Details of the v0.6 change: |
| 2026-12-07 | Developer feedback via `/rpi:iterate` (version 0.6: price required, name may include model or size, brand as optional text) | Reviewed in the row above | **Struck through:** FR-136 (no Brands collection). **Changed:** FR-076 (brand is optional text; the name may include a model or size; price required with help text), FR-003 and FR-008 (brand filter built from the distinct brand texts present, grouped ignoring case and diacritics), FR-013, FR-021, FR-034, FR-049, FR-052 (brand shown when filled in), FR-074, FR-134, FR-135 (no Brendovi sheet, free-text "brend" column), FR-139, US-013, US-020, §2.3, §6.1, C-10, Dep-1, Q-17, the traceability matrix. Price remains required, as in 0.5. |
| 2026-12-07 | Developer feedback via `/rpi:iterate` (client call: Q-17 product data model, answers to Q-04, Q-10, Q-16, Q-26 to Q-29); rpi:requirements-reviewer on the changed sections | READY AFTER FIXES: 1 BLOCKER, 10 MAJOR, 14 MINOR | Version 0.5. **New:** FR-134 to FR-139, US-020. **Changed:** G-06 (500 products, seed import), FR-008, FR-021, FR-055, FR-074 to FR-076, FR-079, FR-082 to FR-087, FR-109, FR-111, FR-127, FR-131, NFR-007, NFR-011, NFR-012, C-10, Dep-1, RR-05, INT-007, §6.1. **Resolved questions:** Q-04, Q-10, Q-16, Q-17, Q-26 (Telegram), Q-27 to Q-29. **Decisions by the developer:** price stays required and the old price follows Q-08 (two parts of the Q-17 text were not taken over). **Decisions taken in review that you may override:** draft state is Must with "published on save" (FR-109); the seed runs against the production database after the FR-115 reset and refuses to run when orders exist (FR-134); public rules for subcategories (FR-138); the owner connects Telegram by pressing Start (FR-131). The BLOCKER and all MAJOR findings were applied, except two edits that are still open: **brand-filter details of FR-003 and FR-008 (finding 11)** and **the name rule versus the product page title and slug (finding 6, part: FR-100, FR-110, §6.1 order line)**. **Not applied (MINOR):** findings 13 to 24 except 12, 19 (partly) and 21. |
| 2026-12-08 | Developer decisions on open questions (version 0.9) | Not reviewed | **Added:** FR-145 (Should: daily anonymisation of orders older than the retention period, default 12 months, Administrator-only setting). **Changed:** §6.1 Order retention, Q-18 resolved. **Noted, not changed:** the developer decided on email-only notifications for now, so FR-127, FR-131 and INT-007 (Telegram, Should, Q-26) are built only if the owner explicitly confirms; Q-26 should be reopened with `/rpi:iterate` if that is final. Q-03 and the rest unchanged. Affected plan parts: Phase 12, §9 OQ-3 to OQ-5, privacy text in Phases 6 and 11c. |
| 2026-12-08 | Developer feedback via `/rpi:iterate` (version 0.8: drop the static preview); rpi:requirements-reviewer | READY AFTER FIXES: 0 BLOCKER, 8 MAJOR, 15 MINOR (MAJOR 1 to 8 applied; MINOR 9 to 11, 15 and 12 applied) | **Applied after review:** FR-105 rewritten (401 on everything except `/robots.txt` and `/health`, fail-closed via `PRELAUNCH_PROTECTION=off` on production only); new FR-142 (robots header and meta), FR-143 (robots.txt), FR-144 (health); US-019 scenarios (wrong credentials, anonymous order, setting missing, preview cannot open, switch off); gate item 7 and a "Go-live action" paragraph; C-05 (unpublish GitHub Pages) and C-06; NFR-018 verification; FR-103 and a US-017 scenario; §4.0 (FR-102 in both phases, FR-144 Payload phase). **Decision taken in review that you may override:** the placeholder-data phase is not deployed anywhere (option A); the admin sits behind the Basic login too. **Not applied (MINOR):** #12 to #14, #16 to #23 (research files and §1.5 note, review-log ordering, NFR-012 and NFR-026 wording, media access, G-02 note). **Changed originally:** FR-105 (now pre-launch protection: Basic auth, noindex, robots disallow), US-019, §4.0 (one delivery path, no S/P split; FR-106 and FR-107 no longer "P only"), §4.14 title, §1.4 (Static phase replaced), go-live definition, §2.1 item 5, gate item 7, FR-055, FR-103, G-05, NFR-018, C-05, A-13, Q-21 (superseded). Plan phases affected: 1a, 1b, 2, 3, 5, 6, 7, 7b, 9, 10a, 11c; ADR-001, ADR-006; CI; §2.4 env matrix. |
| 2026-12-08 | Developer feedback via `/rpi:iterate` (version 0.7); rpi:requirements-reviewer on the changed sections | READY AFTER FIXES: 0 BLOCKER, 5 MAJOR, 5 MINOR | **Changed:** FR-099 (Editor edits title and body, no level-1 heading), new FR-141 (no create, delete or slug change by the Editor), §3 role table, §3.1 (new row; nobody changes the page set or URLs, the seed creates the pages), FR-074 wording, §6.1 Info page, §4.0, traceability matrix. FR-074 and US-011 already gave the Editor edit rights for page text. **Applied:** reviewer findings 1, 2 (partly), 3 (FR-141; US-016 scenarios added), 4, 6 to 9. **Not applied, open for you:** #5 (delivery and payment terms are editable in both site settings and the `/dostava` and `/uslovi-kupovine` bodies, with a risk of conflicting legal text; recommended fix: site settings as the single source, inserted into those pages), the empty or duplicate title rejection rule of #2, new FR-142 (the seed creates the fixed pages) of #10, and whether the owner may edit approved legal texts after go-live (then FR-117 should be Must). Affected plan parts: Phase 7 (access, slug read-only, `access.test.ts`, editor toolbar without H1), Phase 9, Phase 11c step 10, ADR-005, §3 `pages`. |
| 2026-12-06 | Developer feedback via `/rpi:iterate` (client call: a catalogue with order requests and no stock); one rpi:tech-researcher run on Viber and other notification channels (`notes/tech-researcher-notifications.md`); rpi:requirements-reviewer on the changed sections | READY AFTER FIXES: 1 BLOCKER, 15 MAJOR, 20 MINOR | Version 0.4. **Struck through:** FR-018, FR-047, FR-048, FR-050, FR-054, FR-092, BR-007, BR-019, NFR-035, A-04, A-06, RR-03. **New:** FR-126 to FR-133, BR-020, BR-021, A-14, RR-05, INT-007, G-08, §1.5, Q-26 to Q-29. **Rewritten:** the vision, scope, MVP cut, go-live gate, product card and page, cart, order form, order email, admin products, orders and settings, CSV import, structured data, static preview, BR-002 to BR-006 and BR-008, NFR-004, NFR-007, NFR-016, NFR-020, NFR-021, NFR-029, NFR-034, C-04, C-08 to C-10, C-12, A-03, A-08, A-13, Dep-1, Dep-2, RR-01, RR-02. **Questions resolved:** Q-03, Q-05 to Q-09, Q-11 to Q-15, Q-19 to Q-25; Q-02 and Q-17 partly. All BLOCKER and MAJOR findings applied; the blocker (`CLAUDE.md` and the plans out of date) was already fixed before the review ran. All MINOR findings applied, except a "send test message" action for the second channel (not added). **Decisions taken that you may override:** the word and route "zahtev" and `/zahtev` everywhere; the header count is the number of lines, and adding a product already in the cart adds to its line; quantities accept "," or "." and reject "1.200" as ambiguous (maximum 99999,99); the minimum quantity is stored but hidden (Q-28); the unit price is rounded to whole RSD and shown on cards, rows and the product page (Q-28); the second channel is Should and channel-neutral, with a message that holds no customer data; pickup is assumed to exist (Q-27); the empty-notification-address warning is Must (FR-132); the public static site carries no robots.txt of its own, because GitHub Pages serves a project site from a sub-path; products that are not flagged are reported as InStock in structured data; the legal reading of ZET Art. 14 in Q-05 is the client's and no lawyer has checked it. |
| 2026-12-09 | Developer feedback via `/rpi:iterate` (security review: SQL injection and similar attacks) | READY AFTER FIXES: 0 BLOCKER, 12 MAJOR, 14 MINOR (all MAJOR applied) | **Version 0.10. New (security):** NFR-036 (injection and query parameters), NFR-037 (output escaping and XSS), NFR-038 (security headers and CSP), NFR-039 (session cookie and CSRF), NFR-040 (upload content checks and SSRF), NFR-041 (order size and global abuse limits), NFR-042 (admin access, Should), NFR-043 (email header injection), NFR-044 (spreadsheet injection), NFR-045 (dependency patching), NFR-046 (database, backup and error-message hardening), NFR-047 (no public order lookup), NFR-048 (scan before go-live), NFR-049 to NFR-051 (no anonymous writes, client IP, API surface), NFR-052 to NFR-054 (Should: event log, session lifetime, incident runbook), NFR-055 (second factor, split from NFR-042, which is now Must); RR-06; Q-30 (CAPTCHA, default no). **Already covered and unchanged:** NFR-010, NFR-012, NFR-034, FR-044 to FR-046, FR-105, NFR-011. **Decisions taken that you may override:** no CAPTCHA at launch (Q-30); a second factor is Should, not Must, because Payload's support must be checked; the dependency patch window is 7 days (48 hours for critical advisories). Affected plan parts: Phase 0 (spikes S9, S10), 1a (CI audit), 3, 5, 7.1, 7.2, 10a, 11b, new ADR-008. | **Reviewer MAJOR fixes applied:** CSP detail and HSTS on production only (NFR-038), scan with credentials and production re-check (NFR-048), no GET change except with `CRON_SECRET` (NFR-039), accept-and-flag instead of blocking at 100 orders an hour (NFR-041, overridable in Q-30), allow-list and storage feasibility (NFR-046), literal LIKE wildcards (NFR-036), signature-only upload check (NFR-040), C-01 allows security releases. **Not applied (MINOR):** the Must-set count in §2.2 (now about 32 of 47 NFRs are Must, update on the next pass), FR-146 change attribution (not added; ask if wanted), review-row ordering is as the table (newest rows are not sorted). Product-owner questions left open: who patches after hand-over (NFR-045), whether the owner accepts TOTP (NFR-055), who signs scan findings. |
| 2026-12-09 | Developer answers to the security governance questions (version 0.11) | Not reviewed (small change) | **Changed:** NFR-045 (the developer patches monthly, and within 7 days or 48 hours for security releases; the owner manages content only), NFR-055 (now **Must** for the Administrator role, Editor optional and off by default; fallback if Payload lacks TOTP), NFR-048 (the developer alone signs off scan findings). **Resolved:** the three open product-owner questions of the 2026-12-09 review. Affected plan parts: spike S10, Phase 7.3 (TOTP for Administrator), Phase 11b (sign-off, maintenance runbook), `docs/runbooks/patching.md`. |
| 2026-12-09 | Developer decision (version 0.12) | Not reviewed (wording only) | **Changed:** NFR-045 now keeps audit exceptions in the committed `audit-ci.jsonc` allowlist (reason and review date within 30 days) instead of `docs/runbooks/`; this removes the deviation logged in plan v0.7. |
| 2026-12-16 | Developer feedback via `/rpi:iterate` (version 0.13; contradiction found in plan Phase 1b); rpi:requirements-reviewer on the changed sections | READY FOR PLANNING: 0 BLOCKER, 0 MAJOR, 5 MINOR (all applied) | **Changed:** US-002 scenarios "Filter by availability and price and keep it in the URL" and "No results". A category of 24 products has no page 2 at 24 products per page (FR-002), so both scenarios now use a category with 30 products, the same set as the "Page size" scenario. **Review fixes:** the first scenario's Given requires a flagged product and one above 1000 RSD and its Then checks they are gone; the reset check also asserts the default order and a URL without `strana`, `sort`, `dostupno`, `cenaOd`, `cenaDo` (FR-009); US-017 "Filter variants" names a 30-product category so page 2 exists; C-10 now requires a 30-product category with those edge cases. No ID changed. **Affected plan parts:** Phase 1b placeholder step (the note "US-002's '24 products … page 2' wording is inconsistent … log it for `/rpi:iterate`" can go), Phase 3 E2E flow 1 (`e2e/flows.spec.ts` says "category with 24+ products"; make it the 30-product fixture category `izolacija`, because the reset check needs exactly 24 + 6), the Phase 3 FR-102 E2E and US-017 SEO E2E (page 2 of the same category), and the plan's §10 "Still open" note (now resolved). The placeholder data needs no change: "Izolacija" has exactly 30 products, 2 flagged and prices from 120 to 4590 RSD. |
| 2026-12-24 | Developer host decision (version 0.14; plan v0.10 §1.2 decision 6) | Not reviewed (wording change, no new requirement) | **Changed:** C-04 allows data in the EU or Serbia, records the chosen hosts (preview Cloud Run + Neon + R2, production Metoda VPS 2, media on R2) and allows temporary developer-owned preview accounts; FR-071 also names file storage and the country where each provider stores data; NFR-032 defines "the same configuration" as the same image and runtime variables, the host may differ; C-12 fallbacks follow the plan's host checks H1 to H5; Q-02 now asks only for approval of the Metoda cost; A-14 stays at about 500 products (confirmed). No ID changed. **Affected plan parts:** §10 v0.10 entry (deviations resolved), Phase 6/9 privacy text (FR-071 country line, client approval under C-08). |
