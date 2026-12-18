---
title: "Implementation Plan — PREGMAT webshop redesign + Payload CMS"
slug: pregmat-redesign-payload
phase: plan
status: in-progress      # draft | reviewed | approved | in-progress | done
version: 0.9
date: 2026-12-16
inputs: [requirements.md, research.md]
next: /rpi:implement
---

# Implementation Plan — PREGMAT webshop redesign + Payload CMS

## 1. Overview

PREGMAT is a Serbian construction-materials catalogue with non-binding order requests ("zahtev"). About 500 products at most and about 5 requests a week. Customers are contractors on 390 px phones. The owner has basic computer skills.

The existing Lovable/Next.js 15 single page is rebuilt as **one server-rendered Next.js application on `main`** (decision 2026-12-08: the static GitHub Pages preview and the S/P split of requirements C2 are dropped; requirements v0.8), in these steps:

1. **Phase 0, platform spike.** Proves that Next 16 + React 19 + Node 24 + Payload 3.94 work together before any real code depends on them.
2. **Placeholder-data phase (phases 1–6).** The redesign as a server-rendered app that reads bundled placeholder data through `services/*`, with the pure catalogue engine, cart and form logic that the Payload phase reuses. It runs only on the developer's machine (no public deployment); the order submit is a Server Action mock that stores nothing.
3. **Payload phase (phases 7–11).** Payload (admin, database, images), a pre-launch preview environment, seed and import, the data swap, orders with notifications, then hardening, production deploy and the **go-live gate** (G-04, requirements §2.2).
4. **After the gate (phases 12–13).** Should and Could items in the deferral order of requirements §2.2.

Delivery order is chosen for the earliest go-live: everything the owner needs daily (admin, catalogue, orders) comes before polish, and every Should item that is not on the gate waits until after it (A-03).

### 1.1 Scope of this plan

