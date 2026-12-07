<!-- Raw findings from subagent rpi:tech-researcher. Date: 2026-12-05. Saved by the main session. F = fact with source, J = judgement, U = unknown. Context7 was not available to the agent; facts come from official docs, the npm registry, or GitHub, fetched 2026-12-05. -->

# Technology research: PREGMAT (Payload v3 embedded in Next.js)

> **Note added 2026-12-07 (not part of the agent's findings):** the catalogue is now at most about 500 products, loaded once by a seed script from an Excel template, with no recurring import (requirements Q-17, FR-134, FR-135). Read sections 4 and 5 and spike 3 with that in mind: the "2,000 rows" figures are superseded by "500 rows and about 1,000 images", and the import-export plugin is optional (admin CSV import is a Could).

## Summary of the findings that change the plan

1. **(F) Payload 3 does not support Next 15.5, and Next 15 is near end of life.** `@payloadcms/next@3.94.2` (npm `latest`) accepts only `>=15.2.9 <15.3.0 || >=15.3.9 <15.4.0 || >=15.4.11 <15.5.0 || >=16.4.5 <17.0.0` ([npm registry](https://registry.npmjs.org/@payloadcms/next/latest), fetched 2026-12-05). The repo has `"next": "^15.0.0"` (`package.json:13`), which installs 15.5.x, and that is not supported. Next 15 gets security fixes only until **2027-01-31** ([Next.js support policy](https://nextjs.org/support-policy), no date on the page). **J:** Go straight to **Next 16.4.5+ and React 19.2.9+/19.3.1+ on Node 24** in Phase 0. Next 15 would be unsupported about a month after launch.
2. **(F) Vercel Hobby is "non-commercial personal use only"** ([Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines), no date on the page). The plan line "start on free tiers (Vercel + Neon + R2/Blob)" (`plans/payload-cms-migration-plan.md:27`) conflicts with this for a client's shop.
3. **(F) Payload 4.0 is in beta** (announced 2026-10-19), and the `main` branch is already `4.0.0-beta.12`, which needs Next `>=16.4.5` and Node `^24.22.3 || >=26.13.1` ([Payload 4 beta post](https://payloadcms.com/posts/releases/payload-4-beta-redesigned-admin-tanstack-mcp); [main package.json](https://raw.githubusercontent.com/payloadcms/payload/main/packages/next/package.json)). **J:** Launch on 3.x, but pick versions now (Next 16, Node 24) so the later move to 4.0 is short.
4. **(F) Hetzner raised prices twice in 2026 and has restricted new cloud servers since 2026-06-26** ([Better Stack review, updated 2026-10-29](https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/)). The "about 5 EUR VPS" assumption is shaky.
5. **(F) Payload's admin UI ships a Serbian Latin translation (`rsLatin.ts`) and a Serbian Cyrillic one (`rs.ts`)** ([translations folder](https://github.com/payloadcms/payload/tree/main/packages/translations/src/languages)). Good news for a non-technical client.

## Hard problems identified

1. Payload v3 version matrix (Next, React, Node) and installing it into an existing app that uses React 18.3 and Next `^15`.
2. Upgrading to React 19 across the shadcn/Radix dependencies.
3. A safe, simple admin for a non-technical editor: roles, Serbian UI, image uploads, globals.
4. Bulk import and update of 200–2,000 products from CSV/Excel, matched by SKU, with images.
5. Search where users type without diacritics (č/ć/š/ž/đ).
6. Hosting for a commercial site: cost, terms, latency from Serbia, backups.
7. Sending order emails while the client has no domain.
8. The interim static-export phase, and the cost of removing it later.
9. A test setup (Vitest and Playwright) against Payload and Postgres, on Windows.
10. Backups and portability.

## 1. Payload v3: versions, install, Postgres, Local API, licence

### Facts

| Item | Value | Source |
|---|---|---|
| Latest stable | **3.94.2** (npm `latest`). Release 3.94.0 was on 2026-11-17, and **3.93.0 (2026-11-04) is a security release** | [npm](https://registry.npmjs.org/@payloadcms/next/latest); [v3.94.0](https://github.com/payloadcms/payload/releases/tag/v3.94.0); [v3.93.0](https://github.com/payloadcms/payload/releases/tag/v3.93.0) |
| Next.js | 15.2.9+, 15.3.9+ or 15.4.11+ within those minors, or 16.4.5 up to (not including) 17. **15.5.x is excluded** | [npm peerDeps](https://registry.npmjs.org/@payloadcms/next/latest); [install docs](https://payloadcms.com/docs/getting-started/installation) |
| React | **React 19 is required**: `~19.0.9 \|\| ~19.1.10 \|\| ~19.2.9 \|\| ^19.3.1` for React and React DOM. React 18 is not in any supported range | [Payload release post, 2026-11-17](https://payloadcms.com/posts/releases/new-in-payload-admin-access-helpers-job-reliability-and-draft-fixes) |
| Next 15 App Router and React 18 | The Next 15 App Router needs React 19 at minimum. React 18 was only optional on the Pages Router | [Next 15 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-15) |
| Node | `^22.23.5 \|\| ^24.22.3 \|\| >=26.13.1`. The minimum was raised in 3.92.0 (2026-10-22) and again in 3.94 | [install docs](https://payloadcms.com/docs/getting-started/installation); [v3.92.0](https://github.com/payloadcms/payload/releases/tag/v3.92.0) |
| Package manager | pnpm is preferred, npm works, Yarn 1 is not supported | [install docs](https://payloadcms.com/docs/getting-started/installation) |
| Install into an existing app | 1) `payload`, `@payloadcms/next`, optionally `@payloadcms/richtext-lexical`, `sharp`, `graphql`, plus a DB adapter. 2) Copy `app/(payload)` from the Blank Template ("not meant to be edited"). 3) **Move your existing frontend, including its root layout, into its own route group, e.g. `(my-app)`**. 4) Wrap `next.config` with `withPayload`. The config must be ESM. 5) `payload.config.ts` plus a `@payload-config` tsconfig alias | [install docs](https://payloadcms.com/docs/getting-started/installation) |
| Postgres adapter | `@payloadcms/db-postgres` (Drizzle plus node-postgres). `@payloadcms/db-vercel-postgres` also exists. **Push mode is for dev only** ("should not be mixed with manually running migrate commands"). Production uses migrations. Options include `readReplicas` and `transactionOptions` | [Postgres docs](https://payloadcms.com/docs/database/postgres) |
| Local API in RSC | `const payload = await getPayload({ config })`. **`overrideAccess` defaults to `true`** in every Local API call | [Local API docs](https://payloadcms.com/docs/local-api/overview) |
| Licence and cost | Core is MIT. Figma acquired Payload (2025). **Payload Cloud has paused new deployments** | [Payload has joined Figma](https://payloadcms.com/payload-has-joined-figma); [Figma blog](https://www.figma.com/blog/payload-joins-figma/). **U:** the claim of an "Enterprise from $10k/yr" tier with SSO comes from third parties only |
| Package ESM | The repo already has `"type": "module"` (`package.json:4`), which meets the ESM requirement | repo |

### Judgement

- **Phase 0 target versions:** Node 24 LTS (24.22.3 or later), Next 16.4.5 or later on the 16 line, React and React DOM 19.2.9 or later (or 19.3.1 or later), and Payload 3.94.x pinned exactly. Payload packages must all share one version.
- **Root layouts:** use `app/(site)/layout.tsx`, which holds `<html>`, the providers and Tailwind, plus Payload's own `app/(payload)/layout.tsx`. The Payload admin must not inherit Tailwind preflight or the `QueryClientProvider`. CLAUDE.md already requires this.
- **Migrations workflow:** use push against a local Docker Postgres during development. Before each deploy, run `payload migrate:create` and commit the result. Run `payload migrate` in the deploy or build step against production. Never point push at production.
- **Local API risk:** because `overrideAccess` defaults to `true`, a storefront query can return hidden fields, such as an internal cost price later or customer data on orders. Wrap all storefront reads in `productService` with explicit `select` or `overrideAccess: false`.

**Feasibility verdict:** feasible with risk. The risk is the forced move to React 19 and Next 16, not Payload itself.
**Constraints for requirements:** Node 24 everywhere (dev, CI, host). There is no "stay on React 18" option. Next 15 cannot be the long-term base.

## 2. React 19 upgrade risk for the existing dependencies

Each installed version's `peerDependencies` was checked on the npm registry on 2026-12-05.

| Package (repo version) | React 19 in peers? | Action | Source |
|---|---|---|---|
| vaul 0.9.9 | **No** (`^16.8 \|\| ^17 \|\| ^18`) | Bump to **1.1.2**, which includes `^19.0.0`. **U:** maintenance status. The last release is about Dec 2024 per Snyk, and an "unmaintained" README claim is unverified | [0.9.9](https://registry.npmjs.org/vaul/0.9.9), [1.1.2](https://registry.npmjs.org/vaul/1.1.2), [Snyk](https://security.snyk.io/package/npm/vaul) |
| next-themes 0.3.0 | **No** (`^16.8 \|\| ^17 \|\| ^18`) | Bump to **0.4.6** (`^19` included). **J:** or remove it, since light theme is the priority | [0.3.0](https://registry.npmjs.org/next-themes/0.3.0), [0.4.6](https://registry.npmjs.org/next-themes/0.4.6) |
| react-day-picker 8.10.1 | **No** (`^16.8 \|\| ^17 \|\| ^18`) | Latest is **10.0.2**, with `react >=16.8` and its own `date-fns ^4.1.0` dependency. This is a major API change, so the shadcn `calendar` must be regenerated. **J:** the shop probably doesn't use a date picker, so delete it | [8.10.1](https://registry.npmjs.org/react-day-picker/8.10.1), [10.0.2](https://registry.npmjs.org/react-day-picker/10.0.2) |
| recharts 2.15.4 | Yes, but it depends on `react-is ^18.3.1` | shadcn says to add a `react-is` override. Latest is 3.11.3 (major). **J:** a shop doesn't need charts, so delete it | [2.15.4](https://registry.npmjs.org/recharts/2.15.4); [shadcn React 19](https://ui.shadcn.com/docs/react-19) |
| sonner 1.7.4 | Yes | none | [registry](https://registry.npmjs.org/sonner/1.7.4) |
| react-resizable-panels 2.1.9 | Yes | none | [registry](https://registry.npmjs.org/react-resizable-panels/2.1.9) |
| cmdk 1.1.1 | Yes | none | [registry](https://registry.npmjs.org/cmdk/1.1.1) |
| embla-carousel-react 8.6.0 | Yes | none | [registry](https://registry.npmjs.org/embla-carousel-react/8.6.0) |
| Radix, react-hook-form, input-otp, lucide-react | Listed as working | Bump to latest minors | [shadcn React 19](https://ui.shadcn.com/docs/react-19). This page is undated, and its RC strings suggest Oct 2024 |
| @tanstack/react-query 5.x | **U:** not verified today | Check `npm view @tanstack/react-query peerDependencies` | — |
| @types/react 18 | Must move to 19 | — | — |
| eslint-config-next ^15 / `next lint` | **U:** Next 16 lint changes not verified | Read the Next 16 upgrade guide in Phase 0 | — |

**J:** The real risk is small. Three packages block (vaul, next-themes, react-day-picker), and two can simply be removed. With npm, a peer conflict fails the install unless you use `--legacy-peer-deps`. Fix the versions instead of using that flag. Doing the planned "cleanup of unused Lovable leftovers" in the same Phase 0 branch shrinks the surface area.

**Feasibility verdict:** feasible. It is 1–2 days of work including a check of every page.
**Constraints for requirements:** none for users. Plan Phase 0 to cover React 19, Next 16 and the dependency cleanup together.

## 3. Payload features needed

| Need | What Payload offers | Fact or judgement | Source |
|---|---|---|---|
| Roles (admin vs editor) | Function-based access control at collection and field level. 3.94.0 added the `defaultAdminPanelUserAccess` helper | F | [v3.94.0](https://github.com/payloadcms/payload/releases/tag/v3.94.0) |
| Serbian admin UI | `@payloadcms/translations` includes **`rsLatin`** and **`rs`** (Cyrillic). Set it through `i18n.supportedLanguages` and `fallbackLanguage` | F (the exact language key is **U**; check the export name) | [translations dir](https://github.com/payloadcms/payload/tree/main/packages/translations/src/languages); [i18n docs](https://payloadcms.com/docs/configuration/i18n) |
| Field labels and descriptions in Serbian | Labels, descriptions and placeholders accept a plain string or an object keyed by language | F | [i18n docs](https://payloadcms.com/docs/configuration/i18n) |
| Content localization (Cyrillic or English later) | Per-field `localized: true` with a `localization` config | J/U: not re-fetched today. Decide now which fields are localizable (name, description, slug?), because adding it later needs a migration | — |
| Globals (hero, contact, promo, trust bar, order email) | Standard globals | J (core feature) | — |
| Uploads and image sizes | `sharp` is optional in the install. Storage adapters: `storage-s3` (also **R2 through its S3 API**: `region:'auto'`, `forcePathStyle:true`), `storage-vercel-blob`, gcs, azure, uploadthing, and `storage-r2` (**beta, Cloudflare Workers binding only, not for Node hosts**). Vercel limits server uploads to **4.5 MB**, so use `clientUploads: true` | F | [storage adapters v3](https://payloadcms.com/docs/v3/upload/storage-adapters.md) |
| Supabase Storage | No dedicated adapter in the docs. **U:** it should work through its S3-compatible endpoint with `storage-s3` | U | same |
| Rich text | `@payloadcms/richtext-lexical` | F | [install docs](https://payloadcms.com/docs/getting-started/installation) |
| Drafts and versions | Core feature. **J:** don't enable drafts for products. It adds a "Publish" step that confuses a basic user. Use it only for the promo banner, if at all | J | — |
| Order-submit transaction | Postgres uses transactions by default. Pass `req` to nested operations. `payload.db.beginTransaction/commitTransaction/rollbackTransaction` exist | F | [transactions docs](https://payloadcms.com/docs/database/transactions) |
| Concurrent stock decrement | A transaction alone does **not** prevent overselling when the code reads stock and then writes it | J: use an atomic `UPDATE … SET stock = stock - $q WHERE id=$id AND stock >= $q` through the Drizzle instance, or `SELECT … FOR UPDATE`, inside the same transaction. **U:** check the exact `payload.db.drizzle` API in Phase 0 | — |
| Rate limiting | **No built-in request rate limiter found in v3** | U | [3.0 migration guide](https://payloadcms.com/docs/v3/migration-guide/overview.md) (no mention) |
| Simpler admin dashboard | Hide collections, add custom dashboard components | J (known capability, not re-verified today) | — |

**Rate-limiting options (J):** (a) a honeypot field plus a small `order_attempts` table keyed by IP hash and a time window. This works on any host and is portable. (b) An in-memory limiter, which works on a single VPS but **not** on serverless. (c) Vercel Firewall rules (**U:** plan and price not verified). (d) Cloudflare in front of a VPS.

**Feasibility verdict:** feasible.
**Constraints for requirements:** a stock decrement on submit must be atomic. **Requirements question:** should stock decrement on *submit* or on *confirmation by the shop*? The shop confirms every order by phone, and decrementing on submit lets spam orders lock up stock.

## 4. CSV/Excel bulk import and update by SKU

| Option | How it works | Pros | Cons | Cost | Licence | Maturity | Source |
|---|---|---|---|---|---|---|---|
| **A. Official `@payloadcms/plugin-import-export`** | Upload a CSV or JSON file in the admin. Modes are `create`, `update` and `upsert`. **`matchField`** matches on a field other than `id` (e.g. `sku`). Runs on the **jobs queue** by default with `batchSize` 100. `importLimit` is configurable | Official, sits in the admin UI, supports update by SKU | **CSV/JSON only, no XLSX.** Relationships use ID columns, and how category is referenced is unclear. **No documented image-from-URL import.** The docs don't say `matchField` must be unique. Queued jobs **stay "pending" without a runner**. Read access to the export upload collection can leak data | free | MIT | Official, no "experimental" label | [docs](https://payloadcms.com/docs/plugins/import-export); [v3 md](https://payloadcms.com/docs/v3/plugins/import-export.md) |
| **B. Third-party extended plugins** (e.g. `@prototyp/payload-extended-import-export-plugin`, `@wtree/…`) | Add XLSX and other extras | XLSX | **U:** maintenance, Payload 3.94 compatibility, stars | free | U | U | [pkgstats](https://www.pkgstats.com/pkg:@prototyp/payload-extended-import-export-plugin) |
| **C. Custom import endpoint or admin view** | Parse with SheetJS or a CSV parser. Validate each row with Zod, then upsert through the Local API by `sku`, map category by **slug or name**, and attach images by **matching filename to SKU** from an uploaded ZIP or a pre-uploaded media folder. Return a dry-run report ("12 new, 340 updated, 3 errors") before committing | Fits a basic user exactly: Excel in, Serbian error messages, preview | You build and test it (**J:** 2–4 days) | free | — | — | — |
| **D. Excel → CSV export + plugin A** | Client saves the file as CSV UTF-8 | No code | Excel's encoding and separator (`;` in the Serbian locale) problems with diacritics. **J:** high support burden | free | — | — | — |

**J:** For launch, use **A** for update-by-SKU of price and stock (the common case). Import images separately with a filename convention such as `SKU.jpg`, uploaded in bulk to Media. Plan **C** as a post-launch improvement if the client finds CSV hard. Test whether 2,000 rows can run synchronously (`disableJobsQueue: true`) within the host's function time limit. On serverless, a long import is the main risk.

**Feasibility verdict:** feasible with risk. There is no native XLSX, image import is unsolved by the plugin, and the jobs runner on serverless needs work.
**Constraints for requirements:** state the import format (CSV UTF-8 or XLSX), the required columns (`sku` is mandatory and unique), how the category is referenced, and the image naming rule. Accept that the first full catalogue load may be done by the developer.

## 5. Search without diacritics (200–2,000 products)

| Option | How it works | Pros | Cons | Cost | Payload fit | Source |
|---|---|---|---|---|---|---|
| **A. Normalized `searchText` field** | A `beforeChange` hook stores a lowercase name, SKU and brand with diacritics removed. Map **đ→dj** as well as đ→d, because Serbians type "dj". Normalize the query the same way, then use a Payload `like`/`contains` query | No DB extension, works on any Postgres and with the Local API, easy to unit-test | No typo tolerance or ranking | free | Native | J. **U:** exact semantics of `like` vs `contains` not re-verified |
| **B. Postgres `unaccent` + `pg_trgm`** | Custom SQL with a trigram similarity index | Typo tolerance, ranking | Raw SQL outside the Payload query API, and the extension must be enabled in a migration. Neon users **can't edit `unaccent.rules`**, so đ→dj needs app-side handling anyway | free | Medium | [Neon extensions](https://neon.tech/docs/reference/pg-extensions); [Neon unaccent](https://neon.com/docs/extensions/unaccent) |
| **C. Payload search plugin** | A synced `search` collection maintained by hooks, with `priority` and `beforeSync` | Official, `beforeSync` is a good place to normalize | The docs describe **no fuzzy or diacritic matching**. It is only an index collection | free | Native | [search plugin](https://payloadcms.com/docs/plugins/search) |
| **D. Client-side index** (MiniSearch/Fuse) | Ship a JSON index and search in the browser | Works in the **static phase**, instant results, fuzzy | Index size grows with the catalogue (**J:** 2,000 × about 150 B is roughly 300 KB raw, roughly 60–90 KB gzipped; estimate). Versions and maintenance **not verified today** | free | Fine | U |
| **E. Meilisearch/Typesense** | A separate search server | Best relevance and typo tolerance | Another service to host, sync and back up. Overkill for 2,000 SKUs | **U:** pricing not verified | Community plugins, U | — |

**J:** Use **A** at launch, with **C's `beforeSync`** or a plain hook to populate it. Add `pg_trgm` (B) only if users complain about typos. Use D only for the remaining static-export period.

**Feasibility verdict:** feasible.
**Constraints for requirements:** search covers name, šifra and brand, without typo tolerance at launch. The acceptance test should include "cokolada → čokolada" and "djubrivo → đubrivo" style cases.

## 6. Hosting comparison

### Facts per option

| Option | Price (verified) | Free-tier and commercial terms | Region and latency from Serbia | Backups | Source |
|---|---|---|---|---|---|
| **Vercel Hobby** | $0 | **Non-commercial only**: "All commercial usage … requires either a Pro or Enterprise plan" | fra1 Frankfurt exists. Functions default to **iad1 (USA)**, so change the region | n/a | [fair use](https://vercel.com/docs/limits/fair-use-guidelines); [regions, updated 2026-08-11](https://vercel.com/docs/regions) |
| **Vercel Pro** | **$20/mo** including a $20 usage credit, plus $20 per developer seat. Blob costs $0.023/GB | Commercial OK | fra1 | n/a (stateless) | [pricing](https://vercel.com/pricing) |
| **Neon** (DB) | Free: 100 CU-hours and **1 GB** per project. Launch: no minimum, $0.106/CU-hour, $0.35/GB-month | **U:** whether the Free plan allows commercial use. Neon scales to zero (cold start, latency **U**) | Frankfurt (**U:** not re-verified) | Restore window per plan **U** | [Neon FAQ/plans](https://neon.com/docs/introduction/free-tier); [Neon pricing (updated 2026-11-04 per search)](https://neon.com/pricing) |
| **Supabase** (DB) | Free: 500 MB DB, 1 GB files, **paused after 1 week of inactivity**, **no backups**. Pro: $25/mo, daily backups kept 7 days, PITR $100/mo | Pausing is unacceptable for a shop | EU regions (**U**) | Pro only | [pricing](https://supabase.com/pricing) |
| **Cloudflare R2** (media) | Free: 10 GB-month, 1M Class A and 10M Class B operations, **free egress**. Then $0.015/GB | — | Global | Versioning **U** | [R2 pricing (modified 2026-10-30)](https://developers.cloudflare.com/r2/pricing/) |
| **Hetzner VPS** | CX23: reported €3.99 → **€5.49** (June 2026) and **€5.99 excl. VAT** (Better Stack). Sources conflict. **New servers restricted since 2026-06-26** | Commercial OK | Nuremberg, Falkenstein, Helsinki | Do it yourself (pg_dump → R2) | [Better Stack 2026-10-29](https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/); [Northflank](https://northflank.com/blog/hetzner-cloud-server-price-increases); [Tom's Hardware](https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1) |
| **Serbian VPS** | Mint.rs VPS-2 (2 GB/1 vCPU/40 GB) **1.790 RSD/mo incl. VAT**. eServer from 881,25 RSD. Nijefila 1.490 RSD. Maxko (Belgrade SDC) from €14 | Commercial OK. **No provider confirms Node or Postgres**, but a root VPS runs Docker | Belgrade or Serbia, lowest latency | Varies or DIY | [Mint.rs](https://mint.rs/cloud-hosting/cloud-vps-serveri/); [eServer](https://www.eserver.rs/en/store/vps-hosting-rs); [Nijefila](https://nijefila.rs/vps-serveri); [Maxko](https://www.maxko-hosting.com/services/vps-serbia) |
| **Railway** | Hobby **$5/mo minimum** including $5 usage. Total cost for app plus Postgres is **U** | Hobby commercial terms **U** | EU region **U** | **U** | [Railway plans](https://docs.railway.com/pricing/plans) |
| **Render** | Free web service **sleeps after 15 min** (about 1 min to wake). **Free Postgres expires after 30 days** | Unfit for production | **U** | — | [Render free](https://render.com/docs/free); [changelog](https://render.com/changelog/free-postgresql-instances-now-expire-after-30-days-previously-90) |
| **Fly.io** | shared-cpu-1x 512 MB about $3.19–3.32/mo. **Managed Postgres Basic $38/mo** | No free tier | EU regions **U** | MPG managed | [Fly pricing](https://fly.io/docs/pricing/); [Fly PaaS comparison](https://fly.io/learn/paas-pricing-compared/) |

### Weighted scoring matrix

Scores run from 1 (bad) to 5 (good). TCO includes maintenance time, per CLAUDE.md. All scores are judgement based on the facts above.

| Criterion (weight) | A. Vercel Pro (fra1) + Neon + R2 | B. Vercel Pro + Supabase Pro | C. Hetzner VPS + Docker (+Dokploy/Coolify) | D. Serbian VPS + Docker | E. Railway Hobby | F. Render free | G. Fly.io + MPG | H. Vercel Hobby |
|---|---|---|---|---|---|---|---|---|
| TCO (30) | 3 (about $20–25/mo, near-zero ops time) | 2 ($45+/mo) | 4 (about €6–8/mo, but ops hours) | 3 (about €15/mo plus ops hours) | 4 (about $5–10/mo, **U**) | 5 | 2 (about $42/mo) | 5 |
| Reliability and performance for Serbia (20) | 4 (Frankfurt; serverless cold starts plus Neon wake-up **U**) | 4 | 3 (one box, you are on call) | 4 (closest; provider quality **U**) | 3 (region **U**) | 1 (sleeps; DB **expires**) | 4 | 4 |
| Commercial-use terms (15) | 5 | 5 | 5 | 5 | 4 (**U**) | 4 | 5 | **1 (knock-out)** |
| Maintenance for a solo dev (20) | 5 | 4 | 2 | 2 | 4 | 3 | 3 | 5 |
| Portability and lock-in (10) | 4 (plain Postgres + S3 API; avoid Blob and `db-vercel-postgres`) | 3 | 5 | 5 | 4 | 4 | 4 | 4 |
| Backups (5) | 3 (Neon restore window **U**; add pg_dump to R2) | 4 | 3 (DIY) | 3 (DIY) | 3 (**U**) | 1 | 4 | 3 |
| **Weighted total (of 500)** | **385** | **340** | **345** | **335** | **355** | knock-out (DB expiry) | **320** | knock-out (terms) |

Arithmetic for A: 3·30 + 4·20 + 5·15 + 5·20 + 4·10 + 3·5 = 90 + 80 + 75 + 100 + 40 + 15 = 385.

### Recommendation by the agent

**A: Vercel Pro (functions pinned to `fra1`) + Neon Postgres (Frankfurt, Free then Launch) + Cloudflare R2 through `@payloadcms/storage-s3`.** Use `@payloadcms/db-postgres`, not `db-vercel-postgres`, and use R2, not Vercel Blob. That keeps the database and media portable to a VPS. The client pays about **$20/mo** (Pro) plus a few dollars for Neon if it leaves the Free plan. That needs to be in the quote.

**When to choose differently:**

- **The client won't pay about €20/mo**, or you want one fixed bill. Choose **C, a VPS with Dokploy or Coolify**, or **D, a Serbian VPS**. With Hetzner, expect order restrictions. Budget 1–2 h/month for updates and backup checks.
- **The client or the law requires data stored in Serbia** (ZZPL transfer concerns). Choose **D**.
- **The CSV import with images needs long-running jobs** that don't fit within Vercel function limits (**U:** Pro max duration not verified today). Choose **C, D or E**. A persistent server can run Payload's jobs queue (`autoRun`).
- **Neon cold starts make the first request noticeably slow** in the spike. Pay for Launch with scale-to-zero disabled, or move to C or D.

**Feasibility verdict:** feasible.
**Constraints for requirements:** hosting has a recurring cost that the client must accept. GitHub Pages remains only for the static phase.

## 7. Email and domain

### Payload side (F)

There are two official adapters: `@payloadcms/email-nodemailer` (any SMTP) and `@payloadcms/email-resend`, which the docs prefer for serverless. Both require `defaultFromAddress` and `defaultFromName`. With no adapter configured, Payload only logs warnings. Send with `payload.sendEmail({to, subject, html})` ([email docs](https://payloadcms.com/docs/email/overview)).

| Provider | Free tier | Own domain needed? | Notes | Source |
|---|---|---|---|---|
| **Resend** | 100 emails/day, 3,000/month. Each recipient counts separately | **Yes for production.** `onboarding@resend.dev` is "testing only" and **only delivers to the Resend account's own email** (403 otherwise) | Official Payload adapter | [limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits.md); [403 KB](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) |
| **Brevo** | About 300/day, per third-party and Brevo's own blog. Account approval is needed before sending | Strongly advised | SMTP, so it works with nodemailer | [Brevo blog](https://www.brevo.com/blog/free-smtp-servers/) (vendor-written) |
| **Mailgun** | About 100/day, "testing-oriented" (third-party, conflicting) | Yes | **U** | [comparison 2026](https://www.buildmvpfast.com/api-costs/email) |
| **Postmark** | 100/**month** developer plan. Paid from $15 for 10k | Yes | **U** (third-party) | [AISend comparison](https://aisend.app/compare/postmark-vs-brevo) |
| **Gmail SMTP + app password** | Free Gmail limit **U**. Workspace is 2,000/day per user, with possible suspension if exceeded | No | Through nodemailer | [Google Workspace limits](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace) |
| **Host or registrar SMTP** (e.g. with a .rs domain package) | Varies | Comes with the domain | **U** | — |

### Judgement for the no-domain period

1. **The order saved in the admin is the source of truth.** The email is only a notification. The order form must succeed even if email fails: log the failure and show an "email failed" flag on the order.
2. **Before the domain exists:** create a dedicated Gmail account for the shop with 2-step verification and an app password, and send through nodemailer **from that account to the shop's own inbox**. Deliverability is fine because it is self-to-self. Don't send customer copies from Gmail.
3. **After the domain exists:** switch to Resend (or Brevo) with SPF, DKIM and DMARC. Only the adapter config changes.
4. **Deliverability to Serbian mailboxes** (Gmail, Outlook, local ISP mail such as SBB or Telekom) is **U**. There is no data. Test with real addresses.

### Domain (.rs)

- **(F)** You register through **RNIDS-accredited registrars only**. Registrars set their own retail prices. Foreign persons and companies can register, according to several sources (requirements on the administrative contact conflict, **U**) ([RNIDS registrars](https://www.rnids.rs/en/accredited-registrars); [Safenames](https://www.safenames.net/domain-names/domain-name-regulations/RS)).
- **Price (conflicting):** an older RNIDS wholesale list gives 1,350 RSD for .rs and 450 RSD for .co.rs, with no date ([RNIDS news](https://www.rnids.rs/en/news/new-rs-domain-registration-prices)). RNIDS fees changed in early 2026 ([WebHostingSrbija](https://www.webhostingsrbija.rs/en/?p=6891)). BeoHosting retail is about 2,500 RSD/yr, or €23.50, and is inconsistent ([BeoHosting](https://beohosting.com/en/how-to-register-rs-domain)).
- **J:** Use **.rs**, registered **in the client's company name** with the client as owner (not the developer), plus a registrar that offers DNS management. `.co.rs` is cheaper but less recognised. `.com` suits an international audience, which this client is not.

**Feasibility verdict:** feasible.
**Constraints for requirements:** the client must buy a domain before launch, or accept a temporary Gmail-based sender and a `*.vercel.app` URL. A platform URL hurts SEO and trust.

## 8. Static-export phase constraints

**Facts** ([Next.js static exports, updated 2026-12-02](https://nextjs.org/docs/app/guides/static-exports)):

- Not supported: dynamic routes without `generateStaticParams` or with `dynamicParams: true`, route handlers that read `Request`, cookies, rewrites, redirects, headers, proxy, ISR, **default-loader image optimization**, draft mode, **Server Actions**.
- Route handlers can only be static `GET` (`dynamic = 'force-static'`).
- `next/image` works only with a custom loader, or with `unoptimized`.

| Feature | Static phase | After removing the export |
|---|---|---|
| Product and category pages (about 130+ placeholders) | `generateStaticParams` builds them all. Fine at this size | Same code. Add `revalidate` or on-demand revalidation from Payload hooks |
| Search `/pretraga?q=` and `?strana=2` | Query strings aren't prerendered, so search and pagination run in a client component. **U:** the requirement to wrap `useSearchParams` in `<Suspense>` was not re-verified today, but it is the standard pattern | Server-rendered, so SEO-friendly pagination |
| Order submit | No Server Actions. The mock stays | Server Action or route handler |
| Sitemap and robots | **J:** they should work as static metadata routes. Verify that the build emits them under `basePath` | Dynamic from the DB |
| Images | `unoptimized` serves the originals | **J:** serve Payload's `imageSizes` (generated by sharp at upload) directly, and keep `unoptimized` or a simple loader. This avoids per-request optimization cost and works on any host |

**J:** Removing the export later is cheap: drop `output`, `basePath` and `assetPrefix`, and change the deploy target. The real cost is anything built *because of* the static phase, such as the client-side search index. Keep that throwaway and small.

**Feasibility verdict:** feasible.
**Constraints for requirements:** during the static phase there is no real order sending and no shareable server-rendered search or pagination. Requirements should label these as "Payload phase".

## 9. Testing tools

- **(F) Vitest:** install `vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom vite-tsconfig-paths`. **Vitest 5 and jsdom 31 need Node 24.15 or later.** **Async Server Components are not supported by Vitest**, so use E2E for those ([Next.js Vitest guide, updated 2026-11-17](https://nextjs.org/docs/app/guides/testing/vitest)). This is another reason to standardise on Node 24.
- **J, unit test targets:** cart maths, Zod order schema, price and stock check function, search normalizer (č/đ→dj), Payload-to-UI mappers. Keep these as pure functions.
- **J, Windows:** Playwright and Vitest run natively on Windows. Docker Desktop needs WSL2. Use `cross-env` for env vars in npm scripts. Watch for path and line-ending (CRLF) problems in migration files (**U**).

| Test DB option | Pros | Cons |
|---|---|---|
| Docker Postgres (`docker compose`) plus a seed script through the Local API | Same DB as production, offline, free | Docker Desktop on Windows needs WSL2 |
| Neon branch per test run | No local Docker | Needs network and API, uses CU-hours |
| SQLite adapter for tests | Fast | Different engine, so it misses Postgres behaviour (unaccent, transactions) |

Recommended by the agent: Docker Postgres for development and E2E, with a `payload migrate` plus seed before Playwright.

**Feasibility verdict:** feasible.

## 10. Backups and portability

| Hosting | DB backup | Media backup | Lock-in risk |
|---|---|---|---|
| Vercel + Neon + R2 | Neon restore window (**U:** days per plan) plus a **nightly `pg_dump` to R2**, run by a GitHub Actions cron | R2 → `rclone sync` to a second location (**J**) | Low if you use `db-postgres` and `storage-s3`. Medium if you use Vercel Blob or `db-vercel-postgres` |
| Supabase | Pro: daily backups, 7 days. PITR $100/mo. Free: none ([pricing](https://supabase.com/pricing)) | Supabase storage | Medium |
| VPS (Hetzner or Serbian) | `pg_dump` cron → R2 (10 GB free), plus provider snapshots (**U:** price) | Local disk → R2, or use R2 as primary storage | Lowest |

**J:** Whichever host is chosen, the portability rules are the same. Use the Postgres adapter plus the S3 API, keep secrets in env, keep the Docker compose file working locally, and commit migrations. Test a restore once before launch.

## Cross-cutting notes

- **Hosting, rough monthly cost:** Vercel Pro + Neon + R2 about $20–25. Hetzner VPS about €6–8 (availability restricted). Serbian VPS about 1.500–1.800 RSD. Railway at least $5 (total **U**). Fly.io about $42. Render free is unusable.
- **Compliance:** Vercel fra1, Neon and Hetzner are in the EU, and R2 location hints are **U**. EU hosting for a Serbian controller counts as a cross-border transfer under ZZPL. The EU is generally treated as adequate (**U:** confirm with the client or a lawyer). The `/privatnost` page must list processors: hosting, DB, email provider.
- **Payload Cloud** is not an option (new deployments paused).

## Spikes recommended before committing

1. **Phase 0 install (about 4 h):** Next 16.4.5+, React 19.2.9+, Node 24, Payload 3.94.x, the `(site)`/`(payload)` route groups, Tailwind isolation, admin in `rsLatin`. It proves the version matrix and shows the dependency breakage.
2. **Neon + Vercel fra1 cold-start latency (1 h):** time a product page and the order submit from Serbia after 10 min idle. This is the decision point between A and C/D.
3. **Import-export plugin with 2,000 rows (2 h):** `matchField: 'sku'`, upsert, category column, the jobs runner on Vercel vs `disableJobsQueue`, function timeout, and Serbian diacritics in a CSV saved from Excel.
4. **Atomic stock decrement (1 h):** two parallel orders for the last item. Confirm one fails cleanly.
5. **R2 + `clientUploads` (1 h):** upload a 6 MB phone photo through the admin on Vercel, and check that the sharp sizes are generated.
6. **Email (30 min):** Gmail app-password nodemailer self-send, then Resend with a test domain. Check spam placement.

## Risks and unknowns

| # | Risk or unknown | Impact | Mitigation |
|---|---|---|---|
| 1 | Next 15 security support ends 2027-01-31, and Payload doesn't support 15.5 | High | Next 16 in Phase 0 |
| 2 | Payload 4.0 goes stable soon after launch, with an admin redesign and breaking changes | Medium | Pin 3.94.x. Node 24 and Next 16 already match 4.0's requirements |
| 3 | Vercel Hobby can't legally host the shop | High | Pro, or a VPS. Fix `plans/payload-cms-migration-plan.md:27` |
| 4 | Hetzner order restrictions and price volatility | Medium | Serbian VPS or Railway as fallback |
| 5 | The import plugin lacks XLSX and image import | Medium | Filename convention for images. Custom importer after launch |
| 6 | Long imports on serverless (Pro function limits **U**) | Medium | Spike 3. VPS if it fails |
| 7 | `overrideAccess: true` default leaks fields on the storefront | Medium | `select` and `overrideAccess: false` in `productService` |
| 8 | Overselling, or spam orders locking stock | Medium | Atomic SQL, plus a requirements decision on when to decrement |
| 9 | No built-in rate limit in Payload v3 (**U**) | Low–Medium | Honeypot plus a DB-backed limiter |
| 10 | vaul may be unmaintained (**U**) | Low | Use the shadcn `Sheet` (Radix) for mobile filters instead of `Drawer` |
| 11 | Neon free-tier commercial terms, restore window and cold start (**U**) | Medium | Check the Neon terms page, or budget for Launch |
| 12 | .rs price and owner-contact rules (**U**) | Low | Ask 2 registrars for quotes |
| 13 | Deliverability to Serbian mailboxes (**U**) | Medium | Admin order list as fallback, plus real-inbox tests |
| 14 | TanStack Query React 19 peer, Next 16 lint changes, `like` vs `contains` semantics, the localization API: not verified today | Low | Check in Phase 0 |

## Sources

All accessed 2026-12-05. Publish or update dates are given where the page shows one.

1. @payloadcms/next npm `latest` (3.94.2) — https://registry.npmjs.org/@payloadcms/next/latest
2. Payload installation docs — https://payloadcms.com/docs/getting-started/installation
3. Payload v3.94.0 release (2026-11-17) — https://github.com/payloadcms/payload/releases/tag/v3.94.0
4. Payload v3.93.0 security release (2026-11-04) — https://github.com/payloadcms/payload/releases/tag/v3.93.0
5. Payload v3.92.0 (2026-10-22) — https://github.com/payloadcms/payload/releases/tag/v3.92.0
6. Payload release post with the React range (2026-11-17) — https://payloadcms.com/posts/releases/new-in-payload-admin-access-helpers-job-reliability-and-draft-fixes
7. Payload 4 beta announcement (2026-10-19) — https://payloadcms.com/posts/releases/payload-4-beta-redesigned-admin-tanstack-mcp
8. Payload main-branch package.json (4.0.0-beta.12) — https://raw.githubusercontent.com/payloadcms/payload/main/packages/next/package.json
9. Payload Postgres adapter — https://payloadcms.com/docs/database/postgres
10. Payload transactions — https://payloadcms.com/docs/database/transactions
11. Payload Local API — https://payloadcms.com/docs/local-api/overview
12. Payload i18n — https://payloadcms.com/docs/configuration/i18n
13. Payload translations languages folder — https://github.com/payloadcms/payload/tree/main/packages/translations/src/languages
14. Payload storage adapters (v3) — https://payloadcms.com/docs/v3/upload/storage-adapters.md
15. Payload import-export plugin — https://payloadcms.com/docs/plugins/import-export and https://payloadcms.com/docs/v3/plugins/import-export.md
16. Payload search plugin — https://payloadcms.com/docs/plugins/search
17. Payload email — https://payloadcms.com/docs/email/overview
18. Payload 2→3 migration guide — https://payloadcms.com/docs/v3/migration-guide/overview.md
19. Payload has joined Figma — https://payloadcms.com/payload-has-joined-figma ; https://www.figma.com/blog/payload-joins-figma/
20. Next.js 15 upgrade guide — https://nextjs.org/docs/app/guides/upgrading/version-15
21. Next.js support policy — https://nextjs.org/support-policy
22. Next.js static exports (updated 2026-12-02) — https://nextjs.org/docs/app/guides/static-exports
23. Next.js Vitest guide (updated 2026-11-17) — https://nextjs.org/docs/app/guides/testing/vitest
24. shadcn/ui React 19 page (undated) — https://ui.shadcn.com/docs/react-19
25. npm registry: vaul 0.9.9 / 1.1.2, next-themes 0.3.0 / 0.4.6, react-day-picker 8.10.1 / 10.0.2, recharts 2.15.4, sonner 1.7.4, react-resizable-panels 2.1.9, cmdk 1.1.1, embla-carousel-react 8.6.0 — https://registry.npmjs.org/<pkg>/<version>
26. Snyk vaul — https://security.snyk.io/package/npm/vaul
27. Vercel fair use guidelines — https://vercel.com/docs/limits/fair-use-guidelines
28. Vercel pricing — https://vercel.com/pricing
29. Vercel regions (updated 2026-08-11) — https://vercel.com/docs/regions
30. Neon plans and free tier — https://neon.com/docs/introduction/free-tier ; https://neon.com/pricing
31. Neon extensions and unaccent — https://neon.tech/docs/reference/pg-extensions ; https://neon.com/docs/extensions/unaccent
32. Supabase pricing — https://supabase.com/pricing
33. Cloudflare R2 pricing (modified 2026-10-30) — https://developers.cloudflare.com/r2/pricing/
34. Better Stack Hetzner review (updated 2026-10-29) — https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/
35. Northflank on Hetzner price increases — https://northflank.com/blog/hetzner-cloud-server-price-increases
36. Tom's Hardware on Hetzner (April 2026) — https://www.tomshardware.com/tech-industry/hetzner-to-raise-prices-by-up-to-37-percent-from-april-1
37. Mint.rs VPS — https://mint.rs/cloud-hosting/cloud-vps-serveri/ ; eServer — https://www.eserver.rs/en/store/vps-hosting-rs ; Nijefila — https://nijefila.rs/vps-serveri ; Maxko — https://www.maxko-hosting.com/services/vps-serbia
38. Railway plans — https://docs.railway.com/pricing/plans
39. Render free tier — https://render.com/docs/free ; Render Postgres expiry changelog — https://render.com/changelog/free-postgresql-instances-now-expire-after-30-days-previously-90
40. Fly.io pricing — https://fly.io/docs/pricing/ ; https://fly.io/learn/paas-pricing-compared/
41. Resend quotas — https://resend.com/docs/knowledge-base/account-quotas-and-limits.md ; Resend 403 / resend.dev — https://resend.com/docs/knowledge-base/403-error-resend-dev-domain
42. Brevo free SMTP blog (2026, vendor-written) — https://www.brevo.com/blog/free-smtp-servers/ ; Email API comparison (July 2026) — https://www.buildmvpfast.com/api-costs/email ; AISend Postmark vs Brevo — https://aisend.app/compare/postmark-vs-brevo
43. Google Workspace Gmail sending limits — https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace
44. RNIDS accredited registrars — https://www.rnids.rs/en/accredited-registrars ; RNIDS price news (undated) — https://www.rnids.rs/en/news/new-rs-domain-registration-prices ; Safenames .rs rules — https://www.safenames.net/domain-names/domain-name-regulations/RS ; WebHostingSrbija — https://www.webhostingsrbija.rs/en/?p=6891 ; BeoHosting — https://beohosting.com/en/how-to-register-rs-domain
45. Third-party extended import-export plugin — https://www.pkgstats.com/pkg:@prototyp/payload-extended-import-export-plugin