- **Covers:** every Must FR, NFR and BR (traceability in §7), plus the Should items that cost almost nothing because they share code with a Must item (marked "Should" in the phase text). Phases 12–13 cover the remaining Should and selected Could items.
- **Does not cover (Won't or not planned, requirements §2.3):** online payment, delivery cost calculation, B2B price tiers, customer accounts, Cyrillic or English versions (the data model stays ready, NFR-021), search suggestions, minimum quantity or step enforcement, stock counts, any email to the customer, price on request, a Brands collection, analytics and ads, dark-mode redesign, the admin CSV import and its error report (FR-082 to FR-084, FR-087, FR-088, FR-089), order line editing (FR-094), order export (FR-096).
- **Estimate (assumption, solo developer, AI-assisted):** phases 0–6 about 13 working days, phases 7–11 about 12.5 working days, so about 25 working days of development to the gate (after the review splits and Phase 7b). The gate also waits on the client (Dep-1, domain, legal approval, owner session). Estimates are in each phase header.

### 1.2 Decisions confirmed with the user

| # | Decision | Date |
|---|---|---|
| 1 | Delivery order: Phase 0 spike → server-rendered redesign on placeholder data → Payload → go-live gate. Revised 2026-12-08: no static export and no GitHub Pages preview; one server app on `main` from Phase 1 | 2026-12-08 |
| 2 | Local development with `docker compose` (Postgres + Mailpit) through Rancher Desktop (dockerd engine); Docker Desktop's free option is also acceptable | 2026-12-07 |
| 3 | Hosting is decided at the deploy gate (NFR-027, client approves the budget). Code is provider-neutral and container-buildable (NFR-025). Phase 11 contains neutral runbooks for Vercel Pro + Neon + R2 and for a VPS with Docker | 2026-12-07 |
| 4 | Should items (Telegram FR-127/131, email retry FR-113, order filters FR-093, grid/list toggle FR-010, related products FR-024, and so on) are built after the go-live gate; only the ones that share code with a Must item are pulled forward | 2026-12-07 |
| 5 | Phase outline (0–13) confirmed | 2026-12-07 |

Assumptions recorded without a user answer (change them through `/rpi:iterate` if wrong):

| # | Assumption | Verified in |
|---|---|---|
| A1 | Node 24 on the developer machine, in CI and in production | Phase 0 |
| A2 | The rate limiter is a database table (`order_attempts`), not an external store | Phase 10 |
| A3 | Storefront search runs in memory (`applyListQuery`) over the normalised `searchText`; the indexed column serves the admin list search (about 500 products) | Phase 9 (NFR-004) |
| A4 | Payload's `rsLatin` admin language, `like` semantics and `sr-Latn` as a locale code work as documented | Phase 0 |
| A5 | Hosting cost and the NFR-027 budget are the client's decision at Phase 11 | Phase 11 |
| A6 | One codebase on `main` throughout (no long-lived integration branch). Each phase uses a short feature branch that the developer merges locally into `main`. There is no GitHub Pages or static export at any point; nothing is public before the closed preview environment of Phase 7b (decision 2026-12-08, ADR-006) | Phase 1a |

## 2. Architecture

### 2.1 Context diagram

```mermaid
flowchart LR
  V([Visitor, 390 px phone]) --> Site["Next.js 16 app<br/>route group (site)"]
  O([Owner / Editor]) --> Admin["Payload admin /admin<br/>route group (payload)"]
  Dev([Developer]) --> Seed["scripts/seed.ts<br/>placeholder · catalog · reset"]
  Site --> Svc["services/* loaders<br/>+ lib/catalog pure engine"]
  Svc -->|"phases 1-6: bundled placeholder data"| Data["data/placeholder"]
  Svc -->|"phase 9 on: Local API"| Payload["Payload 3.94 Local API"]
  Admin --> Payload
  Seed --> Payload
  Payload --> DB[("PostgreSQL")]
  Payload --> S3[("S3-compatible storage<br/>R2 / MinIO / local disk in dev")]
  Site -->|"after() — order notification"| SMTP["SMTP email service<br/>Mailpit in dev"]
  Site -.->|"phase 12"| TG["Telegram Bot API"]
```

### 2.2 Solution structure

Single Next.js repository (no extra projects). A number in parentheses, for example `(7)`, is the phase that creates the item.

```
app/
  (site)/                      # root layout #1: <html lang="sr-Latn">, globals.css, next/font, SiteProviders
    layout.tsx  page.tsx  not-found.tsx
    kategorije/[slug]/page.tsx  proizvodi/[slug]/page.tsx  pretraga/page.tsx  akcije/page.tsx
    zahtev/page.tsx  zahtev/provera/route.ts (5)
    kontakt|dostava|reklamacije|privatnost|uslovi-kupovine|o-nama/page.tsx
    sitemap.ts (9)  robots.ts (7b)  health/route.ts (7b)
  (payload)/ (7)               # root layout #2: Payload admin + REST; no Tailwind, no site CSS
    layout.tsx  admin/[[...segments]]/page.tsx  admin/[[...segments]]/not-found.tsx  api/[...slug]/route.ts
components/                    # site components; components/ui = trimmed shadcn set
lib/
  catalog/    types, listParams, listQuery, search, brand, fullName, slug, unitPrice, format  (pure, no I/O)
  cart/       cartReducer, cartStorage, reconcileCart, priceLines          (pure)
  orders/     schema (Zod, shared client+server), phone, fingerprint, belgrade-year  (pure)
  time/       belgrade.ts                                                  (pure)
  messages/   sr.ts                                                        (Serbian system and validation texts)
services/                      # the ONLY data access for UI: productService, settingsService, pageService,
                               # cartCheckService, orderService ('use server': mock until phase 10, real after)
data/placeholder/              # C-10 placeholder catalogue generator, settings, banner, pages (phases 1-8 loaders, then seed only)
cms/ (7)                       # payload.config.ts parts: collections/, globals/, access/, hooks/, components/ (admin), i18n
payload.config.ts (7)
proxy.ts (7.3; pre-launch check added in 7b)                  # pre-launch protection (FR-105); lib/env.ts (1a), lib/seo/robots.ts (7b)
scripts/                       # seed.ts (7), check-ui-strings.ts (2), check-seo.ts (6), check-live.ts (11c)
e2e/                           # Playwright specs
tests/int/ (7)                 # Vitest integration tests against real Postgres
docker-compose.dev.yml (0)  Dockerfile (7b)  docs/runbooks/ (7b)
```

Dependency direction: `components` and `app` → `services` → (`lib/*` pure engine, and from Phase 9 the Payload Local API). `lib/*` imports nothing from `services`, `components` or Payload. Components never import `data/*` (CLAUDE.md).

### 2.3 Architecture decision records

#### ADR-001 — One pure catalogue engine before and after the Payload data swap
- **Context:** List, filter, sort, search, unit price and totals must behave identically on placeholder data (phases 1–8) and on Payload (FR-002 to FR-011, FR-026, FR-029, FR-030).
- **Decision:** All catalogue logic is pure TypeScript in `lib/catalog` and `lib/cart`. `services/productService.ts` holds only loaders: `listProducts(q)` keeps one signature; before Phase 9 it reads bundled placeholder data, after it does a Local API `find` of published products with explicit `select`. Both call `applyListQuery()`. Money is computed in integers (price × quantity in hundredths, rounded half up) to avoid float errors (BR-002; example: 1251 RSD × 2,5 = 3.128). Sorting uses `Intl.Collator('sr-Latn')`; whether lj, nj and dž sort as single letters is unknown, so a Vitest case pins the behaviour found in Phase 0. From Phase 3 every list page (`kategorije/[slug]`, `pretraga`, `akcije`) is a Server Component whose `page.tsx` awaits `searchParams` and renders on the server; filters are plain links and form controls that change the URL (no client-side list state, no `ListingClient`, no `generateStaticParams`). The pages are dynamic from the start (ADR-004), so the build needs no database.
- **Consequences:** + one tested implementation, server-rendered lists with correct URLs and canonicals from day one; the data swap (Phase 9) touches only `services/*`; − every page request recomputes the list in memory (about 500 products, negligible).
- **Alternatives considered:** SQL-side filtering after Phase 9 (two implementations, drift risk); client-only search forever (SEO and 500-row payload). Switch condition: more than about 5,000 products or NFR-004 failing.

#### ADR-002 — Two root layouts, no `app/layout.tsx`
- **Context:** The Payload admin must not receive site CSS, fonts or providers.
- **Decision:** `app/(site)/layout.tsx` and `app/(payload)/layout.tsx`. `globals.css`, `next/font` and `SiteProviders` are imported only in `(site)`. `SiteProviders` = `CartProvider` (versioned localStorage key, 30-day expiry, FR-035) + `CartUiProvider` (drawer open state) + one toaster (sonner kept, shadcn toast dropped). The cart drawer is mounted once, by the header. `/zahtev` is a server page with a client form island. TanStack Query is removed in Phase 1. `not-found.tsx` lives in `(site)`; addresses that match no route fall back to Next's default 404 (FR-064 is Should). The experimental `global-not-found` is **not used** (decision 2026-12-08); only the standard `not-found.tsx` routing.
- **Consequences:** + admin and site styling are isolated; − the site layout is not shared with the admin (intended).
- **Alternatives considered:** one root layout with conditional providers (leaks CSS, harder to debug).

#### ADR-003 — Order pipeline (real from Phase 10)
- **Context:** FR-044 to FR-053, FR-108, FR-126, FR-132, BR-004, BR-005. The stored order is the source of truth; email is a notification (C-09).
- **Decision:** A Server Action wraps a framework-agnostic `placeOrder(input, deps)` in `lib/orders`/`services`. `services/orderService.ts` is a `'use server'` module exporting `submitOrder` from Phase 5: until Phase 10 it validates with the shared schema and returns a clearly fake number (`TEST-0001`) while storing nothing; Phase 10 replaces the body with the real pipeline. Steps:
  1. Honeypot filled → return `{ok:true, number:null}`, store nothing (FR-044).
  2. Validate with the shared `lib/orders/schema.ts` Zod schema (phone FR-043, quantities BR-008, lengths NFR-034).
  3. Rate limit through an `order_attempts` table with `ipHash = HMAC(ip)`: more than 5 attempts in 10 minutes → reject (FR-045). Rows older than 30 days are deleted on submit (NFR-014). The client IP comes from a configurable `TRUSTED_IP_HEADER`.
  4. One transaction (`payload.db.beginTransaction`, pass `req`): duplicate check on unique `submissionId` and on a fingerprint within 60 s (FR-108); reload products by id with explicit `select`, abort if any is missing, in "Nacrt" or flagged (FR-046, FR-126); pure `priceLines()` for rounding and total (BR-002); order number by `INSERT INTO order_counters(year,last) VALUES($y,1) ON CONFLICT(year) DO UPDATE SET last = order_counters.last + 1 RETURNING last` with `$y` from the pure `belgradeYear(now)` (NFR-033); save the order with line snapshots and a nullable product relation (FR-081, BR-015).
  5. Commit, then `after(() => notify(orderId))`, and return `{number, lines, total}`.
- Notification state lives on the order: `emailStatus` (pending | sent | failed), `emailAttempts`, `emailError`, and the same three for Telegram. "Email nije poslat" means `emailStatus != sent`. FR-132: an empty notification address marks the order failed at once.
- **Unknown (U):** running raw SQL on the same transaction through the adapter's Drizzle instance. Phase 0 spike S4 decides. Fallback: read the highest number of the year through the Local API inside the transaction and insert `last+1` with a unique constraint on (year, number), retrying up to 3 times on conflict. Gaps are then impossible and reuse too.
- **Consequences:** + no lost orders, no blocking on email; − Server Action plus Local API are tied to Next (acceptable, the logic itself is framework-free).
- **Alternatives considered:** a REST endpoint (more surface for NFR-011), a queue (overkill at 5–10 requests per week).

#### ADR-004 — Dynamic rendering, no data cache, explicit access rules
- **Context:** NFR-006 (a change shows within 60 s) and NFR-011 (no data leaks). The catalogue is small.
- **Decision:** Public pages render dynamically with no data cache, de-duplicated per request with `React.cache`. `cacheComponents` is not enabled. The build needs no database (verified in Phase 0). If NFR-003 fails, switch to tagged caching: tags `catalog` and `settings`, `revalidateTag(tag, {expire: 0})` in `afterChange`/`afterDelete` hooks and `context.skipRevalidate` from the seed script.
- **NFR-011:** the real exposure is Payload's automatic REST and GraphQL endpoints. Every collection gets explicit access rules: `products.read` for anonymous visitors returns only published products; `orders`, `users`, `order_counters`, `order_attempts` allow no anonymous access; GraphQL is disabled; storefront reads use `overrideAccess: false` and explicit `select`.
- **Cart check (FR-036):** `GET /zahtev/provera?ids=…`, a route handler outside `/api/*`, at most 100 ids validated by Zod, one `find` with `id in`, `overrideAccess: false`, `select {id, sku, slug, name, brand, unit, packaging, price, outOfStock}`, `Cache-Control: no-store`. A missing product is marked "Proizvod više nije dostupan". A pure `reconcileCart(cart, snapshot)` is used from Phase 5; until Phase 9 the same route handler answers from the bundled placeholder data (`getCartSnapshot`), afterwards from Payload.
- **Consequences:** + simple, always fresh; − every request hits the database (fine for the volume).
- **Alternatives considered:** ISR or tagged cache from the start (extra invalidation bugs).

#### ADR-005 — Data-model choices fixed now
- **Localization:** one locale `sr-Latn`, fallback on. Localize exactly the NFR-021 fields; slug, šifra, brand, `searchText`, prices and flags are not localized.
- **Categories:** `parent` field `filterOptions` shows only top-level categories; a `beforeChange` check rejects a parent that has a parent, itself as parent, and a parent given to a category that has children (FR-137); a `beforeDelete` hook counts products and subcategories (FR-111).
- **Search:** hidden, non-localized, indexed `searchText` built in `beforeChange` from name, brand and šifra through `lib/catalog/search.ts`; added to `admin.listSearchableFields`.
- **Draft state:** a plain select `objavljen` | `nacrt` (default `objavljen`, indexed), not Payload drafts (FR-109). Versions are enabled only on `pages` (FR-117).
- **Media:** WebP sizes thumb 200 w, card 480 w, gallery 1200 w, original kept; allowed types JPG, PNG, WebP, PDF; limit 10 MB (FR-079, NFR-034). On Vercel `clientUploads` is used; whether sharp still runs there is unknown (U, Phase 11).
- **Orders access:** Editor and Administrator can read and update; nobody can create through the API; only the Administrator can delete (BR-016). Field-level update rights are Administrator-only except `status` and `internalNote`. A `beforeChange` hook enforces BR-006 transitions by role. FR-090/091 (row highlight, confirmation dialog) need custom admin components.
- **Info pages and settings (decision 2026-12-08, revised the same day to match requirements v0.7):** a `pages` collection with seeded fixed slugs (the six legal and info pages). The Editor can **read and update the title and body** of these pages (FR-099, US-011) but cannot create or delete them or change their slugs (`access.create` and `access.delete` are false for everyone, the seed uses `overrideAccess`; the `slug` field is read-only for the Editor). The Editor can edit all of `siteSettings` (contact and footer details, company data, trust bar, hero texts, payment, delivery and submit texts, pickup switch, `mapUrl` with the help text "Link iz Google mapa (Podeli → Kopiraj link)"; FR-097), the promo banner, `notifications.orderEmail` and, from Phase 12, `notifications.telegramEnabled` (FR-131). `telegramChatId` has `access.update: () => false` for every user and is written only by the webhook through the Local API with `overrideAccess: true`; the admin shows it only as the status "Telegram povezan". Globals: `siteSettings`, `promoBanner`, `notifications`.
- **Seed:** `scripts/seed.ts` with modes `placeholder` (FR-116, sets `isTestData`), `catalog --file --images` (FR-134) and `reset` (FR-115). Run from the developer machine against the target database and storage. Excel is read with `read-excel-file` (MIT); the FR-135 template is built by hand in Excel with dropdowns. exceljs (inactive) and SheetJS (stale on npm) are not used.
- **B2B readiness:** `price` stays a plain integer now; tiers can be added later as an array (CLAUDE.md "Future features").

#### ADR-006 — One server application on `main`, no static export, closed pre-launch environments
- **Context:** `main` auto-deploys a static export to GitHub Pages today. Decision 2026-12-08: drop the static preview and the Payload/frontend branch split; everything lives in one codebase on `main`, built from Phase 1 as a standard Node.js server application, with `/admin` and `/api` next to the frontend (requirements v0.8: FR-105, C-05, A-13).
- **Decision:** All phases use short feature branches that the developer merges locally into `main`. There is no `payload` integration branch, no `output: 'export'`, no `basePath` and no GitHub Pages deployment. **Phase 1a removes the static export and the Pages workflow** (the user disables Pages in the repository settings). Nothing is deployed publicly until Phase 7b, when a preview environment (NFR-032) is deployed from `main`; preview and pre-launch production run under the fail-closed pre-launch protection (Basic auth on everything except `/robots.txt` and `/health`, `noindex`, `robots.txt` disallowing all; FR-105, FR-142 to FR-144, US-019), which is switched off only by `PRELAUNCH_PROTECTION=off` on production at the go-live action after gate item 7. CI builds and tests the one app on every push (§5).
- **Consequences:** + one codebase and one CI, no throwaway static tooling, server rendering from the start; − no public preview of the redesign before Phase 7b (show progress through a local run, screenshots or a temporary closed deployment), and the client sees the shop only on the preview environment.
- **Alternatives considered:** a long-lived `payload` branch (two CI configurations, merges); a static preview on GitHub Pages in phases 1–6 (throwaway `build:static`, `preview:static` and static-preview tests, and a second data and order path to maintain).

#### ADR-007 — Email through SMTP (nodemailer adapter)
- **Context:** The email provider is chosen at the deploy gate (C-09: Resend, Postmark or Brevo); development needs a mail catcher.
- **Decision:** `@payloadcms/email-nodemailer` with an SMTP transport read from environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`). Mailpit in dev; any of the three providers' SMTP relays in production. The same adapter sends admin password resets (FR-124).
- **Consequences:** + provider-neutral, no code change when the provider is chosen; − SMTP gives less delivery detail than an HTTP API (the order stays the source of truth, C-09).
- **Alternatives considered:** a vendor adapter (`@payloadcms/email-resend`) locks the code to one provider before the budget decision.

#### ADR-008 — Security baseline (added 2026-12-09, requirements NFR-036 to NFR-055)
- **Context:** The developer wants the site safe against SQL injection and similar attacks. Payload and Drizzle already use bound parameters, so the real risks are the places where the code leaves the framework: hand-written SQL, URL parameters reaching queries, JSON-LD and rich text, email headers, uploads, headers and old dependencies.
- **Decision:**
  1. **Queries:** no string-built SQL (the order counter of ADR-003 passes `$y` as a bound parameter, and so would any `like` fallback of ADR-001). `parseListParams()` (Phase 3) is the only gate between the URL and `applyListQuery`: it allow-lists `sort`, bounds `strana` and `q` (length ≤ 100), and parses prices as numbers. Payload `where` objects are built only from parsed values. The `/zahtev/provera?ids=` route accepts ids matching `^\d+$`, at most 100.
  2. **Output:** one `JsonLd` component (the only `dangerouslySetInnerHTML`, `\u003c` escaping) and one `RichText` serializer with a node and link-scheme allow-list; ESLint `react/no-danger` set to error outside `JsonLd`. `escapeHtml()` in `lib/orders/notify.ts`.
  3. **Headers and CSP:** all security headers, including HSTS, are set in `proxy.ts` from `getServerEnv()` at request time (`next.config.ts` sets none, because its headers are fixed at build); the CSP is built by the pure, unit-tested `lib/security/csp.ts` `buildCsp({nonce, isDev, area, mapEnabled})` and applied there (`proxy.ts` is created in Phase 7.3 and extended in 7b), with `'unsafe-eval'` only in development, `CSP_MODE=enforce|report-only` (report-only only on preview until 11b), and `img-src` including the bucket host only when direct storage URLs are used. A nonce forces dynamic rendering (already true, ADR-004); no ISR or `cacheComponents` while it is used. **HSTS** is one rule: `HSTS_ENABLED=1` adds `max-age=31536000` (no `includeSubDomains`, no `preload` without the client's written confirmation that every subdomain serves HTTPS); it is set on production in 11c right after cutover step 3, followed by a restart or redeploy (TLS verified). Check the current Next.js CSP guide and Payload admin needs in spike S9.
  4. **Defence in depth for pre-launch protection:** `lib/security/prelaunch.ts` `assertPrelaunchAccess(headers)` (constant-time compare with `crypto.timingSafeEqual`) is shared by `proxy.ts` and called directly in `submitOrder`, a wrapper around the Payload REST handlers, `zahtev/provera/route.ts`, `sitemap.ts`, `robots.ts` and both root layouts (`notFound()`), because layouts do not run for route handlers or Server Actions and a proxy or middleware bypass has happened before (CVE-2025-29927). Unit test `tests/unit/prelaunch-dib.test.ts` calls each entry point without credentials. Confirm in S9 that `proxy.ts` runs on the Node.js runtime.
  5. **Order endpoint limits:** `lib/orders/limits.ts` holds one config object (honeypot name, per-IP 5 per 10 minutes, global 100 per hour, 100 lines). The 100 KB body limit is enforced in `proxy.ts` for every `POST` with a `next-action` header outside `/admin` (Server Actions resolve by action id, not by path): `content-length` above 102400 gives 413; a missing length passes through and the global limit is the backstop, while the global `serverActions.bodySizeLimit` stays at a value spike S9 proves safe for the Payload admin (start at `1mb`; confirm the key in the Next 16 docs). The client IP is the single value of the header the edge overwrites (`TRUSTED_IP_HEADER`), never the leftmost `X-Forwarded-For` entry in production.
  6. **Uploads:** `Media.beforeValidate` hook reads the first bytes (the `file-type` package) and rejects a mismatch; allows JPG, PNG, WebP, PDF; `sharp` `limitInputPixels` 50 MP; Payload URL upload (`pasteURL`) switched off or allow-listed (check the option in the pinned version, spike S10).
  7. **Supply chain:** `npm ci`; `audit-ci` (`audit-ci.jsonc`, `high: true`, an `allowlist` of `GHSA-…` ids each with a reason and a review date within 30 days) replaces the raw `npm audit` step, which has no exception mechanism; **[HUMAN]** enable Dependabot alerts and security updates in the repository settings; `.github/dependabot.yml` with `groups` for security updates; `docs/runbooks/patching.md` (written in 7b; monthly maintenance run by the developer, 7 days for security releases and 48 hours for critical ones; the owner does no patching; Dependabot pull requests are read and merged locally on a branch). `audit-ci.jsonc` sets `skip-dev`; exceptions live in its allowlist with reason and expiry (matches NFR-045 v0.12).
  8. **Verification:** `tests/int/injection.test.ts`, `tests/unit/security.test.ts`, `e2e/headers.spec.ts`, and the ZAP baseline on the preview environment (Phase 11b).
  9. **Admin second factor (NFR-055, Must for the Administrator; sub-phase 7.4):** use the native or a maintained open-source TOTP found in S10; otherwise a `totpSecret` field (encrypted with `PAYLOAD_SECRET`, hidden, admin-only) plus a verify step after the password login. Wrong codes go through the `login_attempts` limiter (5 wrong codes lock for 10 minutes). `seed:admin` prints the `otpauth://` URI once; recovery is `seed:admin --reset-totp` run with database access. The E2E Administrator uses a known test secret and `otplib`. Editors stay optional and off by default. If this does not fit S10's budget, record the exception in §10 and in `security-check-<date>.md`.
  10. **Client key (NFR-050):** pure `lib/security/clientKey.ts` `clientKey(ip)`: IPv4 as is; IPv6 normalised and cut to its /64 prefix; the result goes into `HMAC(IP_HASH_SECRET, key)` for both limiters. Tests: `2001:db8:1:2::1` and `2001:db8:1:2:ffff::9` give one key, another /64 another.
- **Consequences:** + each threat has one owner module and one test; − a nonce CSP makes pages dynamic (already true, ADR-004) and can break the Payload admin until tuned, which costs about half a day in Phase 7.
- **Alternatives considered:** a Web Application Firewall in front (Cloudflare) — useful, but host-dependent and not a replacement for the code controls; decide at the Phase 7b host choice. A CAPTCHA — deferred (Q-30, NFR-013).

### 2.4 Cross-cutting concerns

| Concern | Approach | Phase introduced |
|---|---|---|
| Authentication / authorisation | Payload auth, roles `admin` and `editor`; Editor limited by collection `access` and `admin.hidden`; password ≥ 12 characters, 5 failed logins lock for 10 minutes (NFR-010); visitors anonymous | 7 |
| Validation and error handling | One Zod schema in `lib/orders/schema.ts` for client and server; Serbian messages in `lib/messages/sr.ts`; Server Action returns `{ok:false, code, fieldErrors?}` with codes `validation`, `rate_limited`, `unavailable`, `server_error` | 5 (schema), 10 (server) |
| Logging / tracing | `console` structured JSON logs with time and order number for order, email and Telegram failures (NFR-026); uptime probe on `GET /health` | 10, 11 |
| Configuration and secrets (see the variable matrix after this table) | `.env.local` only; `.env.example` lists `DATABASE_URI`, `PAYLOAD_SECRET`, `S3_*`, `SMTP_*`, `EMAIL_FROM`, `TRUSTED_IP_HEADER`, `IP_HASH_SECRET`, `TELEGRAM_BOT_TOKEN`, `CRON_SECRET`, `APP_ENV`, `PRELAUNCH_PROTECTION`, `PRELAUNCH_USER`, `PRELAUNCH_PASSWORD`; secret scan in CI (NFR-012) | 1 |
| Localisation / time zones / currency | `<html lang="sr-Latn">`; all UI text Serbian Latin; `Europe/Belgrade` in `lib/time/belgrade.ts` for order year, banner end and displayed timestamps (NFR-033); integer RSD, `1.200 RSD`; quantities `2,5 m²` (BR-018, BR-021) | 1 |
| Caching | None by default (ADR-004); `React.cache` per request | 9 |
| Background jobs | `after()` for the first notification (10); Payload jobs `retryNotifications` with `autoRun` on a container or a cron hitting the jobs endpoint on serverless (12) | 10, 12 |
| Accessibility | Tokens with contrast test (NFR-017), 44 px controls test (NFR-016), axe in Playwright (NFR-015) | 2, 6 |
| Privacy | No third-party requests except the map after consent (NFR-013); IP stored only as HMAC hash, deleted after 30 days (NFR-014) | 6, 10 |
| Security baseline | ADR-008: parameterised queries and a parsed-parameter gate, output escaping, headers and CSP, upload content checks, order limits, dependency audit | 0, 1a, 3, 4, 5, 7.3, 7b, 9, 10a, 11b/11c, 12 |

**Environment variable matrix (F13).** `lib/env.ts` validates it with Zod; a production start fails fast on a missing variable. `.env.example` lists every name.

| Variable | Dev | CI | Preview / production | Note |
|---|---|---|---|---|
| `DATABASE_URI` | docker compose Postgres | service container | host secret | |
| `PAYLOAD_SECRET` | any dev value | dummy repo secret | host secret | |
| `SITE_URL` | `http://localhost:3000` | same | the real origin | sitemap, admin link in the email (FR-052), Payload `serverURL`, `csrf`, `cors` |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | unset (local disk) | unset | host secret | |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Mailpit 1025 | Mailpit service | provider relay | |
| `IP_HASH_SECRET`, `TRUSTED_IP_HEADER` | dev value, `x-forwarded-for` | same | host secret, the host's exact header | if the header is missing in production, startup fails (`lib/env.ts`) |
| `CRON_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` | unset | unset | host secret | phase 12 |
| `APP_ENV`, `PRELAUNCH_PROTECTION`, `PRELAUNCH_USER`, `PRELAUNCH_PASSWORD` | `APP_ENV=local`, others unset | `APP_ENV=ci`, others unset (a dedicated test sets them) | `APP_ENV=preview` or `production`; `PRELAUNCH_USER` and `PRELAUNCH_PASSWORD` (≥ 16 random characters) set; `PRELAUNCH_PROTECTION=off` **only** on production at the go-live action | FR-105 (fail-closed): the protection is inactive only when `APP_ENV` is `local` or `ci`, or `APP_ENV=production` and `PRELAUNCH_PROTECTION=off` exactly; a missing `APP_ENV`, an unknown value or a missing credential keeps it active. While active, `proxy.ts` answers 401 with a Basic challenge and the body "Sajt je u pripremi." to every request without valid credentials (pages, `/admin`, `/api/*`, Server Actions, files, `/sitemap.xml`), exempting only `GET /robots.txt` (`Disallow: /`) and `GET /health`; every response carries `X-Robots-Tag: noindex, nofollow` and pages one `noindex, nofollow` robots meta (FR-142). Built in Phase 7b |
| `TEST_ORDERS_TOKEN` | unset | unset | **preview only, never production** | header `X-Test-Orders` skips the FR-045 rate limit for load scripts; ignored when the variable is unset (unit-tested) |
| `DATABASE_URI_MIGRATE`, `HSTS_ENABLED`, `CSP_MODE` | migrate = same as `DATABASE_URI`; HSTS unset; `enforce` | same | migrate = owner role; `HSTS_ENABLED=1` on production after TLS; `CSP_MODE=report-only` allowed on preview until 11b | NFR-046, NFR-038 |

### 2.5 Conventions for implementers

- Branch per phase (`feat/<short-name>`, spike `spike/platform`). **Never commit, push, merge or delete unless the user asks.** Do not read or print `.env*` values.
- Code, identifiers and comments in English; everything a visitor or the Editor sees is Serbian Latin with diacritics. Never write "korpa" in the UI (NFR-020).
- No implicit `any`. No hard-coded colours in components; add a token. Placeholder content carries the text `[PLACEHOLDER` (BR-014).
- Components never import `data/*`; they call `services/*`.
- Check current docs (context7 or web) before using any Payload, Next or provider API from memory (CLAUDE.md).
- npm scripts that this plan relies on (created in the phase shown): `lint` (1), `typecheck` (1), `test` (1), `test:coverage` (1), `build` (1), `start` (1), `check:strings` (2), `test:e2e` (2), `check:seo` (6), `check:live` (11c), `db:up`, `db:down` (1), `test:int` (7), `seed:placeholder`, `seed:catalog`, `seed:reset` (8), `migrate` (7).

## 3. Data model

Phases 1–8 use the TypeScript types in `lib/catalog/types.ts` over bundled placeholder data. From Phase 9 the app stores the same shapes in PostgreSQL through Payload collections (all labels and help texts in Serbian).

```mermaid
erDiagram
  CATEGORIES ||--o{ CATEGORIES : "parent (max 2 levels)"
  CATEGORIES ||--o{ PRODUCTS : contains
  PRODUCTS }o--o{ MEDIA : "images (0-8, ordered)"
  ORDERS ||--|{ ORDER_LINES : "lines (snapshots)"
  ORDER_LINES }o--o| PRODUCTS : "optional reference"
  ORDER_COUNTERS ||--o{ ORDERS : "numbers by year"
  USERS }o--o{ ORDERS : "reads/updates (Editor, Admin)"
  PAGES
  SITE_SETTINGS
  PROMO_BANNER
  NOTIFICATIONS
  ORDER_ATTEMPTS
```

| Entity | Key fields | Constraints / indexes | Notes |
|---|---|---|---|
| `users` | email, password, `role` (`admin` \| `editor`) | email unique; `maxLoginAttempts` 5, `lockTime` 10 min; password min 12 | Editor created by Administrator (FR-112) |
| `categories` | name (L), slug, `parent` (self, optional), image, icon, description (L), sortOrder, `isTestData` (hidden) | slug unique (case-insensitive, BR-011) across all categories; at most 2 levels; delete refused while products or subcategories exist | FR-075, FR-137, FR-111 |
| `products` | `sku`, name (L), slug, category (required), brand, unit, packaging (L), packageQty, packageQtyUnit, price (int), oldPrice (int), `outOfStock`, description (L rich text), specs[] (label L, value L), images[] (media, alt L), ean, minQuantity, quantityStep, seo.title (L), seo.description (L), `status`, `searchText`, `skuKey`, `isTestData`, datasheet (phase 13) | `skuKey` = lower-cased šifra, unique (BR-011); slug unique; index on `status`, `searchText`, category; brand ≤ 40 chars, no comma, trimmed (BR-022); price ≥ 1 integer | no stock quantity (BR-003); min quantity and step stored, not enforced |
| `media` | file, alt (optional, hidden), sizes thumb/card/gallery (WebP), `isTestData` | mime JPG, PNG, WebP, PDF; ≤ 10 MB | FR-079, NFR-034 |
| `pages` | slug, title (L), body (L rich text), versions (max 10) | slug unique, fixed set `kontakt, dostava, reklamacije, privatnost, uslovi-kupovine, o-nama`; Editor can update title and body, but cannot create, delete or re-slug (decision 2026-12-08, requirements v0.7) | FR-066, FR-099, FR-117 |
| `siteSettings` (global) | phone, email, shopAddress, seatAddress, workingHours, companyName, companyRegNo (matični), pib, trustBar[] (L, ≤ 4, ≤ 40 chars), paymentText (L), deliveryText (L), pickupOffered, submitLabel (L), submitNote (L), heroTitle (L), heroSubtitle (L), mapUrl | defaults from FR-055, FR-106 | FR-097 |
| `promoBanner` (global) | active, title (L), text (L), image, link, endDate (date) | visible while active and endDate empty or ≥ today in Europe/Belgrade (BR-010) | FR-098 |
| `notifications` (global) | orderEmail, telegramEnabled, telegramChatId (hidden) | empty orderEmail → dashboard warning (FR-132) | Telegram fields used from phase 12 |
| `orders` | `number`, `status` (nova, potvrdjena, zavrsena, otkazana), customerName, phone, deliveryMethod, address, email, companyName, pib, note, internalNote, `estimatedTotal`, `submissionId`, `fingerprint`, `emailStatus/Attempts/Error`, `tgStatus/Attempts/Error`, `termsVersion`, `anonymisedAt`, `suspicious` (checkbox "Sumnjiv", read-only, default false; migration `0004_orders`), lines[] (product (nullable relation), sku, name, brand, packaging, unit, unitPrice, quantity, lineTotal) | `number` unique; `submissionId` unique; index on status, `createdAt`, fingerprint; no create via API | FR-049, FR-081, BR-015 |
| `order_counters` | `year` (unique), `last` | atomic upsert per ADR-003 | BR-005 |
| `order_attempts` | `ipHash`, `createdAt` | index (`ipHash`, `createdAt`); rows > 30 days deleted | FR-045, NFR-014 |
| `login_attempts` | `ipHash`, `createdAt` | index (`ipHash`, `createdAt`); rows over 30 days deleted on each login attempt; `access: () => false` for all operations (Local API with `overrideAccess`) | NFR-042, NFR-050, NFR-014 |
| `system_flags` | `key` (unique), `value`, `updatedAt` | `access: () => false`; holds `go_live_at` and `global_limit_hit_at` | M4, NFR-041 |

Migration strategy: Payload migrations from the first Payload phase (`payload migrate:create`, committed under `migrations/`); `push` is not used outside the spike. CI applies migrations to an empty Postgres service container before the integration tests. The deploy runs `payload migrate` before starting the app. Seed data is created by `scripts/seed.ts`, not by migrations.

## 4. API contracts

There is no hand-written REST API. The contracts below are the Server Action, the cart-check route, the generated metadata routes and the restricted Payload endpoints.

| Method | Route | Auth | Request | Response | Errors | Covers |
| POST | any Server Action outside `/admin` | none | body over 102,400 bytes | — | 413 from `proxy.ts` | NFR-041 |
| POST | `/api/users/login` | none | credentials | session cookie | 429 "Previše pokušaja prijave. Pokušajte ponovo za 10 minuta." after 20 tries per /64 in 10 minutes | NFR-042 |
|---|---|---|---|---|---|---|
| Server Action | `submitOrder(input)` in `services/orderService.ts` | none (anonymous) | `{ submissionId: uuid, customer: { name, phone, deliveryMethod: 'dostava'\|'preuzimanje', address?, email?, note?, company?: { name, pib } }, lines: [{ productId, quantity }], website: string (honeypot) }` — never a price | `{ ok: true, number: string \| null, lines: [{ name, brand?, sku, quantity, unit, lineTotal }], total }` (`number: null` for honeypot) | `{ ok:false, code:'validation', fieldErrors }`, `'rate_limited'` ("Previše zahteva…"), `'unavailable', productIds` (FR-126 text), `'server_error'` (FR-107 text) | FR-042 to FR-046, FR-049, FR-051, FR-108, FR-126 |
| GET | `/zahtev/provera?ids=1,2,3` | none | ≤ 100 ids (Zod) | 200 `[{ id, sku, slug, name, brand?, unit, packaging?, price, outOfStock }]`; products in "Nacrt" or deleted are absent; `Cache-Control: no-store` | 400 invalid ids | FR-036 |
| GET | `/sitemap.xml`, `/robots.txt` | none | — | categories, published products, info pages; robots references the sitemap and sets `noindex` rules per FR-102 | — | FR-102, FR-103 |
| GET | `/health` | none | — | 200 `{status:"ok"}` (checks the database with a trivial query) | 503 | NFR-008, NFR-025 |
| GET | `/api/products`, `/api/categories`, `/api/media`, `/api/pages`, `/api/globals/*` | anonymous read | Payload REST | products only with `status=objavljen`; no `/api/orders`, `/api/users`, `/api/order_counters`, `/api/order_attempts` | 401/403 for the latter | NFR-011 |
| POST | `/api/payload-jobs/run` (phase 12) | `Authorization: Bearer $CRON_SECRET` | — | runs `retryNotifications` | 401 | FR-113 |
| POST | `/api/telegram/webhook` (phase 12) | Telegram secret-token header | Telegram update | stores chat id on `/start`, 200 | 401 | FR-131 |
| `/admin/*` | Payload admin | Editor / Administrator login | — | Serbian Latin UI | — | FR-073 |

## 5. Test strategy

| Level | Tooling | What is covered | Run command |
|---|---|---|---|
| Unit | Vitest (node env; `@testing-library/react` + jsdom for a few components) | `lib/catalog`, `lib/cart`, `lib/orders`, `lib/time`, quantity stepper, placeholder invariants (C-10), theme contrast (NFR-017). Coverage ≥ 80 % lines on `lib/**` (NFR-022, Should) | `npm test`, `npm run test:coverage` |
| Integration | Vitest + real Postgres (`docker-compose.dev.yml`, CI service container) + Payload Local API | collections, access rules, hooks, `placeOrder`, rate limit, counter, seed script, REST probe (NFR-011) | `npm run test:int` |
| E2E | Playwright on Chromium, Firefox and WebKit (NFR-019); `@axe-core/playwright` | the three flows of NFR-023 (browse → filter → add → submit; flagged product; search without diacritics), header and tap targets (NFR-016), privacy capture (NFR-013), a11y (NFR-015), admin login and catalogue tasks, order flow | `npm run test:e2e` |
| SEO and live checks | `scripts/check-seo.ts` over a running app (`npm run build && npm run start`); `scripts/check-live.ts` (Phase 11c) | titles, descriptions, one h1, `lang`, canonical and noindex rules; at go-live no `[PLACEHOLDER` and no `noindex` outside FR-102 | `npm run check:seo`, `npm run check:live` |
| String scan | `scripts/check-ui-strings.ts` | English UI words and `korp` (NFR-020) | `npm run check:strings` |
| NFR | Lighthouse (mobile, simulated 4G) via the Chrome DevTools MCP or `npx lighthouse`; 100-request timing script; secret scan (`gitleaks`, if installable, else `git grep` patterns) | NFR-001/002/018/031, NFR-003, NFR-004, NFR-005, NFR-012 | recorded in the phase notes |

CI (`.github/workflows/nextjs.yml`, Node 24) runs on every push to any branch and on pull requests. **Phases 1a–6 (placeholder data, no database):** one `checks` job: install, `lint`, `typecheck`, `test`, `build` (the server build), `check:strings`, `test:e2e` (Playwright starts `npm run build && npm run start`), a secret scan. **From Phase 7:** the same job gains Postgres and Mailpit service containers, `migrate` plus the drift check, `build` also with `DATABASE_URI` unset, `test:int`, and an `e2e/global-setup.ts` that creates the Editor and Administrator test users through the Local API before `test:e2e` (three browsers; from Phase 8 `test:int` uses its own database `pregmat_int`, and `seed:reset -- --confirm && seed:placeholder` rebuilds the E2E database before `test:e2e`). In Playwright's `webServer` the CI command is `npm run start` (the job has already built). There are no static-export steps and no GitHub Pages jobs at any point. The `deploy-preview` job (7b) runs only on `main` after `checks` pass; `deploy-production` (11b) is a manually triggered, reviewed job (NFR-024).

## 6. Phases

> Rules: each phase leaves the solution building and all tests green. Do not start phase N+1 until phase N's manual verification is confirmed by a human. **After plan review (v0.2), phases 1, 10 and 11 are split and a phase 7b is added; the parts are separate phases with their own branch and human check** (order: 0, 1a, 1b, 2, 3, 4, 5, 6, 7, 7b, 8, 9, 10a, 10b, 11b, 11c, 12, 13). Section "Phase 1" below holds 1a (checkpoint 1A, about 1.5 days) and 1b (checkpoint 1B, about 2 days); "Phase 10" holds 10a (pipeline) and 10b (admin views); "Phase 11" holds only 11b (operations hardening) and 11c (cutover and gate), because the hosting and preview work (old 11a) moves to Phase 7b. Tasks that only a human can do are prefixed **[HUMAN]**; an agent writes the spec or checklist for them and never fakes the result. Phase 0 is sized M (about 2 days).
>
> **Single-codebase rule (ADR-006, decision 2026-12-08):** everything lives on `main`; each phase uses a feature branch that the developer merges into `main`. There is no `payload` branch, no static export, no `build:static`, `preview:static`, `check:static` or static-preview test, and no GitHub Pages deployment at any phase. The app is server-rendered from Phase 1a. Phase 9 replaces the placeholder loaders in `services/*`; Phase 10 replaces the order mock.
>
> **Migration rule (F12):** `postgresAdapter({ push: false, migrationDir })`; every schema change ships a migration (7.3: `login_attempts`, `system_flags` (`0002`); 8: `categories.isTestData` (`0003`); 10: orders, `suspicious` (`0004`); 12: jobs and Telegram fields; 13: `datasheet`, `redirects`); migrations are additive (expand, then contract) so the previous build still runs after a rollback; CI runs `payload migrate:create ci-drift-check` after `migrate` and fails if a non-empty file appears; a `pg_dump` is taken before every production `migrate`. Check option names against the current Payload docs. Add `migrate:create`, `migrate:status`, `generate:types`, `generate:importmap` to the scripts of §2.5.

---

### Phase 0 — Platform spike (throwaway branch `spike/platform`)
**Goal:** Prove the version matrix and the risky mechanisms before anything depends on them, and hand the Excel template and the dependency list to the client.
**Covers:** C-01, C-12 spikes, FR-135, RR-01, A4   **Depends on:** —   **Size:** M (≈ 2.5 days)

The branch is throwaway. Keep only: `docs/rpi/pregmat-redesign-payload/notes/spike-results.md`, `docker-compose.dev.yml`, and the client template. Nothing else is merged.

#### Changes
**Prerequisites**
- [x] Check `node -v` is 24.22.3 or later (install through nvm-windows or fnm if not); check `docker compose version` works under Rancher Desktop with the **dockerd (moby)** engine; ports 5432, 1025 and 8025 are free.
- [x] New `docker-compose.dev.yml`: `postgres:17-alpine` (named volume, `POSTGRES_*` from env defaults for dev only) and `axllent/mailpit` (SMTP 1025, UI 8025). Confirm the Postgres version is supported by Neon and Payload.

**Spikes** (each result — PASS, FAIL and the fallback taken — goes into `notes/spike-results.md`)
- [x] **S1 Version matrix.** On the spike branch install `next@16.4.5+`, `react`/`react-dom@19.2.9+`, `payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/storage-s3`, `@payloadcms/richtext-lexical`, `@payloadcms/translations`, `@payloadcms/ui`, `@payloadcms/email-nodemailer`, all at one Payload 3.94.x version, `sharp`. Remove `vaul`, `next-themes`, `react-day-picker`. `npm ls` shows no peer conflict. Record exact versions.
- [x] **S2 Two root layouts.** `app/(site)` and `app/(payload)` with no `app/layout.tsx`; `/` renders with Tailwind; `/admin` renders without site CSS; admin language `rsLatin` (check that the language exists and is complete); locale code `sr-Latn` accepted with `fallback: true` and a localized field saved and read back; check whether the admin hides the locale selector with one locale.
- [x] **S3 Build and container.** `next build` succeeds with `DATABASE_URI` unset (public pages dynamic); `output: 'standalone'` Docker build runs and serves `/` and `/admin`. (`global-not-found` is not tried: decision 2026-12-08.)
- [x] **S4 Order smoke test.** In one `payload.db.beginTransaction`: raw counter upsert (`INSERT … ON CONFLICT … RETURNING`) on the same transaction through the adapter's Drizzle instance; if that fails, test the fallback of ADR-003 (max+1 with unique constraint and retry). Unique `submissionId` violation surfaces as a catchable, identifiable error. `after()` sends an email through nodemailer SMTP to Mailpit after the response.
- [x] **S5 REST probe.** With explicit collection access rules, unauthenticated calls to `/api/products?where[status][equals]=nacrt`, `/api/orders`, `/api/users`, `/api/graphql` return no restricted data (GraphQL disabled).
- [x] **S6 Collation.** Print the order of `["c","č","ć","d","dž","đ","lj","nj","s","š","z","ž"]` and a few Serbian words under `Intl.Collator('sr-Latn')` on Node 24; record whether lj, nj and dž sort as single letters; decide whether `localeCompare` is enough or a custom key is needed.
- [x] **S7 Tooling.** ESLint 9 flat config with `eslint-config-next` 16 runs through `eslint .` (not `next lint`); Vitest and Playwright (three browsers) install and run on Node 24; `read-excel-file` reads a sample XLSX; `sharp` works on the dev machine.
- [x] **S8 Admin components (timeboxed 2 h).** A custom field component that opens a confirmation dialog when `status` changes, and a custom list cell that highlights a row. Record whether feasible. Fallback: a dedicated "Promeni status" action component with its own confirmation modal and a read-only status field.
- [x] **S9 Headers and CSP.** A nonce-based CSP from `proxy.ts` on the site route group and the admin route group: both render with no console violations; record the Payload admin directives that need loosening (ADR-008, NFR-038). Also check that `cookies` set by Payload login carry `HttpOnly`, `Secure` (in production mode) and `SameSite`, and what Payload's `csrf` option does with the list from `SITE_URL` (NFR-039).
- [x] **S10 Upload and login hardening options.** In the pinned Payload version: does an upload check file content or only the declared type (NFR-040)? Is URL upload (`pasteURL`) on by default and can it be switched off? Does the pinned version offer a second login factor for admin users without a paid plugin (NFR-042)? Is the login error the same for an unknown email and a wrong password (NFR-046)? Record the answers and the fallback (a `beforeValidate` hook reading file signatures).

**Client hand-off (RR-01)**
- [x] Build the FR-135 Excel template (generated with a one-off exceljs script, `spike/make-template.mjs`, instead of by hand; see the log): sheet "Proizvodi" with columns šifra, naziv, kategorija, podkategorija, brend, jedinica, pakovanje, količina pakovanja, jedinica pakovanja, cena, stara cena, nema na stanju, opis, specifikacija, EAN; dropdowns for jedinica and kategorija (read from the sheet "Kategorije": kategorija, podkategorija, redosled); sheet "Uputstvo" explaining each column in Serbian, the specification format `Naziv: vrednost | Naziv: vrednost` and the image naming rule of FR-085; one example row marked `[PLACEHOLDER primer`. Save as `docs/rpi/pregmat-redesign-payload/client/pregmat-sablon-proizvoda.xlsx`.
- [x] Prepare the client request list (Dep-1): company legal data, the `/dostava` text (FR-129), the category list, the šifra for every product, the filled template, photos named by šifra; domain registered by the client's company (Q-03); monthly budget approval (Q-02, needed before Phase 11). Save as `client/zahtevi-za-klijenta.md` (Serbian) and send both files (the developer sends them; this plan does not).

#### Tests
- [x] The spike scripts are the tests; each has an expected result written in `spike-results.md` before it is run.

#### Success criteria
**Automated**
- [x] `npm ls payload @payloadcms/next @payloadcms/db-postgres @payloadcms/storage-s3 @payloadcms/richtext-lexical @payloadcms/translations @payloadcms/ui` shows one version for all packages, no `ERESOLVE` or `invalid`.
- [x] `npm run build` passes on the spike branch with `DATABASE_URI` unset.
- [x] `docker build .` succeeds and the container answers `GET /` with 200.
**Manual**
- [x] `spike-results.md` has a PASS or a documented fallback for S1 to S10 and a go/no-go line; the plan's §9 and §10 are updated with any change (for example different pinned versions or the ADR-003 fallback).
- [x] The template opens in Excel with working dropdowns and the example row is marked `[PLACEHOLDER primer`. The developer confirms that the template and the request list went to the client.

#### Risks / rollback
- If S1 fails (Payload 3.94 does not support Next 16.4.5 or React 19.2.9): pick the closest versions in Payload's compatibility table, record them as C-01 deviations in §10, and re-run S1. If Payload needs Next 15, phases 1–6 use the versions of the final matrix.
- Rollback: delete the branch; nothing else changed.

---

### Phase 1 — Upgrade and foundation (two phases: 1a and 1b)
> **Phase 1a** "Upgrade and tooling": branch `feat/foundation-tooling`, size ≈ 1.5 days, tasks under **1A**. Success: `npm run lint && npm run typecheck && npm test -- --passWithNoTests && npm run build` pass, `npm run start` serves the old page with working images (no base path), CI is green on Node 24, GitHub Pages and the static export are gone. Human check before 1b.
> **Phase 1b** "Engine and placeholder data": branch `feat/foundation-engine`, size ≈ 2 days, tasks under **1B** and all unit tests. Success: the unit tests below pass, `npm run test:coverage` ≥ 80 % on `lib/**`, `grep -r "data/products" components app` finds nothing, the old page works on the new services.
> The success-criteria block below applies to both parts (1a: the first Automated bullet, the CI bullet and the run check; 1b: the rest).

(Original heading text: branch `feat/foundation`.)
**Goal:** Move the app to the verified versions, clean it, add lint, tests and CI, and build the pure catalogue and cart modules and the placeholder catalogue, so all later UI work sits on tested logic.
**Covers:** NFR-024, NFR-012 (`.env.example`), NFR-033 (time util), C-01, C-02, C-10, FR-116 (data), FR-103 (`lang`), BR-001, BR-002, BR-008, BR-009, BR-018, BR-021, BR-022, BR-023, FR-026 (calculation), FR-110 (slug function), FR-035 (cart storage), FR-029/030 (normalisation)   **Depends on:** Phase 0   **Size:** L (≈ 2 days; checkpoints 1A tooling, 1B engine)

#### Changes
**1A — Platform and tooling**
- [x] Modified `package.json`: pinned versions from `spike-results.md`; `"engines": {"node": ">=24.22.3"}`; scripts `lint` (`eslint .`), `typecheck` (`tsc --noEmit`), `test`, `test:coverage`, `build`, `start`, `db:up`, `db:down`. New `.nvmrc` (24).
- [x] Remove `@tanstack/react-query` and its provider, `vaul`, `next-themes`, `react-day-picker`, charts and calendar components, and every shadcn component with no import in the code (about 40 of 48). Keep the ones the redesign uses: button, input, label, checkbox, select, sheet, dialog, alert-dialog, badge, separator, skeleton, sonner, textarea, form, popover, navigation-menu, accordion. A final prune happens in Phase 6.
- [x] New `eslint.config.mjs` (flat config, `eslint-config-next`); `npm run lint` is non-interactive. Remove `eslint.ignoreDuringBuilds`.
- [x] Modified `tsconfig.json`: `strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, `noUnusedLocals: true`; fix the errors.
- [x] **Drop the static export (decision 2026-12-08):** modified `next.config.ts`: remove `output: 'export'`, `basePath`, `assetPrefix` and `images.unoptimized`; standard server build (`output: 'standalone'` comes with the Dockerfile in 7b). Remove `build:static` and any base-path image helper; raw `<img>` and CSS `url()` paths work at the site root. Delete the GitHub Pages deploy: remove the Pages jobs from the workflow; **[HUMAN]** disable GitHub Pages in the repository settings.
- [x] Delete `public/robots.txt` (the permissive file must not ship; `robots.ts` with the pre-launch rule arrives in Phase 7b and the real one in Phase 9).
- [x] Modified `.github/workflows/nextjs.yml`: `on: push (all branches) + pull_request`; Node 24 (was Node 20 at line 54); one `checks` job: install, `lint`, `typecheck`, `test`, `build`, a `gitleaks` step plus a grep of `.next` for secret patterns (NFR-012); `npm ci` and `audit-ci` (ADR-008.7, NFR-045); ESLint `react/no-danger` as error with a `files: ['components/seo/JsonLd.tsx']` override set to off (delete `components/ui/chart.tsx` first; NFR-037); a grep step `! grep -rnE "sql\.raw\(|\.(query|execute|unsafe)\(\s*[`'\"][^)]*(\$\{|\+)" cms lib services scripts` with an allow-list file for reviewed lines (Drizzle `sql` tagged templates are parameterised and are not flagged; NFR-036); new `.github/dependabot.yml` (weekly, npm and GitHub Actions); no Pages jobs, no `pages: write`.
- [x] No public deployment exists until Phase 7b: the pre-launch protection of FR-105 (Basic auth, `noindex`, robots disallow) is built there, because nothing is reachable by strangers before then. Until 7b, the developer runs the app locally (`npm run dev`, or `npm run build && npm run start`).
- [x] New `lib/env.ts` exporting a lazy `getServerEnv()` (M8): one Zod schema of the matrix of §2.4, with the Payload-only variables optional until Phase 7. It is called from `instrumentation.ts` `register()` only when `NEXT_RUNTIME === 'nodejs'` and `NEXT_PHASE !== 'phase-production-build'`, so `next build` with an empty environment still passes; the standalone server without `DATABASE_URI` exits 1; errors list variable names, never values.
- [x] Install `@playwright/test` with the Chromium, Firefox and WebKit projects and `npx playwright install --with-deps` in CI here (moved from Phase 2) so the E2E job can run from Phase 2 on.
- [x] New `.env.example` with the variable names of §2.4 (no values); check `.gitignore` covers `.env*` except the example.
- [x] Copy `docker-compose.dev.yml` from the spike branch.
- [x] New `vitest.config.ts` (alias `@/*`, coverage include `lib/**`).
- [x] Modified `CLAUDE.md` "Stack", "Commands" and "RPI workflow → Stack" lines to the new versions (only after the user agrees to the diff).

**1B — App shape, engine, data, cart**
- [x] Move the current page into `app/(site)/`; new `app/(site)/layout.tsx` with `<html lang="sr-Latn">`, `next/font` (Roboto, self-hosted; remove the Google Fonts `@import`, NFR-013), `globals.css` import and `SiteProviders` (ADR-002). No `app/layout.tsx`.
- [x] New `lib/catalog/types.ts` (`Unit`, `CatalogProduct`, `CatalogCategory`, `ListQuery`, `ListResult`, `ProductId = string`), `listParams.ts` (parse and serialise `strana`, `sort`, `dostupno`, `cenaOd`, `cenaDo`, `brend`, `q`; sort values `naziv-az` (default, omitted), `naziv-za`, `cena-rastuce`, `cena-opadajuce`), `listQuery.ts` (`applyListQuery`: category with descendants, search, filters, sort with `Intl.Collator('sr-Latn')`, page size 24, brand options with most frequent spelling), `search.ts` (`normalise`: lower case, strip diacritics, đ → dj and d variants, split into words, every word must match name, šifra or brand), `brand.ts` (BR-022), `fullName.ts` (BR-023), `slug.ts` (FR-110), `unitPrice.ts` (FR-026), `format.ts` (`formatPrice` BR-018, `formatQuantity` BR-021, `parseQuantity` BR-008 with `,` or `.`).
- [x] New `lib/cart/`: `priceLines.ts` (integer-hundredths math, BR-002), `cartReducer.ts` (add merges lines, FR-033; count = number of lines, FR-037), `cartStorage.ts` (versioned key, 30-day expiry, FR-035), `reconcileCart.ts` (types and logic of FR-036; wired in Phase 5).
- [x] New `lib/time/belgrade.ts` (`belgradeToday(now)`, `belgradeYear(now)`, formatting helpers, NFR-033).
- [x] New `lib/messages/sr.ts` (Serbian texts for quantity, validation and system errors quoted in the requirements).
- [x] New `data/placeholder/` : a deterministic generator for ≥ 10 categories (some with subcategories, never deeper than two levels) and ≥ 100 products satisfying every item of C-10 (≥ 5 brand texts; products without brand; two spellings differing only in case; two differing only in diacritics; one name already containing its brand; two products with the same name and different brands; products without photos, flagged "Nema na stanju", on promotion with old price, very long names; every unit including m² and m; package quantities; quantity steps > 1); every record has `[PLACEHOLDER` text where it shows business data. **Plus `data/placeholder/fixtures.ts` (F6)**, asserted by `placeholder.test.ts`, holding the named data the E2E scenarios use: CEM-001 "Portland cement 25 kg", 850, kom, "vreća 25 kg"; CEM-002 "Beli cement 25 kg", 1200, explicit slug `beli-cement-25kg`; "Keramičke pločice 30×60", 1251, m²; "Lepak za pločice", 900, old price 1100; "Lepak za pločice 25 kg", 1500, kom, package 25 kg; "Šrafovi 5×50 mm" (kom, no package); one m² product with a 6 m² package; "Čelični čekić 500 g"; "Đubrivo NPK 25 kg"; "Lepak za pločice CM 11" brand "Ceresit"; category "Lepkovi" with exactly 3 "Ceresit", 1 "ceresit", 2 "Knauf", 2 without brand; one category with exactly 30 products, at least one flagged "Nema na stanju" with a price ≤ 1000 RSD (so "Sakrij nedostupne" removes something under "Cena do 1000") and at least one priced above 1000 RSD (`izolacija`; the US-002 paging scenarios and US-017 page 2, requirements v0.13 C-10); one category holding exactly "Čelični čekić", "Cement", "Šrafovi"; "Cement i malteri" with 24 products and subcategory "Malteri" (US-013 delete-refusal and third-level scenarios). `data/products.ts` becomes a thin re-export. Use the 5 existing images per category or the neutral placeholder.
- [x] New `services/productService.ts` (`getCategories`, `getCategoryBySlug`, `listProducts(q)`, `getProductBySlug`, `getPromotions`), `CartProvider`/`CartUiProvider`/toaster in `SiteProviders`. Rewire existing components to the service (no `data/*` import in components) and remove the dead Supabase code in the old service file.

#### Tests
- [x] Unit `lib/catalog/search.test.ts` — US-001: "celicni cekic" finds "Čelični čekić 500 g"; "cem-001" finds šifra; "ceresit cm 11" finds the brand+name product; "djubrivo" finds "Đubrivo NPK 25 kg"; words in any order.
- [x] Unit `lib/catalog/listQuery.test.ts` — US-002: 30 products → 24 + 6; default order "Cement", "Čelični čekić", "Šrafovi"; price ascending; availability filter; price range; brand scenario (3 "Ceresit" + 1 "ceresit" + 2 "Knauf" + 2 without brand → options "Ceresit", "Knauf"; tick one → 4; tick both → 6); a case pinning the lj/nj/dž ordering found in S6.
- [x] Unit `lib/catalog/listParams.test.ts` — FR-003 round trip, FR-004 page reset on change, FR-009 reset; repeated and comma-joined `brend` parse the same; `?cenaOd=&sort=` means no filter. E2E: after ticking two brands the query is exactly `brend=ceresit,knauf`.
- [x] Unit `lib/catalog/unitPrice.test.ts` — US-004: 1500 RSD per kom with 25 kg → "60 RSD / kg"; no package quantity → none; unit m² with package → none; rounding half up.
- [x] Unit `lib/catalog/format.test.ts` — US-003: "2,5" and "2.5" accepted; "1.200", "0", "abc", above 99999,99 rejected with the BR-008 message; `1251 × 2,5 → 3.128 RSD`; `1.200 RSD`; `2,5 m²`, `1200 kom`, `0,75 l`.
- [x] Unit `lib/catalog/brand.test.ts`, `fullName.test.ts`, `slug.test.ts` (US-013: "Čelični čekić 500 g" → `celicni-cekic-500-g`; BR-022 comma rejection; BR-023 name already containing brand).
- [x] Unit `lib/cart/*.test.ts` — US-005: add same product twice → one line (US-003); count counts lines; storage expiry after 30 days and version mismatch; `priceLines` rounding.
- [x] Unit `lib/time/belgrade.test.ts` — NFR-033: instants around 23:59/00:00 Europe/Belgrade and 31 December.
- [x] Unit `data/placeholder/placeholder.test.ts` — invariants of C-10 (counts and edge cases present).

#### Success criteria
**Automated**
- [x] `npm run lint && npm run typecheck && npm test && npm run build` all pass.
- [x] `npm run test:coverage` reports ≥ 80 % lines on `lib/**` (NFR-022, Should).
- [x] `grep -r "data/products" components app` finds nothing (only `services/` and `data/` import data).
- [x] CI run on the branch is green on Node 24 (NFR-024).
**Manual**
- [x] `npm run dev` shows the old single page working with the 100+ placeholder products; `npm run db:up` starts Postgres and Mailpit (UI on 8025).
- [x] `npm run build && npm run start` serves the site at `http://localhost:3000/` with all images loading (no base path); the repository has no `out/` export, no Pages workflow and no `public/robots.txt`.

#### Risks / rollback
- Enabling `strictNullChecks` on code that will be replaced in Phases 2–5 may cost time: fix only what blocks compilation, and delete dead code instead of fixing it.
- Rollback: do not merge the branch (the existing Pages site, if still enabled, keeps serving the last static build until Pages is disabled).

---

### Phase 2 — Tokens and layout shell (branch `feat/shell`)
**Goal:** The site frame every page shares: readable tokens, sticky header with search, call and cart, trust bar and footer, and the Playwright harness.
**Covers:** FR-027, FR-037 (count), FR-058, FR-060, FR-061, FR-062, FR-063, NFR-016 (shell), NFR-017, NFR-020, NFR-013 (fonts)   **Depends on:** Phase 1   **Size:** M (≈ 1 day)

#### Changes
**Styles**
- [x] Modified `styles/globals.css` and `tailwind.config.ts`: add `--accent-text` (≈ `hsl(30 90% 35%)`), surface and border tokens; primary button is orange with dark text; no hard-coded colours in components.
**Components** (`components/layout/`)
- [x] New `SiteHeader` (sticky): "PREGMAT" text wordmark, `SearchField` (form → `/pretraga?q=`, FR-027), call button (`tel:` from settings, FR-060), cart control with label "Zahtev" and the line count, opening the drawer through `CartUiProvider` (FR-037; drawer content is Phase 5); category navigation: desktop menu and mobile `Sheet` (FR-061), top-level categories with subcategories beneath. The sticky header must not hide a focused element (`scroll-padding-top`).
- [x] New `TrustBar` (3–4 items ≤ 40 characters from settings; hidden with fewer than 3, FR-058). New `SiteFooter` (company name, seat and shop address, matični broj, PIB, phone, email, working hours, links to legal and info pages; data from settings only, BR-017, FR-062).
- [x] New `PlaceholderImage` with category icon (FR-014); `QuantityStepper` skeleton is built in Phase 3.
- [x] Delete `AdBanner` and every "Reklamni prostor" block (FR-063).
**Data**
- [x] New `data/placeholder/settings.ts` (company data and texts marked `[PLACEHOLDER`) and `services/settingsService.ts` (`getSiteSettings()`).
**Tooling**
- [x] Create `playwright.config.ts` (Playwright itself was installed in 1a; baseURL `http://localhost:3000`; `webServer`: `npm run build && npm run start` for CI, `npm run dev` locally); `@axe-core/playwright`; script `test:e2e`.
- [x] New `scripts/check-ui-strings.ts` and script `check:strings`: English UI word list and any word starting with "korp" in `app/`, `components/`, `lib/messages`, `data/placeholder` (NFR-020).
- [x] New `tests/unit/contrast.test.ts` (NFR-017): parses the HSL tokens of `globals.css` and checks every foreground/background pair of a declared list (4.5:1 text, 3:1 large text and UI parts).

#### Tests
- [x] Unit: contrast test over all token pairs (NFR-017).
- [x] E2E `e2e/shell.spec.ts` — US-009: header (search, call, cart) stays visible after scrolling at 390 px; call link `tel:`; footer shows company data; trust bar shows 4 items (the hidden state with 2 items is a component test, not a test route); no "Reklamni prostor"; category menu opens each category link.
- [x] E2E: bounding boxes ≥ 44 × 44 CSS px for the header controls at 390 px (NFR-016).

#### Success criteria
**Automated**
- [x] `npm run lint && npm run typecheck && npm test && npm run build && npm run check:strings && npm run test:e2e` pass.
**Manual**
- [x] On a 390 px phone (or devtools) the header is sticky, search and call work; at 1280 px the category menu is a desktop menu. Orange text never sits on white.

#### Risks / rollback
- Footer links point to pages that arrive in Phase 6 and return 404 until then (known, noted in the log). Rollback: revert the branch.

---

### Phase 3 — Listing and search (branch `feat/listing`)
**Goal:** Category pages, search results, filters with URL state, and the quick-add product card — the core of G-02.
**Covers:** FR-001 to FR-007, FR-009, FR-011, FR-012, FR-013 to FR-017, FR-020, FR-028 to FR-031, FR-138 (engine and category page), BR-003, NFR-004 (engine), NFR-016 (cards); Should: FR-008, FR-019, FR-032, FR-122   **Depends on:** Phase 2   **Size:** L (≈ 2 days; checkpoints 3A list and URL state, 3B card and stepper)

#### Changes
**3A**
- [x] New `app/(site)/kategorije/[slug]/page.tsx` (Server Component, dynamic, `await searchParams`, calls `listProducts`; `generateMetadata` with unique title ("… – strana N" for page N) and description, a canonical link to itself for the category and `?strana=N` pages and `noindex, follow` for any page with `sort`, `dostupno`, `cenaOd`, `cenaDo` or `brend` (FR-102); one h1, name, product count including subcategories and short description, links to subcategories, FR-001, FR-138). New `app/(site)/pretraga/page.tsx` (Server Component with `await searchParams`, `noindex, follow`, title "Pretraga: {q} | PREGMAT", FR-028; query under 2 characters shows "Unesite najmanje 2 znaka" and no list, FR-031).
- [x] **Security (NFR-036):** `parseListParams()` (created in 1b, modified here) is the only gate from the URL to the engine: `sort` from an allow-list, `strana` an integer 1–1000, `q` trimmed and cut at 100 characters, prices integers 0 to 10,000,000 else dropped, a `strana` above the last page shows the last page, `brend` values cut at 100 characters and at most 20 of them; anything else is dropped. Unit test `lib/catalog/listParams.test.ts` with injection strings (`' OR 1=1 --`, `%`, `<script>`, 10,000 characters).
- [x] No client-side list state and no `ListingClient` (ADR-001): `FiltersSheet` (a client component with a bottom `Sheet` from "Filteri", FR-012; `FiltersSheet` and `SortSelect` build the URL with `serialiseListParams()` (it drops empty values and `strana`, writes `brend` as one comma-joined value, keeps `q` on `/pretraga`) and call `router.push(url, { scroll: false })`; the `<form method="get">` stays only as the no-JS fallback, so `parseListParams()` also accepts repeated `brend` parameters and ignores empty ones, and the FR-102 `noindex` rule is computed from the **parsed** params; "Sakrij nedostupne", "Cena od"/"Cena do" number inputs, FR-005, FR-006; brand checkboxes shown only when a product in the result has a brand, FR-008), `SortSelect` (name A–Ž default, price ascending, FR-007; name Ž–A and price descending, FR-122), `Pagination` (links with `?strana=N`, 24 per page, FR-002; any filter or sort change resets to page 1, FR-004), "Resetuj filtere" (FR-009), `EmptyState` (message, reset control, shop phone as `tel:`, FR-011), `SearchEmpty` (category links and "Niste našli? Pozovite nas", FR-032).
**3B**
- [x] New `components/product/ProductItem.tsx`: one responsive markup (rows on a phone, a card grid from `md` up): image or `PlaceholderImage`, name (2 lines max) linked with the image to the product page (FR-020), brand when filled in, šifra (muted, `tabular-nums`), unit and packaging, price per unit (`850 RSD / kom`) with "cena sa PDV-om" text near prices on the product page only (FR-022 in Phase 4), unit price (FR-026), "Akcija" badge with the struck-through old price (FR-015); badge "Nema na stanju" only when flagged (FR-013, BR-003); for a flagged product the stepper and button are replaced by "Pozovite za dostupnost" with the phone as `tel:` (FR-017).
- [x] New `components/product/QuantityStepper.tsx` and `AddToRequest.tsx`: field starts at 1 (or at the step when the step is greater than 1), "+" adds the step (1 if none), "−" subtracts it rounded to 2 decimals and is disabled while the result would be ≤ 0, typed values go through `parseQuantity` (accepts values below the step or not multiples of it), error message of BR-008 next to the field with the quantity unchanged (FR-016); on add, a sonner toast with name, quantity and unit and the header count updates without opening the drawer (FR-019).
- [x] The grid/list toggle and the remembered choice (FR-010) are not built here (Phase 13); page size stays 24 in every layout (FR-002).

#### Tests
- [x] Unit/component: `QuantityStepper` rules of FR-016 and BR-008 messages (jsdom).
- [x] Unit: NFR-004 engine benchmark — 100 queries over 500 generated products, p95 ≤ 1 s.
- [x] E2E `e2e/flows.spec.ts` — NFR-023 flow 1 "browse → filter → add to cart": the 30-product fixture category `izolacija` (`FIXTURE_CATEGORIES.thirtyProducts`); tick "Sakrij nedostupne" and "Cena do" 1000 on page 2 → page 1, the list shows no flagged product and none above 1000 RSD, the URL (checked with `URLSearchParams`, not as an exact string) has `dostupno=1` and `cenaDo=1000` and no `strana`, the same URL in a new page shows the same products (US-002); empty the same category with "Cena od" 5000 (its highest price is 4590 RSD): the message, "Resetuj filtere" and the phone link show, and reset shows all 30 products again in the default order (page 1 and `?strana=2` names equal, in order, those of `applyListQuery` for `izolacija` over `placeholderProducts`: 24 then 6) with none of `strana`, `sort`, `dostupno`, `cenaOd`, `cenaDo` in the URL (US-002, FR-009); "Filteri" opens a bottom sheet closable with Escape at 390 px; page size: at 390 px (row layout) and at 1280 px (grid layout) page 1 shows 24 and `?strana=2` shows 6 (US-002; Phase 13 repeats it with the FR-010 toggle); default and price sort (US-002); brand filter scenario (US-002).
- [x] E2E flow 2 "flagged product": no stepper, "Pozovite za dostupnost" with `tel:`, product still in search results (US-003). Flow 3 "search without diacritics": "celicni cekic", "cem-001", "ceresit cm 11", "djubrivo", query "a" shows "Unesite najmanje 2 znaka", "xyzzy" shows category links and "Niste našli? Pozovite nas" (US-001).
- [x] E2E US-003: quick add of 10 → toast, header count 1, drawer closed; add 5 more → line 15, count still 1; decimal "2,5" shows "2,5 m²" and "3.128 RSD" in the cart (cart UI in Phase 5, so assert through the stored cart state here); card without photo shows the placeholder; tap on name or image opens the product page (target created in Phase 4: assert the link `href`).
- [x] E2E: tap-target bounding boxes for stepper buttons, quantity field, "Dodaj u zahtev", "Pozovite za dostupnost", filters at 390 px (NFR-016).

#### Success criteria
**Automated**
- [x] `npm run lint && npm run typecheck && npm test && npm run build && npm run check:strings && npm run test:e2e` pass (all three browsers).
- [x] E2E (FR-102): page 2 of the 30-product fixture category (`/kategorije/izolacija?strana=2`) has a canonical link to itself and no `noindex`; `/kategorije/izolacija?sort=cena-rastuce` has `noindex, follow`; `/pretraga` has `noindex, follow`.
**Manual**
- [x] At 390 px with long names, a missing photo, a flagged product and an empty result: no horizontal scroll, controls reachable with one thumb. A shared `/kategorije/izolacija?strana=2&sort=cena-rastuce` URL opens the same list.

#### Risks / rollback
- Filter changes reload the page (a GET navigation): confirm the bottom sheet and the scroll position behave acceptably on a phone; if not, use `router.replace` with the same URL contract.
- Rollback: do not merge the branch.

---

### Phase 4 — Product page and home (branch `feat/product-home`)
**Goal:** The product page with everything needed to decide, and a home page that starts the shopping.
**Covers:** FR-021, FR-022, FR-026 (shown), FR-056, FR-059, FR-100 (these pages), FR-101, BR-010; Should: FR-057, FR-065, FR-114, FR-120   **Depends on:** Phase 3   **Size:** M (≈ 1.5 days)

#### Changes
- [x] New `app/(site)/proizvodi/[slug]/page.tsx` (dynamic Server Component, no `generateStaticParams`; `generateMetadata`: title from SEO title or "[full name] | PREGMAT", FR-140): breadcrumbs (category and subcategory), gallery (main image plus the further images listed under it, no thumbnail switching, that is FR-023), name, brand, šifra, price per unit with "cena sa PDV-om" (FR-022), unit price (FR-026), packaging, "Nema na stanju" badge and "Pozovite za dostupnost" for flagged products, `AddToRequest`, description and specification table (FR-021). One h1.
- [x] New `components/seo/JsonLd.tsx`: Product with Offer (price, `RSD`, InStock or OutOfStock, `brand` only when filled in) and BreadcrumbList on product pages; BreadcrumbList on category pages (FR-101).
- [x] New `components/home/`: `Hero` (editable headline and subheadline from settings, search field and call button, FR-120), `CategoryGrid` (top-level categories, no carousel, FR-056), `PromoGrid` (up to 8 products with the largest discount, link to `/akcije`, FR-057), `PromoBanner` (from `data/placeholder/banner.ts` through `getActiveBanner(now)`; nothing rendered when inactive or when the Belgrade end date has passed, FR-059, BR-010), `ContactStrip` (FR-065).
- [x] New `app/(site)/akcije/page.tsx` using the listing components with the on-sale filter (FR-114). New `app/(site)/page.tsx` composing the home page.
- [x] Modified `productService`: `getPromotions(limit)` and `getActiveBanner(now)`.

#### Tests
- [x] Unit: `getActiveBanner` — expired yesterday, ends today, no end date, inactive (BR-010, US-010 scenarios), 8 products with the largest discount out of 10 promoted.
- [x] Unit: JSON-LD builder — InStock, OutOfStock, brand present or absent (US-017).
- [x] Unit (NFR-037): the `JsonLd` component escapes `<` as `\u003c`; `JSON.parse` of the emitted text equals the input object; a product name containing `</script><script>alert(1)</script>` cannot close the tag.
- [x] E2E `e2e/product.spec.ts` — US-004: product page content, unit price scenarios (25 kg → "60 RSD / kg"; none without a package quantity; none for a m² product with a package); US-010: no banner box when none is active, 12 categories in a grid, 8 promoted products and a link to `/akcije`; breadcrumbs; JSON-LD parses and has Offer data.

#### Success criteria
**Automated**
- [x] `npm run lint && npm run typecheck && npm test && npm run build && npm run check:strings && npm run test:e2e` pass.
**Manual**
- [x] Product page at 390 px and 1280 px with a long name, no photo and a flagged product; home page with and without a banner. The developer may show the local run (or screenshots) to the client for early feedback; nothing is deployed publicly.

#### Risks / rollback
- Gallery without thumbnails is a deliberate cut (deferral order step 3); FR-023 follows in Phase 13. Rollback: do not merge the branch.

---

### Phase 5 — Cart and request page (branch `feat/request`)
**Goal:** The cart drawer and the `/zahtev` page with the validated form, the confirmation screen, with a mock submit that stores nothing.
**Covers:** FR-033, FR-034, FR-036 (placeholder snapshot), FR-037, FR-039, FR-042, FR-043, FR-055, FR-106, FR-107, FR-108 (client), BR-008, BR-012, BR-013, BR-020, NFR-034 (client side); Should: FR-038, FR-040, FR-041, FR-130   **Depends on:** Phase 4   **Size:** M (≈ 1.5 days)

#### Changes
- [ ] New `components/cart/CartDrawer.tsx` (mounted once by the header): rows with name, brand when filled in, šifra, unit, packaging, quantity stepper, line total, remove; running "Okvirni iznos" always visible; "Isprazni zahtev" (FR-038); link to `/zahtev` (FR-033, FR-034). Quantities and totals through `lib/cart` (integers).
- [ ] New `app/(site)/zahtev/page.tsx` (server page) with `RequestPage` client island: cart lines and "Okvirni iznos", payment methods, delivery or pickup terms, "Cene su sa PDV-om" and links to "Uslovi kupovine" and "Politika privatnosti" next to the submit button (FR-055, texts from settings with the defaults of the requirements); the note and button label of FR-106 from settings; empty-cart state.
- [ ] New `lib/orders/schema.ts` (Zod, shared with the server in Phase 10): required "Ime i prezime" (≤ 100), "Telefon" (normalised by `phone.ts`: 0 + 8 to 10 digits, `+381`, `00381`, ignoring spaces and `/ - .`, FR-043), "Adresa dostave" (≤ 200; not required for pickup), optional "Email" and "Napomena" (≤ 1000, NFR-034); company checkbox "Poručujem kao firmu" shows required "Naziv firme" and "PIB" with 9 digits and a warning-only checksum (FR-041, BR-013); `deliveryMethod` choice shown only where `pickupOffered` (FR-040); no JMBG field (BR-012). Serbian messages next to each field (FR-042).
- [ ] **Security (NFR-041, NFR-043, ADR-008):** the order schema allows at most 100 lines (`z.string().regex(/^\d+$/).array().max(100)` for ids; 1b fixtures use numeric-string ids), rejects a product id twice ("Isti proizvod je naveden dva puta."), rejects control characters in name, company and phone (`/[\u0000-\u001F\u007F]/`; the note allows `\n` only) and takes its limits from `lib/orders/limits.ts`. Unit tests: 101 lines, a duplicated product, `"Pera\r\nBcc: x@y.rs"` as the name. The 100 KB body limit is enforced by `proxy.ts` from Phase 7.3 and tested there.
- [ ] New `components/cart/RequestForm.tsx` (React Hook Form + `zodResolver`): honeypot field (hidden, `aria-hidden`, `tabIndex -1`, autocomplete off), `submissionId` created when the form mounts and regenerated only after a success or a change of the cart or form (F30), double-submit guard (disabled while in flight, FR-108 client side), error banner "Zahtev nije poslat. Pokušajte ponovo ili nas pozovite." with phone `tel:` and the cart and form data kept (FR-107).
- [ ] New `components/cart/OrderConfirmation.tsx` (order number, lines with name, brand when filled in, šifra, quantity with unit and line total, "Okvirni iznos", text "Vaš zahtev je primljen. Kontaktiraćemo vas radi dogovora o ceni, količini i isporuci."; empties the cart; no email, FR-051).
- [ ] New `services/orderService.ts` (`'use server'`): `submitOrder` validates with the shared schema and returns a clearly fake number (`TEST-0001`) with `{lines, total}` computed by `priceLines()` over `getCartSnapshot()` while storing nothing; a honeypot submission returns `number: null`. There is no magic failure input: `RequestForm` treats a thrown action error like `code:'server_error'`. Phase 10 replaces the body. New route handler `app/(site)/zahtev/provera/route.ts` (ids validated by Zod, `no-store`) backed by `services/cartCheckService.ts` `getCartSnapshot(ids)` over the bundled data until Phase 9; `reconcileCart` marks changed price (message "Cena proizvoda [naziv] je promenjena na [cena]."), "Nema na stanju", and "Proizvod više nije dostupan"; marked items are left out of the total (FR-036); submit disabled with "Uklonite označene proizvode da biste poslali zahtev." (FR-130).
- [ ] The form and the mock submit work in every build, because nothing is deployed publicly before the closed preview environment of Phase 7b (FR-105); there is no "uskoro" variant of the page.

#### Tests
- [ ] Unit `lib/orders/schema.test.ts` — US-006: valid form; email optional; empty name error; PIB "12345" error "PIB mora imati 9 cifara"; phone formats `021/123-456` → `+38121123456`, `+381 64 123 4567` and `00381641234567` → `+381641234567`, `064 123 4567` → `+381641234567`; lengths of NFR-034; pickup needs no address.
- [ ] Unit `lib/cart/reconcileCart.test.ts` — US-005: price changed (message names product and new price), flagged → "Nema na stanju", deleted or draft → "Proizvod više nije dostupan", marked items excluded from the total; remove one of two items recalculates.
- [ ] E2E `e2e/request.spec.ts` — US-005: cart survives a reload with total "8.500 RSD"; US-006: valid submit shows the confirmation with a number matching `/^(TEST-0001|PG-\d{4}-\d{6})$/`; honeypot filled shows the confirmation without a number; missing fields show errors next to fields; information next to the button (lines, total, payment, delivery, "Cene su sa PDV-om", links, note above the button, button text); submit fails (`page.route` aborts the Server Action request, recognised by the `next-action` header) shows the FR-107 text with `tel:` and keeps the cart and form data; double tap within 2 seconds yields one submission; flow 1 of NFR-023 extended to "submit the request".
- [ ] E2E: `GET /zahtev/provera?ids=…` for a flagged and an unknown id returns the right snapshot with `Cache-Control: no-store`; the cart drawer and `/zahtev` show "2,5 m²" and "3.128 RSD" for the decimal-quantity scenario (US-003).

#### Success criteria
**Automated**
- [x] `npm run lint && npm run typecheck && npm test && npm run build && npm run check:strings && npm run test:e2e` pass.
**Manual**
- [ ] On a 390 px phone (or devtools), three testers add three named products and submit the request on the local run in ≤ 3 minutes each (G-02, recorded, not a gate here). Keyboard-only pass of cart and form.

#### Risks / rollback
- The Server Action mock must never be deployed with real-looking order numbers: it returns `TEST-0001` and stores nothing, and nothing is public before 7b. Rollback: do not merge the branch.

---

### Phase 6 — Info pages, SEO, accessibility and end-to-end (branch `feat/content-release`)
**Goal:** Legal and info pages, the SEO and accessibility baseline and the cross-browser test suite, so the placeholder-data app is complete before Payload arrives. Nothing is deployed.
**Covers:** FR-066, FR-068, FR-069, FR-070, FR-071, FR-100, FR-103 (lang), FR-129, BR-014 (marks), BR-020, NFR-013, NFR-015, NFR-019, NFR-020, NFR-023; Should: FR-064, FR-067, NFR-001, NFR-002, NFR-018, NFR-031   **Depends on:** Phase 5   **Size:** M (≈ 1.5 days)

#### Changes
- [ ] New `data/placeholder/pages.ts` (structured sections) and `components/pages/InfoPage.tsx`; new routes `kontakt`, `dostava`, `reklamacije`, `privatnost`, `uslovi-kupovine`, `o-nama` under `app/(site)/`, each with a unique title, description and one h1. The developer drafts the legal texts from a template for the client's approval (Q-16), each marked `[PLACEHOLDER: tekst za odobrenje klijenta]`: `/reklamacije` (where and how, 8-day reply, 15-day resolution, FR-069); `/uslovi-kupovine` (how a request is made, non-binding, contract concluded only by phone or email, prices include PDV, payment methods, delivery terms, 14-day withdrawal with exceptions, out-of-court dispute body, FR-070); `/privatnost` (processor, purpose, legal basis, providers, retention of orders for 12 months then anonymised (FR-145), rights, complaint to the Poverenik, FR-071; Telegram is added only if the owner confirms it and Phase 12 builds it); `/dostava` (area, pickup, prices or "po dogovoru", agreed by phone for each order, text from the owner, FR-129).
- [ ] `/kontakt` renders a `ContactBlock` from `getSiteSettings()` **above** the page body (also after Phase 9): address, `tel:` and `mailto:` links, working hours, "Otvori u Google mapama", and a control labelled "Prikaži mapu" that loads the embed only when activated (FR-068, NFR-013).
- [ ] `not-found.tsx` in `(site)` with search field and category links (FR-064).
- [ ] New `scripts/check-seo.ts` (`check:seo`), run against a running app (`npm run build && npm run start`): each page of the sitemap-to-be (home, categories, products, info pages) has a unique title, a description, one h1 and `lang="sr-Latn"` (FR-100, FR-103).
- [ ] Prune unused shadcn components finally; update the `README` run instructions and `CLAUDE.md` (commands, deployment, no static export; only after the user agrees to the diff).

#### Tests
- [ ] E2E `e2e/a11y.spec.ts` — NFR-015: axe on home, category, product, search, cart/`/zahtev`, contact; 0 critical or serious findings; keyboard-only completion of the order flow.
- [ ] E2E `e2e/privacy.spec.ts` — NFR-013: network and cookie capture on all page types shows no third-party request and no non-essential cookie; the map is requested only after "Prikaži mapu" (US-011).
- [ ] E2E projects run on Chromium, Firefox and WebKit at 390 px and 1280 px; no horizontal scroll (NFR-019).
- [ ] E2E US-011: the five legal pages load with unique title and one h1; `/dostava` content; phone is a call link. E2E US-009: unknown address `/proizvodi/ne-postoji` shows the Serbian not-found page with search and category links.
- [ ] NFR-020: `check:strings` passes on the final pages.
- [ ] NFR-001/002/018/031 (Should): Lighthouse mobile on home, a category page with 20 products and a product page — record scores (Accessibility ≥ 95, SEO ≥ 95, Performance ≥ 85, LCP ≤ 2.5 s, CLS ≤ 0.1) in the phase notes.

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build && npm run check:seo && npm run check:strings && npm run test:e2e` pass.
**Manual**
- [ ] Walk through the whole placeholder-data app on a phone-sized window with the local production build (`npm run build && npm run start`): browse, search, filter, cart, request form, info pages. When the user asks, tag `placeholder-app` on `main` as the reference point before Payload.

#### Risks / rollback
- Legal texts are drafts: they cannot go live until the client approves them (gate item 4, Phase 11c). Rollback: do not merge the branch.

---

### Phase 7 — Payload core (three parts: 7.1, 7.2 and 7.3 Admin security; all merged into `main`)
> **Phase 7.1** "Payload setup and schema": branch `feat/payload-core`, ≈ 1.5 days, tasks under **7A**, migration `0001`, CI services, `tests/int` harness, `access.test.ts` and the localized-fields test. Human check before 7.2.
> **Phase 7.2** "Hooks and roles": branch `feat/payload-hooks`, ≈ 1.5 days, tasks under **7B**, `products.test.ts`, `categories.test.ts`, the NFR-010 tests and `admin.spec.ts`. Success: the commands below pass. Phase 7.3 follows 7.2, and Phase 7b follows 7.3 (H1 needs the media collection).
**Goal:** Embed Payload with the collections, access rules, localization, Serbian admin and role rules, so the owner can manage the catalogue (not yet used by the site).
**Covers:** FR-073, FR-074, FR-075, FR-076, FR-077, FR-079, FR-080, FR-081 (relation only), FR-109, FR-110, FR-111, FR-112, FR-137, FR-139, FR-140, FR-141, BR-011, NFR-010 (config), NFR-021, NFR-034 (uploads); Should: FR-124 (config in Phase 10)   **Depends on:** Phase 6, Phase 0 results   **Size:** L (7.1 + 7.2 ≈ 3 days; 7.3 and 7.4 below add ≈ 2 days, so Phase 7 ≈ 5 days)

#### Changes
**7A**
- [ ] Extend the existing `checks` job of §5 with Postgres and Mailpit service containers, `migrate` plus the drift check, `build` also with `DATABASE_URI` unset, `test:int`, and an `e2e/global-setup.ts` that creates the Editor and Administrator test users through the Local API before `test:e2e` (the seed arrives in Phase 8, which gives `test:int` its own database and adds `seed:reset -- --confirm && seed:placeholder` before `test:e2e`). (The app is already a server application; there is no static export to retire.) `postgresAdapter` uses `push: false` and `migrationDir`; Payload `serverURL`, `csrf` and `cors` come from `SITE_URL`.
- [ ] First Administrator (F14): `scripts/seed.ts admin --email <e>` prompts for a password (≥ 12 characters) and creates a user with `role: 'admin'`; `users.role` defaults to `editor` with `saveToJWT: true`; `users.access.create` is admin-only. It runs right after the first `migrate` on every environment, before DNS points at the host; verify `/admin/create-first-user` is unreachable once a user exists.
- [ ] Install the pinned Payload packages (versions from `spike-results.md`). New `payload.config.ts`: `db-postgres` (`DATABASE_URI`), `localization` (`sr-Latn`, default, `fallback: true`), admin `i18n` `rsLatin`, lexical editor, `graphQL: { disable: true }`, `sharp`, storage: `storage-s3` enabled only when `S3_BUCKET` is set (local disk otherwise), email adapter `nodemailer` (ADR-007), `upload` size limit 10 MB; `typescript.outputFile`; scripts `payload`, `migrate`, `generate:types`. Check Payload option names against the current docs (context7) before use.
- [ ] **Security:** the headers, CSP, cookies, uploads and login limit are built in the new sub-phase **7.3** below, because they need the S9 and S10 results and `proxy.ts`. 7.1 only sets `graphQL: { disable: true }` (NFR-051) and `lib/env.ts` rules: fail start when `APP_ENV` is `preview` or `production` and `NODE_ENV` is not `production`; if `PRELAUNCH_PASSWORD` is set and shorter than 16 characters, startup fails; if it is unset while protection is active, the app starts and `proxy.ts` answers 401 to everything except `/robots.txt` and `/health` (FR-105). Unit test for both cases.
- [ ] New `app/(payload)/` per the Payload template (layout, `admin/[[...segments]]`, `api/[...slug]`); `importMap`. Verify `/admin` renders without site CSS.
- [ ] New `cms/collections/`: `Users` (role `admin`/`editor`, `maxLoginAttempts: 5`, `lockTime: 600000`, password validation ≥ 12 characters), `Categories`, `Products`, `Media`, `Pages`; `cms/globals/`: `SiteSettings`, `PromoBanner`, `Notifications`. Every field has a Serbian label and help text per FR-075, FR-076 (including the quoted help texts for šifra, name, price, brand, minimum quantity and the image size hint of FR-079); advanced and technical fields hidden or admin-only (FR-080). `Pages` gets `versions` (max 10) and fixed slugs; the Editor can read and update title and body but cannot create or delete pages or change the `slug` field (field-level access; FR-099, FR-141). Per requirements §3.1 nobody creates or deletes pages through the admin (`access.create` and `access.delete` are false; the seed creates them with `overrideAccess`). The Lexical toolbar for `body` offers no level-1 heading, images or embeds. Add two E2E checks from US-016: the Editor edits `/reklamacije` and it shows; the Editor sees no create or delete action, the slug is read-only and a forged request gets 403. `SiteSettings`, `PromoBanner` and `notifications.orderEmail` are Editor-editable (FR-097, FR-098); in Phase 7 `Notifications` holds only `orderEmail` (the Telegram fields and their rules arrive with Phase 12's migration). Put `siteSettings` and `notifications` in one admin group "Podešavanja sajta". `isTestData` (hidden checkbox) is on `products`, `categories` and `media`. **Users access (M6):** `read` and `update`: Administrator `true`, Editor `{ id: { equals: req.user.id } }`; `create` and `delete`: Administrator only; field `role` `access.create/update` = `isAdmin`; `admin.hidden: ({ user }) => user?.role !== 'admin'` (check in the current Payload docs that hidden collection routes are denied, US-012). Create `scripts/seed.ts` here with the `admin` mode.
- [ ] New `cms/access/` (`isAdmin`, `isEditor`, `publishedOnly`): products read for anonymous visitors returns only `status = objavljen` (FR-109); Editors and Administrators see all; `users` collection `admin.hidden` and access for the Editor denied; `orders` arrives in Phase 10 and must be created with these helpers.
- [ ] Media: `imageSizes` thumb 200 w, card 480 w, gallery 1200 w with `formatOptions: webp`, original kept; mime types JPG, PNG, WebP, PDF only (NFR-034).
- [ ] Migration `0001_core` (`npm run migrate:create`); `npm run migrate` applies it. `test:int` script and `tests/int/` harness (Vitest, `vitest.int.config.ts`, real Postgres).
**7B**
- [ ] New `cms/hooks/`: `skuUnique` (unique `skuKey`, message naming the existing product, FR-077, BR-011), `buildSlug` (from the full name for products, FR-110 and FR-140; number added on conflict), `buildSearchText` (ADR-005), `fillImageAlt` (FR-139: main image = full name, others "full name, slika N", never overwrite filled values), `validateBrand` (BR-022 message "Brend ne sme da sadrži zarez."), `validateCategoryLevels` (FR-137), `blockCategoryDelete` (FR-111, message with the number of products and subcategories), `blockOrdersOnProductDelete` is not needed (the relation is nullable, FR-081).
- [ ] Admin dashboard and navigation: hide technical collections from the Editor (`admin.hidden` by role, FR-074, FR-080); admin groups in Serbian.
- [ ] Update `.env.example` (`DATABASE_URI`, `PAYLOAD_SECRET`, `S3_*`, `SMTP_*`).

#### Tests
- [ ] Integration `tests/int/products.test.ts` — US-013: duplicate šifra "CEM-050" (also with different letter case) rejected naming the existing product; slug `celicni-cekic-500-g`; slug collision gets a number; alt text scenario (2 images, "Lepak za pločice CM 11 Ceresit" and ", slika 2"; filled alt kept); product without brand; brand with a comma rejected; `searchText` built. (The FR-081 delete-with-order case moves to Phase 10 `orders.test.ts`, because `orders` does not exist yet.)
- [ ] Integration `tests/int/categories.test.ts` — US-013: third level refused; parent given to a category that has children refused; delete of a category with 24 products refused with the count ("Cement i malteri": the count includes subcategory products, 24 = 16 + 8 in "Malteri"; when products and subcategories both block, the message names both).
- [ ] Integration `tests/int/access.test.ts` — Editor can update `siteSettings` (contact, footer, payment, delivery and submit texts), the promo banner, `notifications.orderEmail`, and the title and body of each fixed page (US-011); Editor cannot create or delete a page or change a page slug; nobody creates or deletes pages through the admin.
- [ ] Integration `tests/int/access.test.ts` — US-012: anonymous `GET /api/products` returns only published; Editor's `GET /api/users` returns only themselves, a `PATCH` of their own `role` is rejected, they can change their own password at `/admin/account`, and `/admin/collections/users` is denied; the test setup creates the six pages with `overrideAccess: true`; Editor can create products; Administrator can create an Editor.
- [ ] Integration: password shorter than 12 characters rejected; 5 failed logins lock the account (NFR-010).
- [ ] E2E `e2e/admin.spec.ts` — US-012: Editor logs in at `/admin` (seeded test users in the test setup), UI is Serbian Latin, only products, categories, media, site settings, banner, pages and orders (after phase 10) are visible; `/admin/collections/users` is denied. US-013: add a product with a 6 MB photo and see it on the admin list (public page arrives in Phase 9).
- [ ] Integration: localized field stored under `sr-Latn` (NFR-021 review: a table in the test lists every customer-text field and asserts `localized: true`).

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build` pass; `npm run db:up && npm run migrate && npm run test:int` pass; CI applies migrations on an empty Postgres.
- [ ] `npm run test:e2e -- e2e/admin.spec.ts` passes.
**Manual**
- [ ] Log in as Editor at `http://localhost:3000/admin`: Serbian labels and help text on every field, the image-size hint shows, no technical menu entries; log in as Administrator and create an Editor.
- [ ] The public site still works exactly as before (still on bundled placeholder data).


**7.3 — Admin security (branch `feat/admin-security`, ≈ 1 day, after 7.2 and before 7b; human check before 7b)**
**Covers:** NFR-036 (list gate), NFR-038, NFR-039, NFR-040, NFR-041 (body limit), NFR-042, NFR-046, NFR-049, NFR-050, NFR-051   **Depends on:** 7.2, S9, S10   **Size:** M (≈ 1 day)
- [ ] **`proxy.ts` and CSP:** create `proxy.ts` and `lib/security/csp.ts` (ADR-008.3) with all security headers of NFR-038 (HSTS from `HSTS_ENABLED` at request time) and the 100 KB order-action body limit (ADR-008.5); `proxy.test.ts` (HSTS only when `HSTS_ENABLED=1`; 413 above 102,400 bytes; a 200 KB post of the replayed action id to `/` also gives 413 in `e2e/request.spec.ts`). `/health` is added to the header test in 7b. `e2e/headers.spec.ts` covers home, category, product, search, `/zahtev`, `/kontakt`, the 404 page, `/zahtev/provera`, `/api/products`, `/admin/login`, and, logged in, the dashboard, products list, a product edit with a Lexical edit and an image upload, and a page edit. It asserts the headers on each and 0 `securitypolicyviolation` events.
- [ ] **Cookies and CSRF:** `Users.auth.cookies = { secure: SITE_URL.startsWith('https://'), sameSite: 'Lax' }` and `csrf`/`cors` from `SITE_URL` only (confirm option names and defaults); do not set `serverActions.allowedOrigins`, and confirm the host forwards `Host`/`X-Forwarded-Host` so Next's own Origin check passes for the real origin. `tests/int/csrf.test.ts`: log in through `POST /api/users/login`, assert `payload-token` has `HttpOnly` and `SameSite=Lax`; `PATCH /api/products/<id>` with that cookie and `Origin: https://evil.example` fails and changes nothing (Payload may ignore the cookie instead of returning a CSRF error).
- [ ] **Uploads:** `Media.beforeValidate` reads `req.file.data` (confirm availability): `fileTypeFromBuffer` must give jpg, png, webp or pdf and match the extension; for images `sharp(buf).metadata()` width × height must be at most 50,000,000 (does not rely on `limitInputPixels`); stored name = `<random id>` plus the detected extension; `upload.pasteURL: false` (confirm the key); Serbian rejection messages of NFR-040. Check that `file-type` (ESM-only) loads in `payload.config.ts` and in `tsx` scripts. `tests/int/uploads.test.ts`: renamed `.html` and `.svg` as `.jpg` rejected, `x.php.jpg` real JPEG accepted and renamed, huge PNG rejected, and `POST /api/media` with `{url:'http://127.0.0.1:<port>/…'}` and no file rejected with 0 hits on a local listener.
- [ ] **Login limit:** hidden collection `login_attempts` (`ipHash`, `createdAt`, index, rows over 30 days deleted on each attempt, `access: () => false`) in migration `0002_login_attempts` (Phase 8 becomes `0003_category_testflag`, Phase 10 `0004_orders`); `system_flags` is created here too as a no-access collection; `IP_HASH_SECRET` and `TRUSTED_IP_HEADER` are required in `lib/env.ts` from this phase; the limiter uses `clientKey()` (ADR-008.10; test with two addresses from one /64); prefer `Users` `hooks.beforeOperation` (operation `login`) throwing a 429 `APIError`, else keep the wrapper in `lib/security/payloadRoute.ts` so the generated route file is easy to restore; a wrapper around `REST_POST` for `users/login` counts the last 10 minutes by `HMAC(ip)` and above 20 returns 429 "Previše pokušaja prijave. Pokušajte ponovo za 10 minuta." (confirm the admin form posts to this route). `tests/int/login-limit.test.ts`: the 21st attempt gives 429, another IP is allowed, a forged `X-Forwarded-For` does not help (NFR-050).
- [ ] **Errors and API surface:** `config.debug` false; `tests/int/errors.test.ts` (10 forced errors: bad slug, bad `where`, oversize id list, a failing loader, an upload error, a malformed login body and others; no body has with no `at `, `.ts`, `SELECT` or `node_modules`); `access.test.ts` extension: identical login message for unknown email and wrong password, anonymous `POST /api/media`, `/api/users` refused (NFR-049; the `/api/orders` case moves to 10a, where the collection exists), `/api/users/first-register` and `/admin/create-first-user` unusable after the first user (NFR-051). Implement TOTP for the Administrator role only (NFR-055, Must): use the native or a maintained open-source option found in S10, else build it; Editor accounts stay optional and off by default. Test: an Administrator without a valid code is refused; an Editor logs in without one. Record the S10 result, and any exception, in §10.

**7.3 Success criteria**
- [ ] Automated: `npm run lint && npm run typecheck && npm test && npm run build && npm run migrate && npm run test:int -- csrf uploads login-limit errors access && npm run test:e2e -- e2e/headers.spec.ts e2e/request.spec.ts` pass.
- [ ] Manual: the admin works with the CSP enforced (dashboard, Lexical edit, image upload) with 0 console violations; a human check before 7b.

**7.4 — Administrator second factor (branch `feat/admin-totp`, ≈ 1 day, after 7.3 and before 7b; start with a 2-hour end-to-end trial of the S10 option on the spike branch to size it)** (NFR-055, ADR-008.9)
- [ ] Implement TOTP for the Administrator role as in ADR-008.9: enrolment, encrypted secret, verify step, code-attempt limit, `seed:admin` printing the `otpauth://` URI, `seed:admin --reset-totp`, E2E test secret with `otplib`. Editors stay optional and off.
- [ ] `tests/int/totp.test.ts`: an Administrator without a valid code is refused; 5 wrong codes lock for 10 minutes; an Editor logs in without a code. Update `e2e/global-setup.ts` for the Administrator login.
- [ ] If infeasible within the S10 budget: record the exception in §10 and `security-check-<date>.md`, and store the Administrator password in a password manager (NFR-055 fallback).

#### Risks / rollback
- Version and layout problems are spiked in Phase 0; if the admin picks up site CSS, move global imports strictly into `(site)` (ADR-002).
- Rollback: do not merge the branch; `main` is unchanged.

---

### Phase 7b — Host decision and preview environment (branch `feat/preview-env`)
**Goal:** Choose the host and run the host-dependent spikes before Phase 8 seeds 1,000 images and Phase 10 relies on `after()` and SMTP from the host (C-12: spikes run before the phase that depends on them).
**Covers:** FR-105, FR-142, FR-143, FR-144, NFR-042 (Basic compare), NFR-046 (host part), US-019, NFR-027, NFR-032 (Should), NFR-025 (Dockerfile), C-04, C-09, C-12, FR-079 (limit decision), PR-09, PR-10, OQ-1, OQ-10   **Depends on:** Phase 7.3 (and 7.4); client budget (requested in Phase 0, chased at the start of Phase 7)   **Size:** L (≈ 3 days: **7b-1** pre-launch protection, local, ≈ 1.5 days = `prelaunch.ts`, the proxy pre-launch check, `robots.ts`, `/health`, Dockerfile, `proxy.test.ts`, the `prelaunch` Playwright project, `buildRobots`; **7b-2** host and preview environment, ≈ 1.5 days plus client = host decision, provisioning, `deploy-preview`, H1 to H4, runbooks, `DATABASE_URI_MIGRATE`, `patching.md`; human check between them)

#### Changes
- [ ] **[HUMAN]** Client approves the monthly budget in writing (Q-02, NFR-027); the developer chooses Vercel Pro + Neon + R2 or a VPS with Docker. If approval is not there yet, use a temporary developer-owned preview account and record it in §10.
- [ ] New `Dockerfile` (multi-stage, `output: 'standalone'`, non-root user, `HEALTHCHECK` on `/health`), `.dockerignore`, `docker-compose.prod.yml`; `app/(site)/health/route.ts` (database query, 200 or 503).
- [ ] **Pre-launch protection (FR-105, US-019):** extend the `proxy.ts` of Phase 7.3 (Next 16; `export const config = { matcher: '/:path*' }` with no exclusions, so files, `/_next/static` and `/api/media/file/*` are protected and carry `X-Robots-Tag`; tests for one built chunk, one `/images/` file and one media file without credentials give 401) with a pure, unit-tested `isProtectionActive(env)` implementing the fail-closed rule of the §2.4 matrix (FR-105). While active: HTTP Basic auth (`PRELAUNCH_USER`, `PRELAUNCH_PASSWORD`, constant-time comparison) on **everything** (pages, `/admin`, `/api/*`, Server Actions, files, `/sitemap.xml`), 401 with the body "Sajt je u pripremi.", exempting only `GET /robots.txt` and `GET /health`; header `X-Robots-Tag: noindex, nofollow` on every response including 401 (FR-142); exactly one `noindex, nofollow` robots meta in the root metadata (it replaces the FR-102 value). The owner therefore gets two logins (Basic, then Payload) on the preview and on pre-launch production; the Basic credentials are saved in the browser. New `app/(site)/robots.ts` returning `Disallow: /` while active (FR-143; Phase 9 adds the sitemap line for the off state); `robots.ts` (and later `sitemap.ts`) export `dynamic = 'force-dynamic'` (or call `await connection()`; check the Next 16 docs) and read the protection state through `getServerEnv()` at request time, because a prerendered file would bake in the build environment. `proxy.ts` sends `X-Robots-Tag: noindex, nofollow` on every response including 401s and the exempt `/robots.txt` and `/health` (FR-142); `lib/seo/robots.ts` `buildRobots(pageRobots)` forces `noindex, nofollow` while the protection is active, and every `generateMetadata` uses it (Next merges `robots` per key, so a page-level value would otherwise override the layout). The preview environment keeps `APP_ENV=preview`, so it can never be opened. Tests: `isProtectionActive` table (`local`, `ci` off; `preview` always on even with `PRELAUNCH_PROTECTION=off`; `production` on unless exactly `off`; `APP_ENV` missing or unknown on; credentials missing on); an integration/E2E run with the protection active (US-019): anonymous `GET /` 401 with a Basic challenge and `X-Robots-Tag`; wrong password 401; with credentials the page loads with exactly one robots meta and the header; an anonymous order attempt (Server Action and `POST /api/orders`) gets 401 and creates no order; `/robots.txt` disallows everything; `/health` returns 200 without credentials and no data.
- [ ] Provision the preview environment (own database, bucket, SMTP test domain, same configuration as production, NFR-032); secrets only in the host; deploy `main` to it with a `deploy` job in `.github/workflows/nextjs.yml` (runs only on `main` after `checks`; 11b adds the production target and the migration and backup steps). This is the first public deployment, and it runs under the pre-launch protection (`APP_ENV=preview`). Share the Basic-auth credentials with the client only (and with the G-02 testers when needed); if they leak, change them and redeploy within one working day.
- [ ] Host spikes, run on the preview host before any bulk image upload. Each has a pass threshold and a fallback; record the result (PASS, or FAIL and the fallback taken, then a re-run that must PASS) in `notes/spike-results.md`:

| # | Spike | Pass | Fallback if it fails |
|---|---|---|---|
| H1 | 10 MB upload: upload a 10 MB JPG through the admin to storage (R2 or the host's bucket); check all sizes (thumb, card, gallery) are generated | The file uploads with no timeout, no size error and no HTTP 413, and the three WebP sizes exist | 1. Raise the limits that apply to the host: on a VPS, the reverse proxy (`client_max_body_size 12m` in nginx or the Caddy/Traefik equivalent) and any app body limit (check the current Next and Payload docs for the Server Action and route body-size options). `upload_max_filesize` applies only if PHP is in the path, so it is not relevant to this stack. 2. If the host's limit is fixed (for example the Vercel function body limit of about 4.5 MB), use `clientUploads` (direct-to-storage upload); if that fails too, set the FR-079 limit to 4 MB and change its help text now (C-12). Re-run with the new limit |
| H2 | Cold start: after at least 10 minutes idle, time the first request to `GET /health` (it runs a database query) and to `/kategorije/<slug>` (app cold start only, the page still reads placeholder data) from a machine in Serbia, 5 repetitions each. **H2b** repeats the category-page timing on preview after Phase 9 is merged (database-backed page) | The first request answers within 3 seconds (the NFR-003 limit; p95 ≤ 3 s over the 5 runs, so none above 3 s) | 1. Add a keep-alive ping (an external monitor or a cron hitting `/health` every 5 minutes; `/health` runs a database query, so it also keeps the database awake) or change the host's sleep or auto-suspend setting (for example Neon's scale-to-zero delay). Check the cost of keeping the compute awake against the NFR-027 budget. 2. If it still fails, move to the VPS option (C-12) or use tagged caching (ADR-004). Re-measure |
| H3 | Email sending: new `scripts/send-test-email.ts` (`getPayload()` and `payload.sendEmail()` through the nodemailer adapter of Phase 7, run with the preview environment variables), or the Payload forgot-password email for the Administrator. **H3b** (the order-dependent part) runs in the Phase 10a manual check: one request on preview sends its email through `after()` | The message arrives in the notification inbox (not spam) with no error logged and the headers show SPF and DKIM pass; for H3b also `emailStatus = sent` on the order within 2 minutes | Switch to another SMTP provider (Resend, Postmark or Brevo, C-09; only environment variables change, ADR-007), check SPF, DKIM and DMARC on the sending domain, and re-run. Until it passes, the stored order stays the source of truth (C-09) |
| H4 | sharp on the host (only if Vercel is chosen) | Image sizes are generated on the host with no error | Use the VPS option, or generate sizes outside the request path; record the choice in §10 |
- [ ] Write the chosen host's runbook in full (`docs/runbooks/<host>.md`: provisioning, environment variables per §2.4, migrations, domain and TLS, cron for the jobs endpoint, cost lines); the other host gets a one-page outline. NFR-025 is met by the Docker rebuild drill in 11b.

- [ ] **Security in 7b (ADR-008, NFR-042, NFR-046):** extend `proxy.ts` of 7.3 with the pre-launch check (the 401 response also carries the headers and CSP); add `/health` to `e2e/headers.spec.ts`; add `lib/security/prelaunch.ts` and its direct calls (ADR-008.4) with `tests/unit/prelaunch-dib.test.ts`; add `DATABASE_URI_MIGRATE` (the `migrate` script and both deploy jobs use it; the app role has only `SELECT, INSERT, UPDATE, DELETE` and sequence usage, with `ALTER DEFAULT PRIVILEGES` for the migrator role in the runbook); record the NFR-046 database allow-list decision with the host choice (VPS: firewall or `pg_hba`; Vercel + Neon: record an exception or buy the plan, the client decides with the budget); write `docs/runbooks/patching.md`; check `Secure` on the login cookie with `curl -si` against preview.

#### Tests
- [ ] Results recorded in `notes/spike-results.md` (host section); `GET /health` on preview returns 200.
- [ ] `tests/unit/proxy.test.ts` calls the exported `proxy()` with `NextRequest` objects and stubbed env: the `isProtectionActive` table; no credentials → 401 + `WWW-Authenticate: Basic` + `X-Robots-Tag`; wrong credentials → 401; right credentials → pass-through with `X-Robots-Tag`; `/health` and `/robots.txt` need no credentials; `/admin/create-first-user` always 404 while active (defence in depth); `/admin/*`, `/api/*` and Server Action POSTs need credentials.
- [ ] Playwright project `prelaunch` (`e2e/prelaunch.spec.ts`) whose `webServer` runs `APP_ENV=preview PRELAUNCH_USER=e2e PRELAUNCH_PASSWORD=e2e-pass npm run start -- -p 3100` and covers the US-019 scenarios (anonymous 401, wrong credentials, credentials pass, anonymous order attempt, preview cannot be switched off, `robots.txt` readable). Both are in the Automated success criteria.
- [ ] `deploy-preview` job: `needs: [checks]`, `if: github.ref == 'refs/heads/main'`, `environment: preview`; steps `npm run migrate` against the preview `DATABASE_URI`, then deploy. Vercel only: turn off Git deployments in `vercel.json` now (check the current key) so no unprotected branch preview exists.

#### Success criteria
**Automated**
- [ ] `docker build .` succeeds; CI is green; `curl https://<preview>/health` returns 200; `curl -i https://<preview>/` returns 401 without credentials and carries `X-Robots-Tag: noindex, nofollow`; `curl https://<preview>/robots.txt` returns `Disallow: /`.
**Manual**
- [ ] Admin login on preview works; a 10 MB photo uploads and shows in all sizes; a test email sent from the host (H3) reaches the inbox. (The `after()` order email is checked as H3b in Phase 10a.)

#### Risks / rollback
- A failed spike changes a limit or the host (C-12 fallbacks) before data work starts. Rollback: tear down the preview environment.

---

### Phase 8 — Seed and import (branch `feat/seed`)
**Goal:** The developer's one-time load of the placeholder catalogue and of the client's Excel template with images, and the go-live reset.
**Covers:** FR-085, FR-115 (products and media; orders in Phase 10), FR-116, FR-134, FR-135 (reader side), BR-014, NFR-007 (Should)   **Depends on:** Phase 7b   **Size:** M (≈ 1.5 days)

#### Changes
- [ ] Modified `scripts/seed.ts` (created in Phase 7 with the `admin` mode; run with `tsx`, Payload Local API, `overrideAccess: true`, `context.skipRevalidate`): modes
  - `placeholder` (FR-116) is the **single standard seed** (there is no separate content-only mode). It creates (a) the six fixed legal and info `pages` (privatnost, uslovi-kupovine, reklamacije, dostava, kontakt, o-nama), converted from `data/placeholder/pages.ts` to Lexical JSON with the current richtext-lexical conversion helper (check the docs); (b) the globals `siteSettings`, `promoBanner`, `notifications` with placeholder values; (c) ≥ 10 categories and ≥ 100 dummy products, with every category, product and media record `isTestData: true`. Pages and globals are not flagged. It is idempotent, with explicit rules (M3): **pages** match by `slug`, created if missing, never updated; **categories and products** match by `slug` / `skuKey`, created if missing, never updated; **media** match by `filename` with `isTestData: true` and are reused; **globals** are read and only fields whose current value is empty (`null`, `''`, `[]`) are filled, a non-empty field is never changed; `notifications.orderEmail` stays empty (the FR-132 warning remains until cutover step 4). Placeholder values must pass field validation (for example `placeholder@example.com`; put the `[PLACEHOLDER` marker in text fields). It refuses to run when any product without `isTestData` exists unless `--force`, and permanently after `seed lock`.
  - `catalog --file <xlsx> --images <dir>` (FR-134): reads the template with `read-excel-file`; creates categories only from the sheet "Kategorije" (at most two levels, matched ignoring case and diacritics); creates products with every column of FR-076 that the template holds; no stock quantity; status "Objavljen"; slugs by FR-110; no `isTestData`; skips and reports each invalid row (missing or duplicate šifra, unknown unit or package unit, price not a whole number, missing category, new šifra without name, category, unit or price, any row containing `[PLACEHOLDER`); re-run updates every template column for products matched by šifra, an empty optional cell clears the field, an empty required cell makes the row invalid, existing media with the same file name are reused; prints a Serbian report with row numbers and reasons.
  - `reset` (FR-115): deletes **only** records with `isTestData`, in this order: test products → their media → test subcategories → test parent categories; it never touches `pages` or globals; orders and counter are added in Phase 10; prints what it deleted and refuses to run without `--confirm`.
  - `reset` first runs a preflight that aborts with a report before deleting anything if a non-test product sits in a test category or a non-test record references test media.
  - `lock` (M4, Phase 10, runbook step 12): writes `go_live_at` into a new `system_flags` table (migration `0003_orders` in Phase 10); afterwards `reset` and `placeholder` refuse permanently ("Sajt je pušten u rad; reset i placeholder su zaključani."); removing the flag takes documented SQL.
  - `verify`: exits non-zero unless 0 records have `isTestData` and (from Phase 10) 0 orders exist and the counter is empty.
- [ ] Schema: add hidden checkbox `isTestData` to `categories` (§3) with migration `0002_category_testflag`.
- [ ] Image attachment (FR-085): `<šifra>.jpg|jpeg|png|webp` is the main image, `<šifra>-2` … `-8` the others in order; the šifra match ignores case; a file matching no product is listed in the report.
- [ ] New `scripts/lib/` row-mapping module (pure: row → product input + errors) with Vitest coverage; a small fixture template `tests/fixtures/sablon-test.xlsx` and fixture images.
- [ ] Align the hand-built template of Phase 0 with the reader (column names, "Specifikacija" parsing `Naziv: vrednost | …`), and update the Phase 0 file if they differ.
- [ ] **Test databases (plan v0.9, review MAJOR 1):** `test:int` runs against its own database (`pregmat_int`; created by `db:up` through an init script and in the CI service container; each integration suite removes what it creates), so integration products without `isTestData` never reach the E2E database. The E2E database is rebuilt before every `test:e2e` run, in CI and locally: `seed:reset -- --confirm && seed:placeholder`. The NFR-004 500-row timing of Phase 9 uses a third database (`pregmat_perf`).
- [ ] Scripts `seed:placeholder`, `seed:catalog`, `seed:reset`, `seed:verify`; add `npm run seed:reset -- --confirm && npm run seed:placeholder` before `test:e2e` in the `checks` job; `seed:admin` was added in Phase 7 and `seed:lock` arrives in Phase 10a. Seed `promoBanner` with `active: false` and no image (or let `reset` null global references to test media before deleting; a `seed.test.ts` case covers it).

- [ ] **Security (NFR-044):** `seed:catalog` accepts only `.xlsx` (reject `.xlsm`, `.xlsb` and files containing `xl/vbaProject.bin`); cells are read as values and a formula cell is rejected with a report line. Test: an `.xlsm` fixture is refused; a leading `'` added by an export is removed on read.

#### Tests
- [ ] Unit (row mapper): bad row cases — empty price, unknown unit, duplicate šifra, missing category, `[PLACEHOLDER` row; specification parsing; brand normalisation; subcategory resolution.
- [ ] Integration `tests/int/seed.test.ts` — US-018: seed on an empty database gives ≥ 10 categories and ≥ 100 products all `isTestData`; US-020: first load of the fixture (categories, units, prices, brand where present, `LEP-001.jpg` and `LEP-001-2.jpg` first and second image); one bad row reported and the rest imported (row 7 price missing); re-run creates no duplicates; clearing the "brend" cell and re-running clears the brand; unmatched image `XYZ-999.jpg` reported; `reset` removes seeded products, media and categories only: afterwards 0 records have `isTestData` while the 6 pages and 3 globals remain; running `seed:placeholder` twice creates no duplicates and does not overwrite an edited page body or setting; after `seed:placeholder` the published products of `izolacija` number exactly 30, at least one is flagged with a price ≤ 1000 RSD and at least one costs more than 1000 RSD (C-10, US-002, US-017).
- [ ] Timing (Should, NFR-007): a 500-row template with 1,000 images runs in ≤ 10 minutes on the developer machine (the production-host run happens in Phase 11); record the time.

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build && npm run migrate && npm run test:int` pass.
**Manual**
- [ ] `npm run seed:placeholder` then open the admin: categories and products look right, images attached; `npm run seed:reset -- --confirm` empties them; the hand-built template round-trips through `seed:catalog`.

#### Risks / rollback
- If the 500-row run exceeds the limit: run in batches of 100 rows (C-12). Rollback: `seed:reset`, or drop the local database (`npm run db:down -- -v`).

---

### Phase 9 — Data swap and site content (branch `feat/data-swap`)
**Goal:** The site reads from Payload instead of the bundled placeholder data; the owner edits site texts, banner and legal pages in the admin; SEO files are generated by the server.
**Covers:** FR-036 (server), FR-097, FR-098, FR-099, FR-100, FR-101, FR-102, FR-103, FR-138 (data), FR-066 (from admin), NFR-004, NFR-006, NFR-011, NFR-031 (Should), BR-017   **Depends on:** Phase 8   **Size:** L (≈ 2 days; checkpoints 9A data swap, 9B content and SEO)

#### Changes
**9A**
- [ ] Modified `services/productService.ts`: Payload Local API implementation (`payload.find({ collection:'products', where:{ status:{ equals:'objavljen' } }, pagination:false, depth:1, overrideAccess:false, select:{…} })`; check option names in the current docs; without `pagination:false` Payload returns only 10 documents), mapped to `CatalogProduct`, then `applyListQuery()`; `React.cache` per request. Replace the placeholder loaders behind `services/*` (the pages already await `searchParams` and render on the server since Phase 3).
- [ ] **Dynamic rendering (F10):** verify that `kategorije/[slug]` and `proizvodi/[slug]` and every data page are dynamic (no `generateStaticParams`; the loaders opt into dynamic rendering with `await connection()` from `next/server` or segment config; check the Next 16 docs), otherwise pages are prerendered at build and go stale (NFR-006) or the build needs a database. Success: `next build` with `DATABASE_URI` unset succeeds and lists these routes as dynamic.
- [ ] Images through `next/image` with the Payload sizes and explicit width and height (NFR-031).
- [ ] `services/cartCheckService.ts` `getCartSnapshot` switches from placeholder data to the Payload `find` (`overrideAccess: false`, explicit `select`); the route handler `app/(site)/zahtev/provera/route.ts` of Phase 5 stays as it is (FR-036, ADR-004).
- [ ] Confirm the CI of §5 still passes with the data swap. The category and product pages are already dynamic (ADR-001), so only the loaders in `services/*` change.
**9B**
- [ ] Modified `settingsService` and new `pageService` and `bannerService` reading the globals and `pages` (FR-097, FR-098, FR-099); info pages render the Lexical body (`@payloadcms/richtext-lexical/react`); `InfoPage` renders the Lexical body only (the `/kontakt` `ContactBlock` of Phase 6 stays above it, so the `tel:` and `mailto:` links, hours and the "Prikaži mapu" control come from `siteSettings`; the `p-flows.spec.ts` phone-change test asserts the `/kontakt` `tel:` href) (`data/placeholder/pages.ts` is read only by `scripts/seed.ts` from now on). The standard seed (Phase 8) has already created the six fixed pages and the three globals from `data/placeholder` (placeholder text still marked `[PLACEHOLDER`).
- [ ] New `app/(site)/sitemap.ts` (categories, published products, info pages, production URLs from `SITE_URL`) and extend `app/(site)/robots.ts` of Phase 7b: with the protection inactive it references the sitemap and blocks nothing public (FR-103); while active it still disallows everything (FR-143). Sitemap URLs are absolute from `SITE_URL`; add the US-017 scenario "Sitemap and robots after go-live" (production build with `APP_ENV=production`, `PRELAUNCH_PROTECTION=off`; a product in "Nacrt" is absent; `lang="sr-Latn"`).
- [ ] FR-102: the canonical and `noindex, follow` rules of Phase 3 are verified against Payload data; add `noindex, follow` to `/zahtev` if not yet present.
- [ ] Parent-category pages show subcategory links and the products of all descendants; the home grid shows top-level categories only; the header menu shows two levels (FR-138).
- [ ] An Editor change must show on the public site within 60 s (NFR-006): with ADR-004 it shows on the next request; verify each change type (product in "Objavljen", price, availability switch, image, banner, text).

- [ ] **Security (NFR-037, NFR-036):** new `components/content/RichText.tsx` wrapping Payload's `RichText` with custom `converters` (confirm the API): links render only when `isSafeHref(url)` (`https:`, `http:`, `mailto:`, `tel:`, or a relative URL starting with `/` but not `//`), otherwise plain text; node types outside the allow-list (paragraph, heading h2–h4, list, listitem, link, autolink, text, linebreak, quote) render nothing; `LinkFeature({ validateUrl: isSafeHref })` on `pages.body` (confirm the option). Test `tests/unit/richtext.test.tsx`: `javascript:alert(1)`, `data:text/html,…`, `//evil.example`, `<script>` in a text node, an unknown node type. New `tests/int/injection.test.ts`: send `' OR 1=1 --`, `'; DROP TABLE products; --`, `%`, `_`, `\`, 10,000 × `a` and `𝔘ñí` to `/pretraga?q=`, `/kategorije/<slug>?sort=`, `?cenaOd=`, `?brend=`, `/zahtev/provera?ids=` and `/api/products?where[name][like]=`: no 500, counts at or below the baseline, the `products` count unchanged afterwards; a search for `%` finds only names containing `%`.

#### Tests
- [ ] Integration `tests/int/public-endpoints.test.ts` — NFR-011: unauthenticated calls to `/api/products?where[status][equals]=nacrt`, `/api/orders`, `/api/users`, `/api/graphql`, `/zahtev/provera?ids=<draft id>` and `/api/products` return no "Nacrt" product, no order, customer or user data.
- [ ] Integration: 150 seeded products → `listProducts({})` reports 150 in total (no silent 10-document page). E2E/integration: change a price through the Local API, reload, the new price shows with no rebuild (NFR-006). NFR-011 probe also calls `/api/payload-preferences`, `/api/payload-locked-documents`, `/api/payload-migrations`, `/api/payload-jobs` and `/api/users/me`.
- [ ] Integration: `cartCheck` — US-005: price changed shows the new price; flagged → "Nema na stanju"; draft or deleted → absent and marked.
- [ ] E2E data isolation (plan v0.9, review MAJOR 1): `e2e/global-setup.ts` aborts with a clear message unless `izolacija` has exactly 30 published products. Specs that change data (US-013 add product and availability switch, US-016, the NFR-006 price change) use products of `hidroizolacija` or a category the test creates, never `izolacija` or `lepkovi`, restore the state in `afterAll`, and run in a separate single-worker Playwright project (Chromium, `workers: 1`) after the read-only projects.
- [ ] E2E `e2e/p-flows.spec.ts` (server build against the seeded database): the three flows of NFR-023 again; US-013: Editor adds a product with a photo, the product page shows it at the right sizes; switches "Nema na stanju" → badge and "Pozovite za dostupnost" appear and search for the šifra still finds it; US-016: change the phone in site settings → call button, footer and `/kontakt` update; banner with end date; four trust-bar items; US-011 "Owner updates a legal text" is run as the **Editor** (title and body edit succeeds; create and delete are denied).
- [ ] E2E `e2e/seo.spec.ts` — US-017: JSON-LD InStock and OutOfStock (no `noindex` for the latter); `/kategorije/izolacija?sort=cena-rastuce` has `noindex, follow`; `?strana=2` of the seeded 30-product category (`izolacija`) canonical to itself and no `noindex`; sitemap lists categories, products and info pages; robots references the sitemap; `lang="sr-Latn"`.
- [ ] Performance: NFR-004 — 100 searches against the seeded 500-row catalogue p95 ≤ 1 s (use a generated 500-row fixture through the seed, in the separate `pregmat_perf` database, never the E2E database); NFR-006 timing recorded; re-run axe (NFR-015) and the privacy capture (NFR-013) against the server build.

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build && npm run migrate && npm run test:int && npm run test:e2e` pass; `grep -rn "data/placeholder" app components services lib` finds nothing (after Phase 9 only `scripts/` and tests read the placeholder data); the build output marks `/robots.txt` and `/sitemap.xml` as dynamic.
**Manual**
- [ ] On the seeded database the site behaves exactly as it did on the placeholder data. The Editor changes a price, the availability switch, a photo, the banner and a legal text; each shows on the public site within 60 s without a rebuild.

#### Risks / rollback
- If NFR-003 later fails (Phase 11b), switch to tagged caching (ADR-004). If search misses NFR-004, push the word filter into SQL `like` on `searchText`, then add a trigram index.
- Rollback: do not merge the branch; `main` is unchanged.

---

### Phase 10 — Orders (two phases: 10a and 10b)
> **Phase 10a** "Order pipeline": branch `feat/orders-pipeline`, size ≈ 1.5 days, tasks under **10A**. Success: `placeOrder.test.ts`, `orders.test.ts` and the submit + Mailpit E2E pass. Human check before 10b.
> **Phase 10b** "Order admin views": branch `feat/orders-admin`, size ≈ 1 day, tasks under **10B**. Success: `order-admin.test.ts` and the dialog and dashboard E2E pass.
> **10a also adds (M2):** `scripts/send-test-orders.ts`: calls the Server Action over HTTP with a fresh `submissionId` and a distinct customer name ("Test NFR-029 #n") per order and an `--interval` option; on preview it sends `X-Test-Orders: $TEST_ORDERS_TOKEN`, which skips only the FR-045 rate limit and only when `TEST_ORDERS_TOKEN` is set (unit test: ignored when unset); on production use `--interval 150` (2.5 minutes). Also add the `system_flags` table and the `seed lock` mode (M4).
**Goal:** The request pipeline end to end: validated server action, stored order with a number, notification, confirmation, and the owner's order views.
**Covers:** FR-044, FR-045, FR-046, FR-049, FR-051, FR-052, FR-053, FR-090, FR-091, FR-106 to FR-108 (server), FR-126, FR-132, FR-115 (orders and counter), FR-134 guard, BR-004, BR-005, BR-006, BR-015, BR-016, NFR-005, NFR-026, NFR-033, NFR-034 (server); Should: FR-119, FR-124, FR-128, NFR-014   **Depends on:** Phase 9   **Size:** L (≈ 2.5 days; checkpoints 10A pipeline, 10B admin views)

#### Changes
**10A — Pipeline**
- [ ] New `cms/collections/Orders.ts`, `OrderCounters.ts`, `OrderAttempts.ts` per §3: access per ADR-005 (read and update for Editor and Administrator, create false, delete Administrator only, field-level update rights); the `beforeChange` hook that enforces the BR-006 transitions by role; migration `0003_orders` (orders, counters, attempts, `system_flags`; Payload prefixes migration names with a timestamp).
- [ ] New `lib/orders/placeOrder.ts` (framework-free, `deps` injected: product loader, clock, counter, persistence, notifier) and `lib/orders/fingerprint.ts`, `belgrade-year` use; `services/orderService.ts` keeps its `'use server'` signature from Phase 5; this phase replaces the mock body with the real pipeline. Steps exactly as ADR-003; the counter strategy is the one chosen in spike S4.
- [ ] New `lib/orders/notify.ts`: builds the email "Novi zahtev [broj]" (number; date and time in Europe/Belgrade; name; phone as `tel:` link; address or "Preuzimanje u radnji"; email, company name and PIB if entered; note; per line šifra, name, brand when present, quantity with unit, packaging, unit price, line total; "Okvirni iznos"; link to the order in the admin), all customer text escaped (NFR-034); `Reply-To` is the customer's email when given (FR-119); sent by the nodemailer adapter to `notifications.orderEmail`; sets `emailStatus` and logs errors with time and order number (NFR-026); an empty address marks the order `failed` immediately (FR-132).
- [ ] **Security (NFR-041, NFR-043, NFR-047):** `notify.ts` puts only "Novi zahtev" and the order number in the subject, takes Reply-To only from an email that passed a strict check (no CR, LF or comma) and escapes every customer string with `escapeHtml()`. `placeOrder` counts `orders` with `createdAt` in the last hour (inside the transaction); at 100 or more it still stores the order, sets `suspicious: true` (checkbox "Sumnjiv"; the `status` stays "Nova") and writes `system_flags.global_limit_hit_at` (accept-and-flag, requirements NFR-041); the 10B `beforeDashboard` shows "Neuobičajeno mnogo zahteva u poslednjih sat vremena – proverite ih." while that time is under 24 hours ago. No public route returns an order by number or id. Tests: `notify-security.test.ts` (`a@b.rs\r\nBcc: x@y.rs`, CR/LF in the name, `<script>` in name and note), `placeOrder.test.ts` with a fake clock and 100 existing orders (the 101st is stored and flagged), `order-admin.test.ts` (warning renders), `submitOrder` calls `assertPrelaunchAccess` first (add it to `prelaunch-dib.test.ts`); an order POST with `Origin: https://evil.example` is rejected and stores nothing (`e2e/order.spec.ts`, NFR-039); anonymous `POST /api/orders` is refused (moved here from 7.3); the FR-045 test uses two addresses from one /64 (NFR-050); `injection.test.ts` extension with SQL strings in every order field, `public-endpoints.test.ts` extension with `/api/orders/<id>`, `/api/orders?where[number][equals]=PG-2026-000001`, `/api/orders/count`, `POST /api/graphql` and `/zahtev/PG-2026-000001` (404).
- [ ] Modified `RequestForm`: calls the real Server Action; maps `{ok:false}` codes to Serbian messages (field errors, rate limit, FR-126 text with marked items kept in the cart, FR-107 text); shows `OrderConfirmation` on success and empties the cart.
- [ ] **E2E isolation from the rate limit (F7/M7 review):** a Playwright fixture `orderIp` sets `extraHTTPHeaders: { 'X-Forwarded-For': '10.<worker>.<n>.<m>' }`, unique per test (`TRUSTED_IP_HEADER=x-forwarded-for` in dev and CI only, per §2.4); the US-006 rate-limit E2E reuses one fixed IP for 6 submits; order-test customer names include the test title and the browser name so FR-108 fingerprints never collide. Unit tests in `placeOrder.test.ts`: a persistence fake that throws → `{ok:false, code:'server_error'}` and nothing stored; an `orders.test.ts` case with a counter dependency that throws inside the transaction → 0 orders and the counter unchanged (FR-107).
- [ ] Rate-limit cleanup of `order_attempts` older than 30 days on each submit (NFR-014); (`IP_HASH_SECRET` and `TRUSTED_IP_HEADER` are already required since 7.3.)
- [ ] Modified `scripts/seed.ts`: `reset` also deletes all orders and resets `order_counters` so the next number is `PG-<year>-000001` (FR-115; prints the number of orders and requires `--confirm-delete-orders`); `catalog` refuses to run while orders exist unless `--allow-existing-orders` (FR-134).
- [ ] Password reset email for Editors with a 1-hour link (FR-124) through the same adapter.
**10B — Admin views**
- [ ] Orders list (newest first): columns number, date, customer name, phone, "Okvirni iznos", status, mark "Email nije poslat"; rows with status "Nova" highlighted (custom cell, FR-090); order view with customer data and lines with quantity, unit (BR-021) and line total (customer text escaped).
- [ ] Status change with a confirmation dialog naming the new status, before anything is saved (FR-091), plus editing the internal note; BR-006 transitions by role; Editor has no delete action (BR-016). Implementation per spike S8 (custom field component, or the fallback action).
- [ ] Admin first page `beforeDashboard` component: counts of "Nova" orders and of orders with "Email nije poslat", each linking to the filtered list (FR-128), and the warning "Adresa za obaveštenja o zahtevima nije uneta" while the address is empty (FR-132).

#### Tests
- [ ] Unit `lib/orders/placeOrder.test.ts` (with fakes) — US-007: tampered price 1 RSD is ignored (stored 850); flagged product aborts with the FR-126 code and stores nothing; price changed to 900 is stored at 900 with the total at 900; US-006: honeypot stores nothing and returns `number: null`; more than 5 attempts in 10 minutes rejected; duplicate submission with the same fingerprint within 60 seconds stores one order; the number format `PG-YYYY-NNNNNN` with Europe/Belgrade year around 31 December and midnight (NFR-033); `submissionId` duplicate returns the existing confirmation.
- [ ] Integration `tests/int/orders.test.ts` (real Postgres, Mailpit) — US-008: valid order stored with status "Nova", snapshots (name, brand empty if none, packaging, šifra, unit, unit price, quantity), number `PG-2026-000001`, second order `…000002`; 20 parallel submissions give 20 unique consecutive numbers; email arrives in Mailpit with subject "Novi zahtev PG-2026-000001", customer data, lines with "2,5 m²" and "Okvirni iznos"; no email goes to the customer's address and the customer's email appears in the shop email; email service down → order stored, `emailStatus = failed`; empty notification address → order marked failed; HTML in name and note is escaped in the email; deleting a product leaves the stored order and its lines unchanged (FR-081, moved here from Phase 7); a line without brand has no brand label in the email (US-013); a repeated `submissionId` or fingerprint duplicate returns the existing order's `{number, lines, total}` (F30; the form creates `submissionId` on mount and regenerates it only after success or a change of cart or form); unauthenticated REST cannot read or create orders (NFR-011).
- [ ] Integration `tests/int/order-admin.test.ts` — US-015: Editor changes "Nova" → "Potvrđena", lines unchanged; "Nova" → "Otkazana"; "Završena"/"Otkazana" cannot be left by the Editor but can by the Administrator (BR-006); Editor cannot delete or edit other fields; `reset` restarts the counter (US-018: 2027-02-15 → `PG-2027-000001`).
- [ ] E2E `e2e/order.spec.ts` — flow 1 of NFR-023 end to end against the server build: submit, see confirmation and number, cart empty, email in Mailpit; US-006 double tap yields one order; US-015: admin shows the order first with "Nova", counts and links on the first page, the warning when the address is empty, and the confirmation dialog on "Otkazana".
- [ ] Performance: NFR-005 — 50 test orders, p95 ≤ 3 s from submit to confirmation (recorded; formal run on the preview host in Phase 11).

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build && npm run migrate && npm run test:int && npm run test:e2e` pass.
**Manual**
- [ ] In dev, place an order from a phone-sized window; it appears in the admin and in Mailpit (`http://localhost:8025`). Stop Mailpit, place another: the visitor still sees the confirmation and the admin shows "Email nije poslat". As Editor, change a status through the dialog.
- [ ] **H3b (after the 10a merge):** place one request on the preview environment: the email arrives within 2 minutes and the order shows `emailStatus = sent`.

#### Risks / rollback
- The counter and the transaction are the riskiest mechanisms (ADR-003); the 20-parallel-submission test must stay in CI. If the S8 custom components take longer than a day, ship the fallback (a status action with its own confirmation modal) and note it in §10.
- Rollback: revert on `main`. The preview database keeps the additive migration, and the previous build still runs on it (migration rule).

---

### Phase 11 — Hardening and cutover (two phases: 11b operations, 11c cutover and gate)
Hosting, Dockerfile, preview environment and host spikes are in **Phase 7b**. Both parts below use branch `feat/release` (11b) and `feat/cutover` (11c) with a human check between them.

**Goal:** A backed-up, monitored, measured production site and a signed go-live gate; production is deployed from `main`.
**Covers:** NFR-009, NFR-010, NFR-012, NFR-027 (gate), NFR-028, NFR-029, NFR-030, NFR-003 (Should), NFR-005, NFR-008, NFR-025, NFR-026, NFR-032 (Should), INT-001 to INT-004, INT-006, G-01 to G-04, G-06, G-07, FR-071, FR-115, FR-134, C-08, C-09   **Depends on:** Phases 7b and 10b; client inputs (Dep-1, domain Q-03)   **Size:** 11b M (≈ 1.5 days), 11c M (≈ 1.5 days plus waiting on the client)

#### Changes
**11b — Operations hardening**
- [ ] Production deploy pipeline (F17), in `.github/workflows/nextjs.yml`: a `deploy-production` job triggered by `workflow_dispatch` with `environment: production` and the developer as required reviewer; merges to `main` deploy only to preview (the `deploy-preview` job of 7b); log this as a refinement of C-06 in §10. (Pages was removed in Phase 1a.) **Vercel:** Git deployments are already off (7b); the job takes a `pg_dump`, runs `npm run migrate`, then `vercel deploy --prebuilt --prod`. **VPS:** CI builds an image, pushes it to GHCR after the checks; on the server `docker compose pull && docker compose run --rm app npm run migrate && docker compose up -d`. Rollback: redeploy the previous deployment or image (valid because migrations are additive); otherwise restore the pre-migrate dump.
- [ ] Backups (F16, NFR-009), written into the chosen runbook: **VPS:** a cron or sidecar runs `pg_dump -Fc` daily into a separate off-host bucket (lifecycle 14 days) and `rclone sync` of the media bucket to the backup bucket. **Vercel + Neon:** a GitHub Actions `schedule` job at 02:00 Europe/Belgrade runs `pg_dump` against Neon and uploads to a separate R2 backup bucket plus the media sync; Neon's restore window is secondary. Backup credentials differ from app credentials. Restore commands (`pg_restore --clean --no-owner`, `rclone sync`) are in the runbook; **[HUMAN]** run the restore drill into a clean environment and write `docs/runbooks/restore-drill-<date>.md` with measured RPO and RTO (gate item 2).
- [ ] **Security verification (NFR-045, NFR-046, NFR-048):** run the OWASP ZAP baseline (`zaproxy/zap-stable`, `zap-baseline.py -t https://<preview> -r zap.html`) with the Basic credentials sent as a header on every request (`ZAP_AUTH_HEADER*` variables; confirm the names in the current ZAP docs), after `seed:placeholder`, with seed URLs `/`, one category, one product, `/pretraga?q=cement`, `/zahtev`, `/kontakt`, `/admin/login`; the run is valid only if the report shows more than 30 URLs scanned with status 200. Run `e2e/headers.spec.ts` against preview with `httpCredentials`. Mozilla Observatory and `e2e/headers.spec.ts` against the production domain run after the go-live action (11c step 15). Fix or accept in writing (developer and client) every finding; `docs/runbooks/security-check-<date>.md` also holds the injection checklist of NFR-036, NFR-037 and NFR-043 with each payload and its result. Attach `audit-ci` output to the go-live checklist. Host checklist: app database role without superuser rights, database not public, TLS to the database, bucket without public listing or write, backups encrypted with separate credentials, one account per person (no shared login). Sign-off: the developer reviews and signs all scan findings in `security-check-<date>.md`; record any TOTP exception (NFR-055). Add a "Bezbednost naloga" section to `docs/uputstvo-za-administraciju.md` (RR-06). `docs/runbooks/incident.md` (NFR-054, Should).
- [ ] Security checklist: HTTPS only with redirect; admin password length and lockout verified on the host; `TRUSTED_IP_HEADER` set to the host's real header; `/admin/create-first-user` unreachable; secret scan of history and bundle (NFR-012); `.env.example` complete.
- [ ] Logging rule (F33, NFR-026): logs carry order number, error code and time only, never name, phone, address, email or note; the persistent record is `emailError` on the order; note the host's log retention or add a log drain for 30 days.
- [ ] Uptime monitor on `/health` alerting the developer within 5 minutes (INT-006, NFR-008, NFR-026); forced-failure test of order-email logging.
- [ ] **[HUMAN]** Timed rebuild drill from the repository on a clean Docker host (NFR-025, ≤ 2 h, documented).
- [ ] Measurements on the preview host, recorded: NFR-005 (50 orders), NFR-003 (100 warm, 20 cold requests from Serbia), Lighthouse (NFR-001/002/018/031), seed run of 500 rows with 1,000 images (NFR-007; batches of 100 rows if over 10 minutes).
- [ ] `docs/uputstvo-za-administraciju.md` in Serbian with screenshots (add a product, change a price, "Nema na stanju", process a request, edit the banner) for the owner training (F34).

**11c — Cutover and go-live gate**
- [ ] `/privatnost` update (F18, FR-071): name the chosen providers, their regions and the transfer basis; send **all** final legal texts for written approval. Gate item 4 may only be ticked after this task.
- [ ] New `scripts/check-live.ts` (`npm run check:live -- --base-url https://<domain>`): crawls `sitemap.xml` and the fixed pages; fails on `[PLACEHOLDER`, on any string from `data/placeholder/settings.ts`, on `noindex` outside the FR-102 list, and on a `robots.txt` without a sitemap line.
- [ ] New `docs/runbooks/go-live-cutover.md` with the exact order (F15, B1, B2, M1, M4), using exact commands such as `npm run seed:reset -- --confirm` and production env loaded with `node --env-file=.env.production.local` (never committed, never printed): **0** provision production (database, bucket, SMTP, secrets; `APP_ENV=production`, protection active, no `TEST_ORDERS_TOKEN`); confirm the old GitHub Pages URL returns 404 (C-05); **1** run `deploy-production` (`pg_dump`, `migrate`, deploy) reachable on the host URL only, no DNS yet; **2** `seed:admin` at once and verify `/admin/create-first-user` is gone (`proxy.ts` also answers 404 for it while the protection is active); **3** DNS, TLS and HTTP-to-HTTPS redirect; then set `HSTS_ENABLED=1` and check `curl -sI https://<domain>/ | grep -i strict-transport` (NFR-038); SPF, DKIM and DMARC verified at the email provider; **4** `seed:placeholder` (the single seed: pages, settings, dummy catalogue); **5** set `notifications.orderEmail`; **6** NFR-029, mandatory because gate item 3 requires it on the production host: 20 orders through `scripts/send-test-orders.ts --interval 150` (2.5-minute pacing so FR-045 and FR-108 do not reject them; the `TEST_ORDERS_TOKEN` bypass exists on preview only); **7** `seed:reset -- --confirm --confirm-delete-orders` (removes the test orders and records flagged as test data; pages and settings stay); **8** `seed:verify`; **9** `seed:catalog --file --images`; **10** the owner checks 20 products (gate item 5); **11** **[HUMAN]** after the client's written approval (gate item 4), replace every `[PLACEHOLDER` text in the legal pages and settings with the approved text and the real company, contact and footer data, in the admin panel; **12** `check:live --basic-auth` returns 0 findings apart from the pre-launch `noindex`, plus the automated US-019 "Switch off at go-live" scenario against a production build with `PRELAUNCH_PROTECTION=off` (gate item 7); **13** the date and signature of gate items 1 to 7 in `go-live-checklist.md`; **14** `seed:lock`; **15** the **go-live action**: set `PRELAUNCH_PROTECTION=off` on production and redeploy, and within 1 hour run `check:live` without credentials, and within 1 working day run `e2e/headers.spec.ts` against the domain and Mozilla Observatory (grade A- or better), recorded in `security-check-<date>.md` (NFR-048) (home 200, no `X-Robots-Tag`, `robots.txt` references the sitemap, `noindex` only on the FR-102 pages; if a check fails, set the protection back on and log it). No test order on production after step 7.
**Go-live gate** (requirements §2.2, in this order, each dated in `docs/rpi/pregmat-redesign-payload/go-live-checklist.md`)
- [ ] 1. Every Must FR, NFR and BR is met (§7 ticked) including NFR-027 (**[HUMAN]** written budget) and NFR-028.
- [ ] 2. NFR-009 restore drill logged.
- [ ] 3. Production domain live with SPF, DKIM and DMARC; NFR-029 passes on the production host (≥ 19 of 20 test orders in the inbox within 2 minutes).
- [ ] 4. Legal texts approved in writing by the client (C-08), including Q-05, Q-06 and Q-08.
- [ ] 5. `seed:catalog` loaded on production; the owner confirms in writing that 20 random products show the right price, unit price, unit, packaging and availability.
- [ ] 6. `seed:reset` run after all test orders (FR-115); the next order number is `PG-<year>-000001`.
- [ ] 7. NFR-030: `check:live` returns 0 findings; the database holds no seeded test product and no test order.
- [ ] **[HUMAN]** Owner session (NFR-028, G-01): after 30 minutes of training the owner adds a product with a photo in ≤ 5 minutes and changes a price in ≤ 1 minute, timed, without help. G-02: three testers on 390 px phones place a three-product request in ≤ 3 minutes.
- [ ] After the gate: add the production URL to `CLAUDE.md`. `check:live` accepts `--basic-auth` (used at gate item 7) and, without it after the go-live action, fails if a response still carries a Basic challenge or `X-Robots-Tag: noindex` (the protection logic itself is tested in Phase 7b).

#### Tests
- [ ] E2E suite and `test:int` run green in CI against the migrated database; the NFR-029 batch (20 orders), NFR-005 (50 orders, p95 ≤ 3 s), NFR-003 (100 warm and 20 cold requests from Serbia, Should) and Lighthouse (NFR-001/002/018/031, Should) run on the preview host and are recorded.
- [ ] Privacy capture (NFR-013), axe (NFR-015) and the NFR-011 probe re-run against production.

#### Success criteria
**Automated**
- [ ] CI is green on `main` after the merge; `curl -I https://<domain>/` returns HTTPS with a redirect from HTTP; `GET /health` returns 200; secret scan reports 0 findings.
**Manual**
- [ ] All seven gate items and the owner session are checked, dated and signed by the developer and the owner in `go-live-checklist.md`; the first real order arrives (G-04 measured: working days from the last gate item to go-live ≤ 2).

#### Risks / rollback
- Client delays (Dep-1, domain, legal approval) are the main schedule risk; they are requested in Phase 0 and re-asked at the start of Phase 7.
- Rollback: the production site can be taken offline by pointing DNS back or stopping the container; the database backup and the `seed:reset` command restore a clean state before the first real order. After the first real order, `reset` must never run (BR-005): `seed lock` (cutover step 12) makes `reset` and `placeholder` refuse permanently; `catalog` also refuses while orders exist unless `--allow-existing-orders`.

---

### Phase 12 — After the gate: notifications and order tools (branch `feat/notifications`)
**Goal:** A second notification channel, automatic email retry, and the order tools the owner will want in the first weeks.
**Covers (Should):** FR-113, FR-117, FR-125, FR-145, FR-093, FR-095, FR-086, FR-072; FR-127, FR-131, INT-007, RR-05 only if the owner confirms Telegram   **Depends on:** Phase 11 (live site)   **Size:** M (≈ 2 days)

#### Changes
- [ ] Jobs: Payload task `retryNotifications` picks orders with `emailStatus`/`tgStatus` pending or failed and older than 2 minutes, at most 3 attempts within 15 minutes (FR-113); `autoRun` on a container host, or a cron hitting `POST /api/payload-jobs/run` with `CRON_SECRET` on a serverless host.
- [ ] Admin actions "Pošalji email ponovo" and "Pošalji obaveštenje ponovo" on an order marked failed (FR-125); marks removed when an attempt is accepted (FR-053).
- [ ] **Telegram is skipped unless the owner explicitly confirms they want it (decision 2026-12-08: email-only notifications for now).** Until then do not build this task, do not create the Telegram fields and keep Telegram out of `/privatnost`. If confirmed: Telegram (FR-127, FR-131): `lib/orders/telegram.ts` sends "PREGMAT: novi zahtev [broj], stavki: [n], okvirno [iznos]. [link]" with no customer data; `POST /api/telegram/webhook` stores the chat id on `/start`; admin fields "Obaveštenje na Telegram", link "Poveži Telegram", status "Telegram povezan", action "Pošalji probnu poruku"; first-page notice "Obaveštenje na Telegram je isključeno" while off; "Obaveštenje nije poslato" mark and retry. Update `/privatnost` to name Telegram as a recipient (FR-071) and have the client approve the change.
- [ ] **Order retention (decision 2026-12-08, requirements FR-145):** `siteSettings.orderRetentionMonths` (number, default 12, Administrator-only, help text in Serbian) and a Payload job `anonymiseOldOrders` (daily; same `autoRun` or cron mechanism as `retryNotifications`) that anonymises every order older than the setting (name, phone, address, email, company name, PIB and note replaced with "Obrisano"; lines, total and number kept, so BR-005 numbering and the owner's statistics survive, FR-095 behaviour) and sets `anonymisedAt`. Test: an order 13 months old is anonymised and a 11-month-old one is not; changing the setting changes the cut-off; the job never deletes a row. `/privatnost` states the 12 months (FR-071; the text exists from Phase 6, so the 12-month wording goes into the draft there and in the approval in 11c).
- [ ] Orders list filters by status and by the two marks, search by number or phone (FR-093); "Anonimizuj podatke" action (FR-095); store the version id of the `uslovi-kupovine` page with each order (FR-117); product CSV export with the template's columns (FR-086); optional withdrawal form upload on `/uslovi-kupovine` (FR-072).

- [ ] **Security (NFR-039, NFR-044, NFR-052, NFR-053, Should):** security event log (failed logins, lockouts, rate-limit rejections, rejected uploads, 5xx; hashed IP; 30 days; an email to the developer above 20 failed logins an hour) and the 8-hour admin session lifetime with a uniform "forgot password" answer.  `lib/export/csvCell.ts` prefixes `'` to text starting with `= + - @ \t \r` (FR-086, FR-096); test with `=HYPERLINK("http://x")` and `@SUM(A1)` as product names and as a note. The jobs run endpoint: if Payload offers only GET, protect it with `jobs.access.run` checking `Authorization: Bearer $CRON_SECRET` and record it in §10 (NFR-039).

#### Tests
- [ ] Integration: retry job (3 attempts, then stops; success removes the mark); Telegram message contains no name, phone, address, email, note, company or PIB; webhook rejects a missing secret; filters return the right orders; anonymisation replaces name, phone, address and email with "Obrisano" and keeps lines and total (US-015); CSV export columns match the template (FR-086 check from the plan's test list).
- [ ] Manual in the spike-style test with the owner's Telegram: owner presses Start, test message arrives (RR-05).

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build && npm run test:int && npm run test:e2e` pass.
**Manual**
- [ ] A forced email failure is retried and cleared; the owner receives the Telegram message for a real test order; the Telegram channel failing leaves email as the only channel (Q-26, C-12).

#### Risks / rollback
- Telegram is outside the EEA and a bot can only message a user who pressed Start (RR-05). Keep FR-127 behind the switch of FR-131; with it off nothing changes. Rollback: switch the channel off in the admin, revert the branch.

---

### Phase 13 — After the gate: UI extras (branch `feat/ui-extras`)
**Goal:** The remaining front-end Should and selected Could items, in the deferral order of requirements §2.2 (built in reverse, so the earlier a step in the cut list, the later it is built).
**Covers:** FR-121, FR-023, FR-024, FR-025, FR-010, FR-078, FR-123, FR-133, FR-118, FR-104; NFR-022 gap closure   **Depends on:** Phase 11   **Size:** M (≈ 2 days; stop whenever the user wants)

#### Changes
- [ ] Desktop filter sidebar at ≥ 1024 px (FR-121).
- [ ] Gallery thumbnails that change the main image (FR-023).
- [ ] Datasheet download link and the `datasheet` field on products (FR-025); related products (up to 4 from the same category, FR-024).
- [ ] Grid/list toggle that remembers the choice on the device (FR-010). E2E: in grid view and in list view, page 1 of `izolacija` shows 24 products and `?strana=2` shows 6 (US-002 "Page size").
- [ ] "Nema na stanju" switch quick-edit: check Payload's bulk edit on the product list; if it is not enough, add a custom list cell (FR-078).
- [ ] 301 redirects when a category or product slug changes (FR-123): a `redirects` collection written by the slug hook, applied in `next.config` or middleware.
- [ ] "Odštampaj ili sačuvaj zahtev" on the confirmation screen (FR-133); prefill of the order form from the previous order on the device (FR-118); Open Graph data (FR-104).

#### Tests
- [ ] E2E for each: sidebar visible at 1280 px and sheet at 390 px; thumbnails switch the image; toggle persists after reload; related products exclude the current one; old slug returns 301; print view has the number, lines and total.

#### Success criteria
**Automated**
- [ ] `npm run lint && npm run typecheck && npm test && npm run build && npm run test:int && npm run test:e2e` pass; axe still has 0 critical or serious findings.
**Manual**
- [ ] Each item checked at 390 px and 1280 px on the live preview environment before it reaches production.

#### Risks / rollback
- Items are independent; drop any of them without affecting the others. Rollback: revert the single item.

## 7. Traceability

Every **Must** requirement has a phase. Test names refer to the phase sections above. Status column: ☐ not started, ◐ partly done, ☑ done.

| Requirement | Phase | Tests | Status |
|---|---|---|---|
| FR-001, FR-138 | 3 (page, engine), 9 (data) | `kategorije` E2E; `listQuery.test.ts`; seo E2E | ◐ 3: category page with count incl. subcategories, subcategory links (`flows.spec.ts`, `shell.spec.ts` h1 check); Payload data in 9 |
| FR-002 to FR-007, FR-009 | 1 (engine), 3 (UI) | `listQuery.test.ts`, `listParams.test.ts`; US-002 E2E | ☑ 1b: engine and URL parsing; 3: list pages, filters, sort, pages, reset, Back (`flows.spec.ts`) |
| FR-011, FR-012 | 3 | US-002 E2E (no results, bottom sheet) | ☑ 3: `flows.spec.ts` (empty state, bottom sheet with Escape) |
| FR-013 to FR-017, FR-020 | 3 | `QuantityStepper` component test; US-003 E2E | ☑ 3: `QuantityStepper.test.tsx`, `AddToRequest.test.tsx`, `ProductItem.test.tsx`, `quantityStepper.test.ts`, `flows.spec.ts` |
| FR-021, FR-022 | 4 | US-004 E2E | ☑ 4: `product.spec.ts` (product page; FR-022 also on cards and rows), `ProductItem.test.tsx` |
| FR-026 | 1 (calc), 3–4 (display) | `unitPrice.test.ts`; US-004 E2E | ◐ 1b: calculation; 3: shown on cards and rows (`ProductItem.test.tsx`); product page in 4 |
| FR-027 | 2 | `shell.spec.ts` | ☑ 2: header search field; 3: results page (`flows.spec.ts` flow 3) |
| FR-028 to FR-031 | 1 (engine), 3 (UI) | `search.test.ts`; US-001 E2E | ☑ 1b: engine; 3: `/pretraga` with the shared list, too-short query (`flows.spec.ts` flow 3) |
| FR-033, FR-034, FR-037 | 1 (reducer), 2 (count), 5 (UI) | `cartReducer.test.ts`; US-005 E2E | ◐ 1b: reducer, line count, limit of 100 lines (`cartReducer.test.ts`); 2: header control "Zahtev" with the line count (`shell.spec.ts`) |
| FR-035 | 1 | `cartStorage.test.ts`; US-005 reload E2E | ◐ 1b: versioned storage, 30 days, per-line validation, cross-tab sync (`cartStorage.test.ts`); E2E in 5 |
| FR-036 | 1 (logic), 5 (placeholder snapshot), 9 (server) | `reconcileCart.test.ts`; cart-check integration | ◐ 1b: `reconcileCart` logic and tests; wired in 5 |
| FR-039, FR-042, FR-043 | 5 | `schema.test.ts`; US-006 E2E | ☐ |
| FR-044, FR-045, FR-046 | 10 | `placeOrder.test.ts`; orders integration | ☐ |
| FR-049, FR-051, FR-052, FR-053 | 10 | orders integration; `order.spec.ts` | ☐ |
| FR-055, FR-106 | 5 | US-006 E2E | ☐ |
| FR-107 | 5 (route-abort E2E), 10a (`placeOrder.test.ts` and `orders.test.ts` failure cases) | `request.spec.ts`; `placeOrder.test.ts`; `orders.test.ts` | ☐ |
| FR-108 | 5 (client), 10 (server) | double-tap E2E; fingerprint unit test | ☐ |
| FR-126 | 10 | `placeOrder.test.ts`; US-007 | ☐ |
| FR-132 | 10 | orders integration; admin E2E | ☐ |
| FR-056, FR-059 | 4 | US-010 E2E; `getActiveBanner` unit | ☑ 4: `product.spec.ts` (home), `banner.test.ts`, `PromoBanner.test.tsx` |
| FR-058, FR-060, FR-061, FR-062, FR-063 | 2 | `shell.spec.ts` (US-009) | ☑ 2 (`shell.spec.ts`, `TrustBar.test.tsx`; category links checked by `href` until Phase 3 pages exist) |
| FR-066, FR-068, FR-069, FR-070, FR-071, FR-129 | 6 (placeholder drafts), 9 (from admin), 11 (approval) | US-011 E2E; legal approval gate item 4 | ☐ |
| FR-073, FR-074, FR-080, FR-112 | 7 | `access.test.ts`; `admin.spec.ts` (US-012) | ☐ |
| FR-081 | 10 (`orders.test.ts`) | `orders.test.ts` | ☐ |
| FR-141 | 7.1 and 7.2 | `access.test.ts` (create, delete, slug denied); admin E2E (US-016 "Editor cannot add, delete or move a page") | ☐ |
| FR-075, FR-076, FR-077, FR-079 | 7 (FR-079 limit confirmed in 7b) | `products.test.ts`, `categories.test.ts` (US-013) | ☐ |
| FR-109, FR-110, FR-111, FR-137, FR-139, FR-140 | 7 | `products.test.ts`, `categories.test.ts` | ☐ |
| FR-085, FR-134 | 8 | `seed.test.ts` (US-020) | ☐ |
| FR-135 | 0 (hand-off), 8 (reader) | template round-trip; Phase 0 manual check | ☐ |
| FR-090, FR-091 | 10 | `order-admin.test.ts`; `order.spec.ts` (US-015) | ☐ |
| FR-097, FR-098, FR-099 | 9 | `p-flows.spec.ts` (US-016) | ☐ |
| FR-100, FR-101 | 4 (components), 6 (audit), 9 (server) | `check:seo`; seo E2E (US-017) | ◐ 4: `jsonLd.test.ts`, `productMetadata.test.ts`, `product.spec.ts` structured data |
| FR-102 | 3 (canonical, noindex), 9 (verified on Payload data) | Phase 3 SEO E2E; seo E2E (US-017) | ◐ 3: canonical on category and `?strana=N`, `noindex, follow` on filtered, sorted and search pages (`flows.spec.ts`); `/zahtev` in 5, Payload in 9 |
| FR-103 | 1b (`lang`), 9 (sitemap, robots) | seo E2E (US-017) | ◐ 1b: `lang="sr-Latn"` on the site layout |
| FR-105 | 1a (permissive robots.txt deleted), 7b (`proxy.ts`, `robots.ts`, preview environment), 11c (switch off at go-live) | `prelaunch` integration test (US-019); `check:live` | ☐ |
| FR-115, FR-116 | 8 (products), 10 (orders and counter) | `seed.test.ts`, `order-admin.test.ts` (US-018) | ☐ |
| NFR-004 | 3 (engine), 9 (real) | benchmark test; search timing | ◐ 3: `tests/unit/search-performance.test.ts` (500 products, 100 queries, p95 ≤ 1 s); real data in 9 |
| NFR-005 | 10, 11 | 50-order timing | ☐ |
| NFR-006 | 9 | manual per change type, `p-flows.spec.ts` | ☐ |
| NFR-009 | 11 | restore drill log | ☐ |
| NFR-010 | 7 (config), 11 (host check) | lockout and password tests; checklist | ☐ |
| NFR-011 | 7 (rules), 9 (probe), 10 (orders) | `public-endpoints.test.ts`; `orders.test.ts` | ☐ |
| NFR-012 | 1 (`.env.example`), 11 (scan) | secret scan | ◐ 1a: `.env.example`, gitleaks + `check:build-secrets` in CI |
| NFR-013 | 1 (fonts), 6 (test), 9 and 11 (re-run) | `privacy.spec.ts` | ◐ 1b: Roboto self-hosted through `next/font` (no Google request); 2: footer map iframe removed, home-page request capture in `shell.spec.ts` |
| NFR-015 | 6, 9 | `a11y.spec.ts` | ☐ |
| NFR-016 | 2, 3 | bounding-box tests | ☑ 2: header controls and menu links (`shell.spec.ts`); 3: stepper, field, "Dodaj u zahtev", "Pozovite za dostupnost", "Filteri", sort, sheet controls (`flows.spec.ts`) |
| NFR-017 | 2 | `contrast.test.ts` | ☑ 2 (`tests/unit/contrast.test.ts`, 24 pairs; axe on the shell) |
| NFR-019 | 6 | three-browser Playwright projects | ☐ |
| NFR-020 | 2 (scan), 6 | `check:strings` | ◐ 2: `check:strings` in CI (`scripts/check-ui-strings.ts`) |
| NFR-021 | 7 | localized-fields table test | ☐ |
| NFR-024 | 1 | CI run history | ◐ 1a: first green run 2026-12-13 (run 49159007465); 1b must stay green |
| NFR-027 | 11 | written budget approval | ☐ |
| NFR-028 | 11 | timed owner session | ☐ |
| NFR-029 | 11 | 20 test orders | ☐ |
| NFR-030 | 11c | `check:live` (0 findings), `seed:verify`, database query | ☐ |
| NFR-033 | 1 (util), 10 (use) | `belgrade.test.ts`; order-number tests | ◐ 1b: `lib/time/belgrade.ts` and tests |
| NFR-034 | 5 (client), 7 (uploads), 10 (server, escape) | `schema.test.ts`; email escape test | ☐ |
| NFR-036 | 1a (CI grep), 3 (`parseListParams`), 10 (orders) | `listParams.test.ts`; `injection.test.ts` | ◐ 1a: `check:sql` + `check-raw-sql.test.ts`; 1b: `parseListParams` bounds; 3: injection-string tests, client filters parse through the same gate; orders in 10 |
| NFR-037 | 1a (lint), 4 (JSON-LD), 9 (rich-text serializer), 10 (email) | JSON-LD, serializer and `notify-security` tests | ◐ 1a: `react/no-danger` error; 4: `jsonLd.test.ts`, `JsonLd.test.tsx`, banner link allow-list |
| NFR-038 | 0 (S9), 7.3 (headers), 11c (HSTS), 11b (scan) | `e2e/headers.spec.ts`; Observatory run | ☐ |
| NFR-039 | 0 (S9), 7.3, 10a, 12 | `csrf.test.ts`; foreign-Origin order test; job-secret test | ☐ |
| NFR-040 | 0 (S10), 7.3 | `uploads.test.ts` | ☐ |
| NFR-041 | 5 (schema), 10 | `schema.test.ts`; `placeOrder.test.ts` | ☐ |
| NFR-042 | 7.3, 7b (Basic compare) | login limit and credential-compare tests | ☐ |
| NFR-043 | 10 | `notify-security.test.ts` | ☐ |
| NFR-044 | 12 (with FR-086) and 8 (seed reader) | export and seed unit tests | ☐ |
| NFR-045 | 1a (CI, Dependabot), 7b (patching runbook), 11 | CI run; `audit-ci` output | ◐ 1a: `audit-ci` passes locally, `dependabot.yml` |
| NFR-046 | 7.3, 7b, 11 | host checklist; forced-error and login tests | ☐ |
| NFR-047 | 10 | `public-endpoints.test.ts` | ☐ |
| NFR-048 | 11 | `security-check-<date>.md` | ☐ |
| NFR-049 | 7.3, 10a | `access.test.ts` (anonymous `POST` to media and users); `placeOrder` order POST test | ☐ |
| NFR-050 | 7.3, 10a | `clientKey.test.ts`; `login-limit.test.ts`; FR-045 test (/64, forged XFF) | ☐ |
| NFR-051 | 7.1, 7.3, 11c step 2 | `access.test.ts` probe | ☐ |
| NFR-052, NFR-053 | 12 (Should) | forced-event and session tests | ☐ |
| NFR-054 | 11b (Should) | `docs/runbooks/incident.md` exists | ☐ |
| NFR-055 | 0 (S10), 7.4 | `totp.test.ts`; manual login for both roles | ☐ |
| FR-142, FR-143, FR-144 | 7b | `proxy.test.ts`; `prelaunch` Playwright project | ☐ |
| BR-001, BR-002, BR-008, BR-009, BR-018, BR-021, BR-022, BR-023 | 1 | `format.test.ts`, `brand.test.ts`, `fullName.test.ts`, `priceLines` test | ☑ 1b |
| BR-003 | 3 | US-003 flagged-product E2E | ☑ 3: `flows.spec.ts` flow 2, `ProductItem.test.tsx` |
| BR-004, BR-005, BR-006, BR-015, BR-016 | 10 | `placeOrder.test.ts`, `order-admin.test.ts` | ☐ |
| BR-010 | 4 | `getActiveBanner` unit | ☑ 4: `banner.test.ts` (`isBannerVisible`, Belgrade date) |
| BR-011 | 7 | `products.test.ts` | ☐ |
| BR-012, BR-013, BR-020 | 5 (form), 6 (texts) | `schema.test.ts`; US-011 E2E | ☐ |
| BR-014 | 1b (marks), 11c (go-live scan) | `check:live` | ◐ 1b: every placeholder description and category text marked |
| BR-017 | 2 (settings only), 9 (admin) | `shell.spec.ts` | ◐ 2: footer reads `getSiteSettings()` only |
| Should and Could items | see phases 3, 4, 5, 6 (pulled forward), 12, 13 | per phase | ☐ |
| FR-082 to FR-084, FR-087 to FR-089, FR-094, FR-096 | not planned (requirements §2.3) | — | — |

## 8. Risks and mitigations

| ID | Risk | Phase | Mitigation / spike |
|---|---|---|---|
| PR-01 | Payload 3.94, Next 16.4.5 and React 19.2.9 do not coexist as the research expects | 0 | Spike S1; adjacent versions from Payload's compatibility table; record as C-01 deviation |
| PR-02 | Order-number transaction cannot use raw SQL on Payload's transaction | 0, 10 | Spike S4 and the max+1 fallback of ADR-003; 20-parallel-orders test stays in CI |
| PR-03 | Admin leaks site CSS or the site layout breaks with two root layouts | 0, 7 | Spike S2; ADR-002 import rules |
| PR-04 | FR-090/091 custom admin components (row highlight, confirmation dialog) cost more than planned and are in no estimate | 0, 10 | Spike S8 timebox; fallback action with its own modal; checkpoint 10B |
| PR-05 | Anonymous Payload REST or GraphQL exposes drafts, orders or users | 7, 9 | Explicit access on every collection, GraphQL disabled, NFR-011 test in CI |
| PR-06 | Client delays (catalogue, legal text approval, domain, budget) hold the gate back (RR-01) | 0–11 | Requested in Phase 0 and re-asked at Phase 7; Should items kept behind the gate |
| PR-07 | `strictNullChecks` migration and shadcn pruning take longer than planned | 1 | Delete dead code instead of fixing it; two checkpoints; split into 1A/1B if over 2 days |
| PR-08 | Filter changes reload the page and may jump the scroll position or the bottom sheet | 3 | Use `router.replace` with the same URL contract if needed (Phase 3 risk) |
| PR-09 | Upload above the host's request limit (4.5 MB class) or sharp unavailable on serverless | 7b | Spike on the host; limit drops to 4 MB (C-12); `clientUploads`, or VPS option |
| PR-10 | Database cold start makes the first request slow (NFR-003, Should) | 7b | Measure; VPS option or tagged cache (ADR-004) |
| PR-11 | Email lands in spam or the provider rejects (NFR-029) | 11 | Domain authentication; the stored order is the source of truth; second channel in Phase 12 |
| PR-12 | `seed:reset` reused after a real order would reuse numbers (BR-005) | 10, 11 | `seed lock` after go-live; `catalog` refuses while orders exist without an explicit flag; test orders on preview, plus the 20 NFR-029 orders on production before cutover step 6, none after (NFR-032) |
| PR-13 | Excel template and the seed reader drift apart | 0, 8 | Round-trip test of the hand-built template in Phase 8 |
| PR-14 | The client sees the redesign only on the closed preview environment of 7b (no public static preview; ADR-006) | 1a–7b | Share screenshots or a screen recording of the local run earlier; keep 7b early; hand out the Basic-auth credentials only to the client |
| PR-15 | Collation of lj, nj, dž differs from the shop's expectation | 0, 1 | S6 result pinned by a test |
| PR-16 | A nonce-based CSP breaks the Payload admin or Next.js inline scripts | 0, 7 | Spike S9; separate CSP for the admin group; report-only mode first on preview, then enforce |
| PR-17 | The pinned Payload version lacks upload content checks, TOTP for the Administrator or a way to disable URL upload | 0, 7 | Spike S10; own `beforeValidate` hook; build TOTP or record the exception (NFR-055 is Must for the Administrator) |
| PR-18 | A security advisory appears after go-live and goes unnoticed | 11 | Dependabot, `npm audit` in CI, the 7-day patch rule in `docs/runbooks/patching.md` (NFR-045) |

## 9. Open questions

| ID | Question | Needed by phase | Owner |
|---|---|---|---|
| OQ-1 | Monthly hosting budget the client accepts, and therefore the provider (Vercel Pro + Neon + R2 about $20–25, or a VPS about €6–15) — Q-02 | 7b | Client |
| OQ-2 | Who registers the `.rs` domain and when (Q-03); needed for SPF, DKIM, DMARC and NFR-029 | 11 | Client |
| OQ-3 | Decided 2026-12-08: the client delivers one `.xlsx` file and one ZIP of product photos by a Google Drive or cloud link before the data import (the plan's seed import is Phase 8; a fixture is enough to build it). Photo file names follow FR-085: the šifra (SKU) with `-2` … `-8` for further images, not the slug. Legal data and the `/dostava` text (Dep-1) are still due before 11c | 8 (data), 11c (legal) | Client |
| OQ-4 | Decided 2026-12-08: orders are kept 12 months, then anonymised by a scheduled job (FR-145, configurable in settings); numbers, lines and totals are kept. Open: whether the accountant needs more (invoices are outside the site, §2.3) | 12, 11c (privacy text) | Accountant |
| OQ-5 | Decided 2026-12-08: email-only notifications; Telegram (FR-127, FR-131) is built only if the owner explicitly confirms it | 12 | Client |
| OQ-6 | Resolved 2026-12-08: single codebase on `main`, no static export or Pages preview from Phase 1a (ADR-006); requirements v0.8 (FR-105, A-13, C-05, §4.0, gate item 7) match | — | Developer |
| OQ-7 | Node 24.22.3+ and `docker compose` under Rancher Desktop installed on the developer machine | 0 | Developer |
| OQ-8 | Decided 2026-12-08: no `global-not-found`; standard `not-found.tsx` only (unmatched URLs get Next's default 404) | — | Developer |
| OQ-9 | Quick-edit of the "Nema na stanju" switch in the admin list (FR-078): is Payload bulk edit enough? | 13 | Developer |
| OQ-10 | Whether sharp runs on the chosen serverless host (only if Vercel is chosen) | 7b | Developer |

## 10. Implementation log
<filled in by /rpi:implement: date, phase, summary, deviations from plan and why>

**Plan v0.9 (2026-12-16, `/rpi:iterate`, aligned with requirements v0.13).** US-002 and US-017 now use a category with 30 products instead of "Cement i malteri" with 24, which had no page 2 at 24 per page (FR-002). Changed: the Phase 1b placeholder task text (the 30-product category must also hold a flagged product and one above 1000 RSD, C-10; `placeholder.test.ts` asserts both); Phase 3 E2E flow 1 (uses `izolacija`, checks that flagged and over-1000 products are gone, and that reset shows 24 + 6 in default order with a clean URL, FR-009); the Phase 3 FR-102 E2E and the Phase 9 `seo.spec.ts` (page 2 of that category); both "still open" notes in this log are marked resolved. No phase, task order, estimate or traceability row changed. Status stays `in-progress` instead of `draft`: the change is test wording inside phases not yet started, and the approved structure is unchanged. **Plan reviewer on the v0.9 sections (2026-12-16): 0 BLOCKER, 1 MAJOR, 8 MINOR, all applied in the plan text.** MAJOR 1 (shared CI database would break the exact-30 checks): Phase 8 gives `test:int` its own database `pregmat_int`, rebuilds the E2E database with `seed:reset -- --confirm && seed:placeholder` before every `test:e2e` (§5 CI updated), and `seed.test.ts` checks the seeded `izolacija`; Phase 9 adds a `global-setup` guard, keeps data-changing specs away from `izolacija` and `lepkovi` in a single-worker project, and moves the 500-row timing to `pregmat_perf`. MINORs: how flow 1 empties the list ("Cena od" 5000), order and URL assertions, page size at 390 and 1280 px, named category for the `?sort=` checks, the 24 = 16 + 8 count in Phase 7 `categories.test.ts`, the "flagged and ≤ 1000 RSD" fixture rule, the resolved item marked in "Known deviations". The matching `placeholder.test.ts` assertion for "flagged and ≤ 1000 RSD" was added on `feat/foundation-engine` (IZO-004, 350 RSD). **Plan v0.9 accepted by the developer on 2026-12-16.**

**Phase 4 implementation (2026-12-18, branch `feat/product-home`, not committed).** `/proizvodi/[slug]` (breadcrumbs with the category trail and the product name, main image, further images as plain pictures, name, brand, šifra, price per unit with "cena sa PDV-om", unit price, packaging, "Nema na stanju" badge with "Pozovite za dostupnost" or `AddToRequest`, description paragraphs, specification table; one h1; `notFound()` for an unknown slug), Product + Offer and BreadcrumbList JSON-LD (pure `lib/seo/jsonLd.ts`, the one escaping `components/seo/JsonLd.tsx`), BreadcrumbList on category pages, the new home (`components/home/`: `Hero`, `CategoryGrid`, `PromoBanner`, `PromoGrid`, `ContactStrip`) and `/akcije` (the shared `ProductListing` with `ListQuery.onSaleOnly`, a server-only flag, never parsed from the URL; canonical and `noindex` as on category pages; "Trenutno nema proizvoda na akciji." when there are none). New pure helpers: `topPromotions`/`compareByDiscount` (`lib/catalog/promotion.ts`), `isBannerVisible`/`safeBannerHref` (`lib/settings/banner.ts`), `productTitle`/`productDescription` (`lib/seo/productMetadata.ts`), `categoryTrail` (`lib/catalog/categoryTree.ts`), `siteUrl()` (`lib/env.ts`). Results (rpi:verifier, then re-run after the review fixes): lint 0 errors (2 warnings, down from 4 with the old home gone), typecheck, 380 Vitest tests in 37 files, `check:sql`, `check:strings`, build (`/`, `/akcije`, `/kategorije/[slug]`, `/pretraga`, `/proizvodi/[slug]` dynamic), `check:build-secrets`, `audit-ci` (0 high or critical, 3 moderate), E2E 201/201 on the production build (67 each in Chromium, Firefox and WebKit, 0 flaky). rpi:code-reviewer: 0 BLOCKER, 1 MAJOR, 5 MINOR, 8 NIT; the MAJOR (after the developer chose the fix), MINORs 2–6 and NITs 8 and 12 applied. Final run after the FR-022 fix: 381 Vitest tests, E2E 203 passed with 1 flaky (Firefox, the Phase 3 tap-target test: hydration over 5 s under three parallel browsers, passed on retry and 3/3 alone without retries). Decisions approved by the developer before implementation (2026-12-18) and deviations:
- **Design decisions D1–D9 (approved):** D1 on a phone the further images follow the ordering block (from `lg` they sit under the main image; plain pictures, not buttons, FR-023 stays in Phase 13); D2 badges and h1 above the image on a phone; D3 home order hero → categories → banner → akcije → contact strip, no "Zašto PREGMAT" block (the trust bar does that job); D4 category tiles with image or icon and name, 2/3/5 columns, no counts; D5 the hero has its own search field (`hero-search`, landmark "Pretraga na početnoj strani"; the header one is now "Pretraga sajta"); D6 banner image left (top on a phone), title, text and a fixed "Pogledajte ponudu" link, image and link optional; D7 product names on the home page are h3 (`ProductItem.headingLevel`); D8 the last breadcrumb is the product name (one line with an ellipsis on a phone, the h1 shows it in full); D9 a filled-in SEO title is used exactly (`title.absolute`).
- **Approved deviations:** (1) US-010 "12 categories": the placeholder data has 10 top-level categories, so the E2E asserts every top-level category of the data (plan review m9 stays unapplied). (2) FR-057 "largest discount" is the largest **share** of the old price (ties: larger amount in RSD, then šifra), compared by cross-multiplying integers; by amount, expensive products would crowd out larger percentage cuts. (3) `getActiveBanner(now)` lives in `services/settingsService.ts`, not `productService` (the banner becomes a Payload global like `siteSettings`). (4) `data/placeholder/banner.ts` is inactive by default, so the E2E checks the no-box state; `PromoBanner.test.tsx` covers the shown state (no test route); set `active: true` for the manual check. (5) The old Lovable home was deleted: `HomePage`, `HeroSection`, `CategoriesSection`, `SpecialOffersSection`, `ProductsSection`, `ProductCard`, the `data/products.ts` re-export, `getAllProducts` and `CartContext.addItem`. The old `CartDrawer` stays until Phase 5. `e2e/flows.spec.ts` flow 3 and the `shell.spec.ts` FR-037 test now use the named header search and the home promo list.
- **Own additions (small):** a banner without a title is never shown (no empty box, FR-059); `safeBannerHref` allows only site paths and http(s) addresses and rejects whitespace or control characters inside (browsers drop tabs and newlines, so `/\t/evil.example` would become `//evil.example`; review MINOR 2); external banner links get `rel="noopener noreferrer"`; `PlaceholderImage` with an empty label is `aria-hidden` (category tiles, whose name is the link text).
- **Review MAJOR resolved (FR-022 on cards, developer decision 2026-12-18, requirement unchanged):** the Phase 3 plan text put "cena sa PDV-om" on the product page only, but FR-022 says "next to every displayed price". `ProductItem` now shows a small muted "cena sa PDV-om" on the price line of every card and list row (categories, search, `/akcije`, home "Akcije"); the line wraps under the price when narrow, so cards are no taller. Tests: `ProductItem.test.tsx` (note in the price paragraph), `product.spec.ts` (8 notes in the home promotions, 24 on page 1 of `izolacija`). The 2,5 m² cart rows of Phase 5 show line totals, not unit prices; FR-022 applies there too if a unit price is displayed.
- **Review NITs left, for later phases:** the E2E computes the expected 8 promotions with `topPromotions` (the unit tests pin the order); Phase 9 must make the `promoBanner` title and `siteSettings.heroTitle` required, convert the Payload banner date to a Belgrade `YYYY-MM-DD` before `isBannerVisible` (a UTC ISO date would hide the banner a day early), add an admin hint for the banner image alt text and `images.remotePatterns` for storage URLs; the `/akcije` empty state has no test; shadcn `carousel` and embla look unused now (Phase 6 prune list).
- **Not done here (by plan):** related products ("Slični proizvodi", not in FR-021), thumbnail switching (FR-023, Phase 13), the Serbian not-found page (FR-064, Phase 6: an unknown product answers Next's default 404 for now), the cart drawer and `/zahtev` (Phase 5).
- **Manual checks:** confirmed by the developer on 2026-12-18 (product page at 390 px and 1280 px with a long name, no photo and a flagged product; home with and without the banner; `/akcije`; the PDV note on cards).

**Phase 3 implementation (2026-12-17, branch `feat/listing`, not committed).** `/kategorije/[slug]` (breadcrumbs, one h1, count including subcategories with Serbian plurals, description, subcategory links) and `/pretraga` (h1 with the query, "Unesite najmanje 2 znaka" for an empty or 1-character query) share `ProductListing`: filters as a sidebar from `lg` and a bottom `Sheet` ("Filteri" with the active-group count, "Prikaži N proizvoda") below it, native sort select, `Pagination` with `?strana=N`, `EmptyState` (FR-011) and `SearchEmpty` (FR-032), and a polite live region with the count. `ProductItem` is a Server Component (row on a phone, card from `md`, 2/3 columns) with `AddToRequest` + `QuantityStepper` as the client island, `CallForAvailability` for flagged products, `next/image` (`loading="eager"` for the first row; `priority` is deprecated in Next 16). Metadata: title template `%s | PREGMAT` and `metadataBase` from `SITE_URL` in the site layout; canonical on clean category and `?strana=N` pages; `noindex, follow` from the parsed params and on `/pretraga`. New pure `lib/cart/quantityStepper.ts`, `hooks/use-quantity-field.ts`, `listUrl()` in `listParams.ts`, and `pluralSr`/`productCount`/`pagedTitle`/`searchTitle`/`addedToRequest` in `lib/messages/sr.ts`. Results (rpi:verifier, then re-run after the review fixes): lint 0 errors (the 4 known warnings), typecheck, 344 Vitest tests (99.7 % lines on `lib/**`), `check:sql`, `check:strings`, build (`/kategorije/[slug]` and `/pretraga` dynamic), `check:build-secrets`, `audit-ci` (0 high or critical), and E2E 132/132 on the production build (44 each in Chromium, Firefox and WebKit). rpi:code-reviewer: 0 BLOCKER, 1 MAJOR, 12 MINOR, 4 NIT; all applied except MINOR 3 in part and MINOR 6 in part (below). Decisions approved by the developer before implementation (2026-12-17) and deviations:
- **Design decisions D1–D8 (approved):** filters as sheet below `lg`, sidebar from `lg`; one GET form, checkboxes apply at once through `router.push(url, { scroll: false })`, prices on Enter or "Primeni", no-JS GET fallback; native `<select>` for sort; grid 2 columns at `md`, 3 at `lg`/`xl` (the UI plan's 4 are too narrow for stepper + button at 1280 px); name and image link to `/proizvodi/[slug]` (image link `tabIndex=-1`, `aria-hidden`; target in Phase 4); toast "Dodato u zahtev" with "name — quantity unit", drawer stays closed, field back to its start value; visible breadcrumbs now, JSON-LD in Phase 4; `SearchEmpty` only for a search without filters, `EmptyState` otherwise.
- **Approved deviations:** new dev dependencies `jsdom` 31.3 and `@testing-library/react` 16.3 for component tests (plan §5 foresaw them); `CartContext.addLine(productId, snapshot, qty)`, so lists pass a server-built `toCartSnapshot` instead of whole products (`addItem` stays for the old home); the old home (`HomePage`, `ProductsSection`, `ProductCard`) is unchanged until Phase 4.
- **Review MAJOR (BR-008 on "Dodaj u zahtev"):** a rejected typed value was reverted on blur before the click, so the click could add the previous quantity; it only failed because the error line shifted the button. Now the button's `pointerdown` marks the add, the field skips that one blur, and `onAdd` rejects the typed text itself (`AddToRequest.test.tsx` covers pointer, plain blur and no-focus cases). Keyboard path (Tab shows the message and the reverted value, then Enter adds what is shown) is intended.
- **Review MINORs applied:** "−"/"+" enabled state follows the typed text; the filter DOM sync skips a focused price field, and a price the parser drops is cleared from its field at once; "Resetuj filtere" in the panel is always rendered (`aria-disabled` while nothing is set) so focus is not lost; sort changes are debounced 300 ms (Windows arrow keys on a closed select); checkboxes use `accent-foreground` (orange was about 2.4:1, below 3:1); the sticky sidebar scrolls within the viewport; category loading goes through `React.cache` keyed on slug and query (one load for metadata and page); `<section>` instead of a nested `<aside>`; brand counts read "4 proizvoda"; `q` is cut by code points; the shell h1 check decodes entities; the toast uses the full name (BR-023). **Partly applied:** MINOR 3 (two very fast ticks on a slow connection can still briefly untick the second box when the first response lands; accepted) and MINOR 6 (live count added; no `useTransition` busy state).
- **FR-032 interpretation:** "links to all categories" lists the **top-level** categories (10), not the subcategories; each category page links its subcategories. Change through `/rpi:iterate` if the client wants all 15.
- **E2E harness:** the header count carries `data-hydrated="true"` once the cart's first effect ran; specs wait for it before typing (WebKit lost a `fill()` done before hydration). URL waits after client navigation get 15 s (`NAV`): with three browsers in parallel on the developer laptop, Firefox needed up to about 15 s to load the new route chunk (a plain Firefox script navigates in about 1 s). The open-sheet axe scan covers only the dialog and the test is `test.slow()` (Firefox axe over 24 products is slow). The `shell.spec.ts` Phase 2 gaps are closed: the sticky-header scroll runs on a category page, every menu link answers 200 with the category name as h1, and a desktop menu click reaches the page.
- **Not done here (by plan):** grid/list toggle (FR-010, Phase 13); product page (Phase 4, the item links 404 until then); BreadcrumbList JSON-LD (Phase 4); the old drawer still shows the cart (Phase 5), and the `2,5 m²` / `3.128 RSD` E2E asserts stored state and the old drawer total.
- **Manual checks:** confirmed by the developer on 2026-12-18 (390 px and 1280 px, flagged product, empty states, shared URL). CI on `feat/listing` runs after a push.

**Phase 2 implementation (2026-12-16, branch `feat/shell`, not committed).** Shell on every page through `app/(site)/layout.tsx`: skip link, sticky `SiteHeader` (wordmark, one `SearchField` that wraps to its own row on a phone, `CallButton`, `CartButton` "Zahtev" with the line count, `MobileMenu` sheet, desktop `CategoryMenu`), `TrustBar` below the header, `<main id="sadrzaj">`, `SiteFooter`; `data/placeholder/settings.ts` + `services/settingsService.ts` (`getSiteSettings`, `React.cache`); `lib/settings` (`SiteSettings` type, `telHref`, `visibleTrustItems`); `lib/catalog/categoryTree.ts`; `PlaceholderImage` (category icon, FR-014, used by the old card); `Navbar`, `Footer` and `AdBanner` deleted; `HomePage` keeps only the old body. Tooling: `playwright.config.ts` (port from `E2E_PORT`, default 3000), `e2e/shell.spec.ts` (17 tests × 3 browsers, including axe on the closed shell, the open sheet and the open category menu), `tests/unit/contrast.test.ts`, `scripts/check-ui-strings.ts` (TypeScript AST scan) with tests, `@axe-core/playwright` 4.14.1 (dev); CI gains `check:strings`, `test:e2e` and a Playwright-results upload on failure. Results (rpi:verifier, after the review fixes): lint 0 errors (the 4 known warnings), typecheck, 276 Vitest tests, `check:sql`, `check:strings`, `audit-ci` (0 high or critical), build, `check:build-secrets`, and E2E 51/51 on the production build (17 each in Chromium, Firefox and WebKit, no flaky test); CI retries stay at 1 as in 1a. CI on `feat/shell` runs only after a push. rpi:code-reviewer: 0 BLOCKER, 3 MAJOR, 11 MINOR, 5 NIT; all MAJORs and the MINORs 4–14 applied, NITs 15, 16, 18, 19 left (below). Decisions approved by the developer before implementation (2026-12-16) and deviations:
- **Tokens (NFR-017):** `--primary` is the brand orange with charcoal text (default button); `--accent-foreground` charcoal; new `--accent-text` `30 90% 32%` (the plan's "≈ 35 %" fails on `--muted` at 4.24:1); `--muted-foreground` 45 % → 40 %; `--destructive` `0 72% 45%`; `--input` 85 % → 55 % (field outlines need 3:1; decorative `--border` unchanged); **`--ring` changed to the dark orange** (focus indicator ≥ 3:1). No new surface tokens: `card`, `background`, `secondary` and `muted` already cover the shell. Ghost/outline buttons and menu triggers hover in `muted`, not orange; checkbox outline uses `--input`. Orange text in the old `CartDrawer`, `ProductCard` and `ProductsSection` moved to `text-accent-text` or `text-foreground` (colour only).
- **Layout (approved):** the trust bar sits **directly below** the header (FR-058 wins over the old wireframe, which had it above); desktop categories are behind one **"Sve kategorije"** disclosure with columns (10 names do not fit one row); `HEADER_LINKS` "Akcije · Dostava · Kontakt" next to it and in the mobile menu; the cart count badge always shows, 0 included; the footer has no Google Maps iframe (NFR-013; the map returns on `/kontakt` behind "Prikaži mapu", Phase 6) and no social links or "Razvijeno sa ❤️".
- **Category menu is a plain disclosure, not Radix `NavigationMenu`** (review): the Radix focus proxy (`<span aria-hidden tabindex=0>`) fails axe `aria-hidden-focus`, and its root `<nav>` is labelled "Main" in English. The disclosure (button `aria-expanded`, panel in DOM order) closes on Escape with focus back on the button, on an outside click and on a link. It opens on click, not on hover. `components/ui/navigation-menu.tsx` is now unused (Phase 6 prune).
- **`--header-height`:** `HeaderHeightSync` measures the sticky header with a `ResizeObserver` and sets the variable that `scroll-padding-top` uses (WCAG 2.4.11); the first row is compacted so it fits 360 px phones (E2E check). `prefers-reduced-motion` now also stops animations and transitions globally.
- **Placeholders (BR-014):** company data and the 4 trust items carry `[PLACEHOLDER]`; the phone `+381 11 000 0000` and `info@example.com` do not (a marker would break `tel:`/`mailto:`), so `check:live` (Phase 11c) must also flag that number and `example.com`.
- **shadcn edits (NFR-020, NFR-016):** Serbian `sr-only` labels in `sheet`, `dialog`, `carousel` ("Zatvori", "Prethodni", "Sledeći"); the sheet close button is 44 × 44 px.
- **`check:strings` scope:** JSX text, UI attributes, text props of capitalised components, `toast(…)`, UI object properties, through `?:`, `??`, `||`, `&&`; every string in `lib/messages` and `data/placeholder` except paths and `Error` messages. Known blind spot: a constant declared first and rendered later; keep such texts in `lib/messages`.
- **Firefox E2E:** Playwright 1.65 `evaluateAll` crashes the Firefox page inside the open Radix sheet (`page.evaluate`, `count` and `getAttribute` work on the same DOM; not a site defect), so the spec reads link `href`s one by one (`hrefsOf`).
- **Known gaps carried forward:** footer and header links to `/akcije` (Phase 4) and the info pages (Phase 6) return 404; the category-menu E2E checks `href`s until category pages exist (Phase 3); the sticky-header scenario runs on `/` until Phase 3. The old cart drawer is still not a dialog (no focus trap, unnamed icon buttons), so `CartButton` uses `aria-expanded` instead of `aria-haspopup`; **Phase 5** rebuilds it as a shadcn `Sheet`, mounted outside `<header>` (review NIT 15), with an axe scan of the open state. Not changed: DOM order of the search field on a phone (NIT 16, acceptable), first-request compile time with `npm run dev` locally (NIT 18), orange hover backgrounds in the old `select` and carousel arrows (NIT 19, replaced in Phases 3–4).
- **Manual verification (2026-12-16):** the developer confirmed the Phase 2 manual checks (390 px sticky header, search and call; 1280 px category menu; no orange text on white; trust bar below the header). Phase 2 closed. (A leftover `next` server on port 3000 from the session's dev run was stopped by the developer.)

**Phase 1b implementation (2026-12-14, branch `feat/foundation-engine`, not committed).** Pure engine in `lib/catalog`, `lib/cart`, `lib/time`, `lib/messages`; placeholder catalogue in `data/placeholder` (15 categories, 10 top-level and 5 subcategories; 140 products); `services/productService.ts` rewritten (Supabase leftovers gone, `import "server-only"`); layout and page moved into `app/(site)/` with `lang="sr-Latn"` and self-hosted Roboto (`next/font/google`, subsets latin and latin-ext; the Google Fonts `@import` is gone); `CartProvider` (reducer plus versioned `localStorage`), `CartUiProvider` and sonner as the only toaster. Results: lint 0 errors (the 4 known warnings), typecheck, 227 Vitest tests, 99.3 % lines on `lib/**`, build (`/` dynamic), `check:sql`, `check:build-secrets`, and no `data/*` import in `components` or `app`, all pass locally (rpi:verifier, then re-run after the review fixes). A headless Chromium run on `next start` confirmed: the cart survives a reload, the header counts lines, the drawer total is labelled "Okvirni iznos", two tabs do not overwrite each other, no console errors, and fonts are served from the site (preloaded through `Link` headers, no `fonts.googleapis.com`). rpi:code-reviewer: 0 BLOCKER, 2 MAJOR, 7 MINOR, 7 NIT, all applied except NIT 16 (italic Roboto is kept: the wordmark and footer use `italic`). Interpretations and deviations:
- **C-10 "10 products per category"** is applied to top-level categories, subcategories included. The scenario subcategories are deliberately smaller because US-002 needs exact sets: "Lepkovi" has 8 (3 Ceresit, 1 ceresit, 2 Knauf, 2 without brand), "Pribor i sitna roba" 3 ("Cement za popravke 5 kg", "Čelični čekić 500 g", "Šrafovi 5×50 mm"). "Cement i malteri" has 24 (16 + "Malteri" 8), "Izolacija" 30. Named fixtures are in `data/placeholder/fixtures.ts` and pinned by `placeholder.test.ts`. ~~Still open for `/rpi:iterate`: US-002 "24 products … page 2" cannot happen with 24 per page.~~ Resolved 2026-12-16 by requirements v0.13 (US-002 and US-017 use a 30-product category; C-10 requires it) and plan v0.9.
- **Search normalisation (FR-030):** `normalise` = lower case, NFKD, diacritics stripped, đ → d and "dj" → d (so đ = dj = d on both sides), "×" → x; NFKD also makes "m²" searchable as "m2". The brand key of BR-022 uses the same function, so `brend=` keys have no diacritics (`sumadija kolor`). Slugs write đ as "dj" (`djubrivo-npk-25-kg`).
- **BR-023 "already contains the brand"** is checked on whole words (reviewer NIT): brand "Bau" is still added to "Baumit lepak".
- **FR-008 details:** the brand collator uses `caseFirst: "upper"`, so on an exact tie "Ceresit" beats "ceresit" (FR-007 letter order is unchanged). A ticked key that matches no product is ignored by the filter and shown as no checkbox, so text from a URL never appears on the page (reviewer MINOR, content spoofing).
- **`listParams.ts` already holds the Phase 3 bounds** (allow-listed sort, page 1–1000, `q` ≤ 100 characters, prices 0–10,000,000, ≤ 20 brand keys of ≤ 100 characters). Phase 3 adds the injection-string tests and the E2E check that two ticked brands give exactly `brend=ceresit,knauf` (unit-tested now in `serialiseListParams`).
- **Cart (reviewer MAJORs):** the reducer refuses a 101st line (ADR-008.5; message `tooManyCartLines` in `lib/messages/sr.ts`) and a merged quantity above 99999,99 (BR-008: the previous quantity stays), and `addItem` returns the reason so the UI shows the message. `loadCart` validates the envelope strictly and each line separately (a bad line is dropped, the rest kept; ids must be numeric as `/zahtev/provera` requires; a `savedAt` more than a day in the future is rejected). `CartProvider` follows `storage` events from other tabs and does not write a received cart straight back; a `hydrate` action keeps a line added before the stored cart was read. The 30 days count from the last visit (every visit saves). `reconcileCart` keeps the stored price of a flagged line, so the FR-036 price notice still appears when the flag is lifted.
- **Placeholder ids are stable:** each category owns a block of 100 ids (`cement-i-malteri` 101–199, `lepkovi` 401–499, …), so appending a product never renumbers others; carts stored in browsers keep pointing at the same products.
- **Temporary `getAllProducts()`** feeds the old client-side `ProductsSection`, which now runs the pure `applyListQuery` (24 per page, FR-002); it is marked `@deprecated` and goes with the old home in Phases 3–4. `getTopLevelCategories()` is added for the Phase 2 header and home grid.
- **Old UI copy fixed while rewiring (NFR-020, BR-002, BR-003):** "korpa" → "zahtev" in the toast, drawer title and empty state; "Ukupno" → "Okvirni iznos"; a flagged product in the old card shows "Nema na stanju" instead of the stepper and cannot be added; a product without a photo shows a neutral icon placeholder; prices show "/ jedinica". No layout or colour changes.
- **Not deleted (developer rule: no deletion without asking):** `components/ui/toast.tsx`, `components/ui/toaster.tsx`, `hooks/use-toast.ts` and the `@radix-ui/react-toast` dependency are no longer used; remove them in the Phase 6 prune or on request. The drawer is still mounted by `HomePage`, not the header (ADR-002), until the Phase 2 shell.
- **`server-only`** resolves through Next's bundled copy (no new dependency). If `services/*` ever get Vitest tests, add the package as a dev dependency or alias it.
- **Open for the developer:** the manual checks below; CI on `feat/foundation-engine` runs only after a push (the 1a CI bullet stays ticked from 1a). The stray `package-lock.json` in the user home folder still triggers the Turbopack root warning.
- **Manual verification (2026-12-16):** the developer confirmed both Phase 1 manual checks (dev page with the placeholder catalogue, `db:up`, production start with images at the root and no export, Pages workflow or `robots.txt`). Phase 1 closed; 1b was merged into `main` as `ec11264`.

**Phase 1a implementation (2026-12-11, branch `feat/foundation-tooling`, not committed).** Next 16.5.1, React 19.3.1, Node 24.22.3; lint (0 errors, 4 warnings in code that 1b–4 replace), typecheck with `noImplicitAny`/`strictNullChecks`/`noUnusedLocals`, 25 Vitest tests (94 % lines on `lib/**`), `check:sql`, `audit-ci`, build (all routes `ƒ`), `check:build-secrets` all pass locally. Verified by hand: `next start` serves `/` and `/images/*` at the root, `/robots.txt` is 404; `APP_ENV=production` without the core variables exits 1 and logs names only; `next build` ignores the environment. rpi:code-reviewer: 0 BLOCKER, 3 MAJOR, 8 MINOR, all applied except where noted. Deviations and decisions:
- **Zod 3 → 4.6.7 and `@hookform/resolvers` 3 → 5.9.2.** Zod 3 has an unpatched high advisory (GHSA-mrhx-c7xc-m3w5, memory exhaustion on large arrays; fixed only in zod ≥ 4.6.6), which fails `audit-ci`. No schema existed yet. **Later phases write Zod 4 syntax:** `z.url()`, `z.email()`, `{ error: … }` instead of `message`, `code: "custom"` in `superRefine`; absent optional keys are omitted from the parsed object. `npm audit fix` also lifted transitive `glob`, `minimatch`, `brace-expansion` (lockfile only).
- **`force-dynamic` in `app/layout.tsx`** (spike S9) until 1b moves it to `app/(site)/layout.tsx`. The root layout is now a Server Component with a temporary client `components/SiteProviders.tsx` (CartProvider + both toasters); TanStack Query and the unused `TooltipProvider` are gone.
- **`lib/env.ts` rules (interpretation of the 1A task and §2.4):** Payload variables stay optional until Phase 7; `APP_ENV=preview|production` requires `SITE_URL`, `DATABASE_URI`, `IP_HASH_SECRET`, `TRUSTED_IP_HEADER`; a production server (`NODE_ENV=production`) without `APP_ENV` refuses to start (fail closed; reviewer MAJOR); `TEST_ORDERS_TOKEN` is rejected on production; URLs must be http(s). **Deferred to Phase 7:** `PAYLOAD_SECRET` minimum 32 characters (NFR-012), because a shorter dev value from the spike would stop `npm run dev` now. `npm run start` locally needs `APP_ENV=local` in `.env.local` (present).
- **`check:sql` is stronger than the plan's grep** (reviewer MAJOR): the plan's `[^)]*` regex missed `count(*)` and multi-line templates, so `scripts/check-raw-sql.ts` scans whole files, also scans `app/` and root `*.ts` (Server Actions, `proxy.ts`), skips `*.test.ts`, and has `scripts/check-raw-sql.test.ts`. Scripts run on Node 24's native type stripping (`node scripts/x.ts`, `import.meta.main`).
- **CI:** gitleaks-action v3 (no licence for a personal account) runs first; checkout v7, setup-node v7 (`.nvmrc` = `24.22.3`), cache v6; Playwright browsers are cached by version, with `install-deps` on a cache hit; Dependabot branches run only through `pull_request`. Fake CI values and test fixtures carry `gitleaks:allow`. `check:build-secrets` scans `.next/static` for credential patterns and all of `.next` for the literal values of set secret variables.
- **Removed:** 28 unused shadcn components (kept: the plan's list plus `carousel`, `toast`, `toaster`, still used until 1b–3), `hooks/use-mobile.ts`, `recharts`, `cmdk`, `input-otp`, `react-resizable-panels`, `date-fns`, `vaul`, `next-themes`, `react-day-picker` and 16 Radix packages. `tsconfig` no longer excludes `.next`, so `typecheck` also runs Next's route type checks.
- **Lint fixes in old code:** `ProductsSection` resets the page and follows the picked category by adjusting state during render instead of in effects (same behaviour); `carousel.tsx` keeps one effect with a reasoned `eslint-disable`; `tailwind.config.ts` uses `import`; the Google Fonts `@import` moved to the top of `globals.css` (Turbopack), replaced by `next/font` in 1b.
- **`AGENTS.md` kept** (written by `next dev`; points AI tools at `node_modules/next/dist/docs/`); `agentRules` stays default.
- **`CLAUDE.md` updated (approved by the developer 2026-12-13):** besides Stack, Commands and RPI → Stack, also the stale "Deploy today" and UI rows, Config notes, Provider stack, Testing, Git workflow (CI only, no deployment until 7b) and the Phase 0 sentence about React 18 (plan-review m20).
- **CI (2026-12-13):** the workflow had been disabled manually in GitHub (the old Pages workflow at the same path); the developer re-enabled it and started it with `workflow_dispatch` on the branch: run 49159007465 green on Node 24 in 1 min 44 s, all steps passed, so the gitleaks full-history scan is clean. Annotations: the 4 known lint warnings only.
- **Open for the developer:** [HUMAN] disable GitHub Pages and enable Dependabot alerts and security updates in the repository settings; Next warns about a stray `package-lock.json` in the user home folder (outside the repo); deleting it silences the warning.

**Phase 0 implementation (2026-12-09, branch `spike/platform`, not committed).** Result: **GO** for Payload 3.94.2 on Next 16.5.1, React 19.3.1, Node 24.22.3 (details in `notes/spike-results.md`). All ten spikes ran; the two manual criteria (template check in Excel, template and request list sent) are the developer's. Deviations and findings, all to be applied in the phase named:
- **Environment:** Docker Desktop instead of Rancher Desktop (allowed by §1.2 decision 2); Postgres on host port **5433** because a Windows Postgres service uses 5432, so `DATABASE_URI` defaults to `postgres://pregmat:pregmat_dev@localhost:5433/pregmat` (Phase 1a `.env.example`, §2.4 matrix); Node 24.13.0 was too old for Payload (`engines ^24.22.3`), 24.22.3 is now active.
- **Versions pinned (C-01 confirmed, no deviation):** next 16.5.1, react and react-dom 19.3.1, payload and all `@payloadcms/*` 3.94.2, sharp 0.35.6, vitest 5.1.2, @playwright/test 1.65.2, eslint-config-next 16.5.1, read-excel-file 9.3.25 (new API: returns `[{ sheet, data }]`; Phase 8).
- **i18n key:** `supportedLanguages: { "rs-latin": rsLatin }` (not `rsLatin`); the admin locale selector stays visible with one locale (hide with CSS in Phase 7). Applies to Phase 7.
- **ADR-004 tightened:** a nonce CSP breaks static pages, so `app/(site)/layout.tsx` must export `dynamic = "force-dynamic"` from Phase 1a (the page-level `await connection()` of Phases 4 and 6 is not enough on its own). The spike also shows that without it `/` is prerendered.
- **ADR-008.3 and 7.3:** the admin needs `style-src 'unsafe-inline'` and a hash or `'unsafe-inline'` for one theme-init inline script (Firefox and WebKit block it); `admin.avatar: "default"` (Gravatar is a third-party request); `upgrade-insecure-requests` only when `APP_ENV` is not `local` (WebKit); `auth.cookies.secure: true` in production (Payload sets no `Secure` flag by default); `csrf: [SITE_URL]` (an empty list accepts cookies from any Origin).
- **ADR-008.6 and S10:** Payload already sniffs upload content (`file-type`) against the `mimeTypes` allow-list, so the own `beforeValidate` hook is probably unnecessary (confirm with a test in 7.3); `upload.pasteURL: false` switches URL upload off. **No built-in TOTP** (NFR-055): candidates `payload-totp` 3.0.7 and `@purposeinplay/payload-totp` 0.5.1, to be vetted in 7.4 with the own `totpSecret` plan as fallback.
- **ADR-003 (S4):** the raw counter upsert works on the transaction (`payload.db.sessions[txId].db.execute(sql…)`, `sql` from `@payloadcms/db-postgres/drizzle`); the fallback is not needed. The counter value arrives as a string: wrap in `Number()`. A duplicate `submissionId` throws `ValidationError` (`data.errors[0].path`); the transaction stays usable.
- **ADR-001 (S6):** `Intl.Collator('sr-Latn')` treats lj and nj as single letters; Phase 3's test pins `lupa` < `ljuska` and `nož` < `njiva`.
- **S5:** `/api/access` and `/api/users/me` answer anonymous callers (no data, but the permission map and collection names); decide in Phase 7 whether that is acceptable for NFR-011.
- **Excel template:** generated with a throwaway exceljs script (installed in a temp folder, not a project dependency) instead of by hand, so its dropdowns (jedinica, jedinica pakovanja, nema na stanju, kategorija and podkategorija from the sheet "Kategorije", whole-number prices) must be checked in Excel by the developer. The "kategorija" dropdown lists repeated names when a category has several subcategories (accepted).
- **Follow-ups:** the registry and the browser CDN were very slow here (about 25 minutes per large install or download), plan CI caches for Phase 1a; Next 16 writes `AGENTS.md` on `next dev` (Phase 1a: keep, or set `agentRules: false`); the Docker image was built before `proxy.ts` and the tooling packages were added, rebuild in Phase 7b; the old footer map iframe and two inline-style violations from the site are Phase 2 and 6 work. Throwaway files on the branch (`spike/`, `proxy.ts`, `cms/`, `payload.config.ts`, `Dockerfile`, `app/(payload)`) are not merged; keep `docker-compose.dev.yml`, `notes/spike-results.md`, and the `client/` files.
- **Manual verification (2026-12-11):** the developer accepted the spike results and sent the template and the request list to the client. Phase 0 closed. The spike code is archived on branch `spike/platform` (commit `f23dab2`, never merged); `main` was fast-forwarded to `16319a1` (docs only) and Phase 1a starts on `feat/foundation-tooling`.

**Plan review (2026-12-07, rpi:plan-reviewer): 1 BLOCKER, 17 MAJOR, 18 MINOR.** BLOCKER and all MAJOR findings applied in v0.2 (F1 content seed and `categories.isTestData`; F2/F3 phase splits 1a/1b, 10a/10b, 11b/11c; F4 phase 7b; F5 noindex from 1a; F6 fixtures; F7 static preview server; F8 FR-081 test moved; F9 branch rule; F10 dynamic rendering; F11 `pagination:false`; F12 migrations; F13 env matrix; F14 first admin; F15 cutover runbook; F16 backups; F17 deploy pipeline; F18 privacy text re-approval).

**User decision 2026-12-08 (seed and permissions):** single standard seed (no content-only mode), idempotent; pre-launch is seed → reset → replace placeholder text; the Editor edits contact and footer details but not structural pages or core settings; the test flag and `reset` stay. **Resolved 2026-12-08 (revision, requirements v0.7):** the Administrator-only lock on pages and on the payment, delivery and submit texts was withdrawn. The Editor edits the text of the six existing pages, all of `siteSettings`, the banner and `notifications.orderEmail`, as FR-074, FR-097, FR-099 and US-011 require; the Editor cannot create or delete pages or change their slugs (FR-099 clarified, permission matrix row added). The single idempotent seed, the test flag and `reset` stay as decided.

**User decision 2026-12-08 (single codebase, supersedes the branch rule F9, the `payload` integration branch and the B1 merge step):** everything stays on `main`, deployed as a Node.js server application; no Payload/frontend branch split.

**User decision 2026-12-08 (drop the static preview completely; requirements v0.8, supersedes the previous paragraph's "Phases 0–6 keep the static Pages preview"):** no `output: 'export'`, no GitHub Pages, no `build:static`, `preview:static`, `check:static` and no static-preview tests in any phase; the app is server-rendered from Phase 1a. Effects: lists and the cart-check route handler are server-side from Phases 3 and 5 (no `ListingClient`); the order submit is a `'use server'` mock until Phase 10; FR-102 canonicals and `noindex` rules move into Phase 3; FR-105 becomes pre-launch protection (Basic auth, `noindex`, robots disallow) built in Phase 7b for the closed preview environment and for production until go-live; the first public deployment is the 7b preview; the CI is one `checks` job throughout (§5). The Phase 1–6 manual checks run on the local build, and the client sees screenshots or the 7b preview. Phase 7 no longer retires anything.

**Third plan review (2026-12-08, after the static preview was dropped): 1 BLOCKER, 11 MAJOR, 21 MINOR.** All applied in v0.4 except what is listed here. Applied: H2/H3 spikes split so they test code that exists (H2b after Phase 9, H3b in 10a); static-era leftovers in §2.2 and §7; CI without `seed:placeholder` before Phase 8 (`e2e/global-setup.ts`); `deploy-preview` with `migrate` and Vercel Git deploys off in 7b, `deploy-production` as a reviewed manual job in 11b (log: a refinement of C-06, merges to `main` deploy only to preview); dynamic `robots.ts` and `sitemap.ts`, `proxy.test.ts` and a `prelaunch` Playwright project, `buildRobots`; `FiltersSheet` URL building with `router.push` and the `brend` format; the `orderIp` E2E fixture; no magic failure input (route-abort E2E and `placeOrder` failure tests); `ContactBlock` on `/kontakt`; the cutover order rewritten (provision, deploy, `seed:admin`, DNS and email authentication, mandatory NFR-029, reset, verify, catalogue, owner check, approval, `check:live`, signed checklist, `seed:lock`, then the go-live action); Phase 7 split into 7.1 and 7.2; FR-141 in Covers and §7. **Not applied (MINOR):** m1 (Phase 1 header wording), m2 (`lib/env.ts` details: `SITE_URL` required from 1a, credentials required when protection is active), m3 (Phase 2 menu test uses `href` checks), m6 (`/zahtev` `noindex` in Phase 5), m7 (`await connection()` on home and info pages from Phases 4 and 6), m9 (extra fixtures: 12 categories, 10 promoted products, 4 trust items), m10 (`check:seo` in CI), m12 to m20 (renumbering, host-phase references, size of 7b ≈ 2 days, `proxy.ts` spike in Phase 0, id format `^\d+$`, `CLAUDE.md` diff extended to Current state, Config notes, Testing and Git workflow). Apply them while implementing or ask for another pass. **I did not re-run the plan reviewer after these fixes.**

**Second plan review (2026-12-08): 2 BLOCKER, 9 MAJOR, 17 MINOR.** Applied in v0.3: B1 (originally: merge `payload` into `main` at the start of 11c; now replaced by the single-codebase decision, production deployed from `main` behind `PRELAUNCH`), B2 (cutover steps 3, 4, 6, 7 always run), M1 (`PRELAUNCH` basic auth and noindex), M2 (`send-test-orders` and preview-only bypass), M3 (seed idempotency rules for pages, categories, products, media, globals), M4 (`seed lock`, `system_flags`), M5 (Telegram fields: `telegramEnabled` Editor-editable, `telegramChatId` webhook-only, created in Phase 12), M6 (Users self-access), M7 (1a/1b and 10a/10b branches and success criteria), M8 (lazy `getServerEnv`), M9 (Playwright install in 1a), plus MINOR m1-partly, m2-partly, m3, m4, m5, m6, m7-partly, m13, m14-partly, m15, m16, m17. **Not applied (MINOR):** the full set of m2 script-list completions, m8 beyond the admin group, m9 (leftover wording about static loaders in Phase 9: the branch rule wins), m10 (`pages` version retention vs FR-117: set `maxPerDoc` to 50 or store a body hash in Phase 12), m11 (`/kontakt` renders structured contact data from `siteSettings` then the Lexical body), m12 handled in the Phase 7 test. The FR-116 deviation (pages and globals are not flagged as test data) is accepted; raise `/rpi:iterate` to change FR-116 to "every seeded catalogue record". "F1 content seed" above is superseded by the 2026-12-08 single-seed decision. **I did not re-run the plan reviewer after these fixes.**

**Security review (2026-12-09, `/rpi:iterate`, requirements v0.10):** new ADR-008 and cross-cutting row; spikes S9 and S10 in Phase 0; security tasks in Phases 1a (CI audit, lint rule, Dependabot), 3 (`parseListParams` gate), 5 (order limits), 7.1 (headers, CSP, cookies, uploads, login), 10a (email headers, escaping, global limit, no order lookup) and 11b (ZAP scan, host checklist, patching runbook, owner account-safety guide); traceability rows NFR-036 to NFR-048; risks PR-16 to PR-18. Existing coverage kept: GraphQL off, explicit access rules, honeypot, per-IP limit, lockout, secret scan, escaping rule. **Not changed:** the phase sizes (add about 1.5 working days across phases 0 to 11, mostly in Phase 7.1 and 11b; re-estimate on approval) and the go-live gate (NFR-045 and NFR-048 are Must NFRs, so gate item 1 already covers them). **Plan reviewer not yet re-run on these edits.** **Plan and requirements reviews applied (same day):** new sub-phase 7.3 "Admin security" (about 1 day) takes the CSP, cookies, uploads, login limit and error tests out of 7.1; HSTS moved to 11c after TLS; ZAP runs with the Basic credentials and Observatory after go-live; `audit-ci` instead of raw `npm audit`; accept-and-flag global order limit; body limit enforced in `proxy.ts`; defence-in-depth calls in 7b; rich-text and injection tests in Phase 9; NFR-044 tasks in Phases 8 and 12; new env variables `DATABASE_URI_MIGRATE`, `HSTS_ENABLED`, `CSP_MODE`. Total added effort is about 2 working days (Phase 0 +0.5, 7.3 +1, 11b +0.5). **Plan approved by the developer (2026-12-09, v0.8); the NFR-045 wording deviation is resolved by requirements v0.12.** **Third security-plan review (2026-12-09, v0.7): 1 BLOCKER, 12 MAJOR, 16 MINOR.** Applied: `proxy.ts` is created in 7.3 and extended in 7b (B1); body limit for every Server Action outside `/admin` (M1); sub-phase 7.4 for TOTP with ADR-008.9 (M2); `login_attempts` and `system_flags` in §3 with no access, migrations renumbered (M3); `clientKey` /64 (M4); foreign-Origin order test (M5); `suspicious` field (M6); §7 rows (M7); all headers and HSTS in `proxy.ts` at request time (M8); matcher without exclusions (M9); env rule for an unset password (M10); 7.3 criteria and Covers (M11); 7b sized as two parts, 7b-1 and 7b-2 (M12); and minors m1 (partly), m2, m3, m4, m6 to m8, m10, m11 (partly), m12 to m15. **Not applied:** m5 (CI grep moved to a script: do it in Phase 1a), m9 beyond Phase 12, m16 (the §6 order text; the Phase 7 header lists the parts), the §1.1 and §6 total estimate (now about 27 working days to the gate; re-sum on approval). **Reviewer not re-run after these edits.** **Governance answers (2026-12-09, requirements v0.11):** developer patches monthly and for critical advisories; TOTP required for Administrator (NFR-055 now Must), optional for Editor; the developer signs off scan findings. **Not applied (MINOR):** reviewer findings 21 to 26 beyond the lines changed above. **Confirm in the current docs before use:** the framework options marked "confirm" in 7.3 and ADR-008.

**Known deviations and interpretations to confirm (MINOR, not changed in the plan text):**
- Requirements v0.8 §4.0 now lists FR-106 and FR-107 in both phases; FR-108 (server-side duplicate check) stays Payload-phase only. **Resolved:** the US-002 "24 products on page 2" wording (requirements v0.13, plan v0.9, 2026-12-16).
- FR-010, FR-023, FR-024, FR-025, FR-072, FR-104 and FR-121 are listed under "S and P" but are built only after the gate (A-03, deferral order).
- FR-074 gives the Editor the product export, but FR-086 (Should) arrives in Phase 12; accepted, or pull FR-086 into Phase 8 (about 2 h).
- NFR-005 is measured on the preview host (NFR-032), not on production.
- (Withdrawn 2026-12-08: the banner end date is evaluated per request because pages are dynamic.)
- Minor test gaps to add while implementing: "Akcija" badge and no-badge card (Phase 3), "2,5 m²"/"3.128 RSD" in the drawer (Phase 5), Telegram down mark (Phase 12), keyboard-only submit on the server build (Phase 10); trust-bar and banner hidden states by component test, not a test route; extend `check:strings` to `cms/` (Phase 7) and `lib/orders/` (Phase 10); Phase 13 redirects use `proxy.ts` (Next 16) or `next.config` `redirects()`; titles for `?strana=N` ("… – strana N") and `/pretraga` ("Pretraga: {q} | PREGMAT"); exact Serbian rate-limit text in `lib/messages/sr.ts`; CI services Postgres and Mailpit for E2E.
