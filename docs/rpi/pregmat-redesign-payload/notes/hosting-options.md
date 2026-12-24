# Hosting options for PREGMAT (Next.js 15 + Payload v3 + Postgres)

Researched 2026-12-10, mostly from official pricing pages. Prices change often, so recheck before the client pays.
Feeds open question Q-02 (monthly budget) and section 7 of the client document.

> **Update 2026-12-24: decided.** The preview runs on **Cloud Run + Neon Free + R2** and production on **Metoda VPS 2** (plan.md §1.2 decision 6). The free options, the corrected premise and the new scoring are in [§8](#8-update-2026-12-24-free-preview-and-the-decision). §6 and §7 are kept as history.

**Scope.** About 150 products with 2 images each and about 5 requests a week. *(2026-12-24: the planning figure is **about 500 products** at most, as in requirements A-14. The 150 here was too low; §8 uses 500.)* The app needs **Node.js (20.9+)** and **PostgreSQL** (`@payloadcms/db-postgres` in `payload.config.ts`). *(Correction 2026-12-24: the earlier text said "a persistent Node.js process". That is too strong, because Payload v3 also runs serverless or scale-to-zero (official Vercel template with Neon). An always-on process only avoids cold starts; see §8.1.)*
Payload doesn't support MySQL. A host with only MySQL works only with an external Postgres such as Neon Free.

Labels: **F** fact with source, **J** judgement, **U** unknown. Rates used for conversion: 1 EUR ≈ 117.6 RSD and 1 USD ≈ 108.8 RSD ([NBS via Kurir, 4 Dec 2026](https://biznis.kurir.rs/info-biz/10181340/kursna-lista-za-4-decembar-2026)).

## 1. Shared hosting with Node.js: Serbia

| Host / plan | Price | RAM | Postgres | Node | Notes | Source |
|---|---|---|---|---|---|---|
| **Unlimited.rs OPTIMUM+** | 11,990 RSD/yr incl. VAT | 5 GB (95% guaranteed) | Yes (16, 13 **U**: read from a summary) | 8–24, incl. 20/22/24 | Belgrade. Daily backups kept 50 days. SSH. START+ has no Node | [F](https://unlimited.rs/shared-web-hosting/) |
| Unlimited.rs PREMIUM+ | 19,990 RSD/yr incl. VAT | 8 GB | Yes | same | Backups kept 60 days | [F](https://unlimited.rs/shared-web-hosting/) |
| **BeoHosting STANDARD** | 8,800 RSD/yr (VAT **U**) | 6 GB | Yes (version **U**) | Version **U** | 40 GB NVMe. Daily backups kept 60 days. SSH. Page updated 27 Nov 2026 | [F](https://beohosting.com/shared-web-hosting) |
| Hostmaster Gold | 11,450 RSD/yr (VAT **U**) | 4 GB | Yes | Version **U** | Servers in Germany. Footer © 2022, so the page may be stale | [F](https://www.hostmaster.rs/shared-hosting/) |
| Plus Dev Start | 5,000 RSD/yr promo (6,500 regular), incl. VAT | **U** | Named only for the Dev package family | **U** | 2 GB disk | [F](https://www.plus.rs/developer-web-hosting-paketi/) |
| Metoda free hosting | 0 | 768 MB per app | 16 | 22 | 1 GB disk for the whole account, no SSH. **Too tight** | [F](https://hosting.metoda.rs/) |
| DiHost Basic | 183 RSD/mo excl. VAT | 4 GB | Only MySQL listed | **U** | Usable only with an external Postgres | [F](https://dihost.rs/hosting/shared-hosting) |
| AdriaHost shared | 5,972 RSD/yr and up | 2–6 GB | No | **Not offered** | Python only. Out | [F](https://adriahost.rs/hosting/) |

## 2. Shared hosting with Node.js: abroad

| Host / plan | Price | RAM | Postgres | Notes | Source |
|---|---|---|---|---|---|
| **Hostinger Unlimited** | $2.79/mo, requires a 48-month prepay ($133.92). **Renews at $16.99/mo** | 3 GB, 2 vCPU | **No** (managed MySQL), so use Neon | Next.js explicitly supported: GitHub or ZIP deploy, build handled. Daily backups. 30-day refund. EU data centre country **U** | [F](https://www.hostinger.com/pricing), [F](https://www.hostinger.com/web-apps-hosting/nextjs-hosting) |
| Hostinger Premium | $1.99/mo for 48 months, renews at $10.99 | 2 GB, 1 CPU | No | Node is listed only in the pricing table, not on the Node page. Weekly backups | [F](https://www.hostinger.com/pricing) |
| **NEOSERV GREEN** (Slovenia) | €1.63/mo for the first year (€19.56). **Renews at €68.73/yr** (≈€5.73/mo), excl. VAT | **U** | Yes, per the Node page (the plan page lists only MySQL) | Node 6–24, SSH, Git, cPanel. EU servers. Next.js not stated | [F](https://www.neoserv.com/hosting/nodejs-hosting), [F](https://www.neoserv.com/web-hosting/green-plan) |
| **alwaysdata Small** (France) | €5/mo billed yearly, €6/mo billed monthly, excl. VAT | 1 GB, 1 CPU | 16/17/18 | 50 GB SSD, SSH, backups kept 7 days, 99.7% SLA. Only the Free plan bans profit use | [F](https://www.alwaysdata.com/en/offers/), [F](https://help.alwaysdata.com/en/docs/admin-billing/billing/public-cloud-prices/), [F](https://help.alwaysdata.com/en/docs/web-hosting/databases/postgresql/) |
| **Uberspace** (Germany) | Pay what you want: €6 / €9 / €12 a month. No contract | 1,500 MiB | 18 (backed up daily, kept 7 weeks) | Node 22/24/26 as **systemd services**, so the process stays up (no cold start). Server work over SSH. Commercial-use terms **U** | [F](https://uberspace.de/en/product/), [F](https://u8manual.uberspace.de/lang_js_node/), [F](https://u8manual.uberspace.de/database_postgresql/), [F](https://u8manual.uberspace.de/basics_resources/) |
| Hetzner Webhosting L | €8.32/mo excl. VAT | 384 MB limit | "Postgres" listed in general | Node listed. **Too little memory** | [F](https://www.hetzner.com/webhosting/) |
| hosting.com (ex-A2) | **U** (both plan pages returned 404) | — | — | KB: "long-running processes are periodically terminated on cPanel Shared" | [F](https://kb.hosting.com/docs/making-persistent-node-js-applications) |
| Infomaniak | **U** (the page renders client-side) | — | — | Not evaluated | — |

## 3. Free and managed cloud

| Option | Price | Notes | Source |
|---|---|---|---|
| **Netlify Free + Neon Free + R2** | $0 | Commercial use allowed. 300 credits a month, and the site pauses when they run out. Neon Free: 1 GB, 100 CU-hours, 6 h history | [F](https://www.netlify.com/pricing/), [F](https://www.netlify.com/solutions/web-applications/), [F](https://neon.com/pricing) |
| Vercel Hobby | $0 | **Non-commercial only**, so out | [F](https://vercel.com/docs/limits/fair-use-guidelines) |
| **Vercel Pro + Neon + R2** | $20–25/mo | Best fit for Next.js, least maintenance | [F](https://vercel.com/pricing) |
| Supabase Free (as the DB) | $0 | Pauses after a week of inactivity, no backups. Worse than Neon | [F](https://supabase.com/pricing) |
| Railway Hobby | $5/mo including $5 of usage, then billed per second (≈$10 per GB-month of RAM) | Payload templates exist. Commercial use on Hobby and EU region **U**. **J:** about $8–15 a month in practice | [F](https://railway.com/pricing) |
| Render | Web service $7 (512 MB) or $25 (2 GB), plus Postgres $6 (256 MB) or $19 (1 GB) | **J:** too small at the cheap tier, too expensive at the usable one | [F](https://render.com/pricing) |
| DigitalOcean App Platform | $10 (1 GiB) plus a $7 dev database without backups | Managed DB price not stated | [F](https://www.digitalocean.com/pricing/app-platform) |

## 4. Rented server (VPS)

The developer maintains the server: OS updates, backups and monitoring.

| Option | Price | Specs | Notes | Source |
|---|---|---|---|---|
| **Metoda VPS 2** | 1,990 RSD/mo incl. VAT (yearly: 11 months paid) | 2 vCPU, 4 GB, 80 GB NVMe | Server in Serbia. Unmanaged, no backups | [F](https://www.metoda.rs/vps/) |
| **AdriaHost VPS S 2.0** | 4,550 RSD/mo (VAT **U**) | 4 CPU, 6 GB, 100 GB NVMe | Amsterdam, New York or San Francisco. Managed maintenance +7,200 RSD/mo. Prepay terms inconsistent (10 or 12 months) | [F](https://adriahost.rs/cloud-hosting-vps-serveri/) |
| **Hetzner CX23** | €5.99/mo excl. VAT | 2 vCPU, 4 GB, 40 GB | **Marked "not available"**. CAX11 (€6.49) and CPX22 (€16.99) are also unavailable. Backups from €1.10/mo | [F](https://www.hetzner.com/cloud/cost-optimized/) |
| GNS | from 4,370 RSD/mo excl. VAT | custom | Quote on request | [F](https://www.gns.rs/infrastruktura/virtual-private-server-vps/) |
| Plus VPS SSD 3 | 6,300 or 9,550 RSD/mo (the page conflicts) | 2 CPU, 4 GB | — | [F](https://www.plus.rs/vps-serveri/) |

## 5. Risks of shared hosting for Payload (J, with evidence)

- **Process lifecycle.** cPanel hosts (Unlimited.rs, BeoHosting, Hostmaster, NEOSERV) usually run Node apps through Passenger, which stops idle apps and restarts them on the next request. Expect a slow first request after a quiet period. hosting.com says long-running processes "are periodically terminated" on its shared servers ([F](https://kb.hosting.com/docs/making-persistent-node-js-applications)). Uberspace (systemd) is the exception.
- **Building on the server.** A Payload v3 build ran out of memory on cPanel/CloudLinux in one report ([F](https://support.cpanel.net/hc/en-us/community/posts/33951920496535-Installing-Payload-CMS-on-cPanel)). Build with `output: "standalone"` locally or in CI on Linux, and upload the result ([F](https://kb.hosting.com/docs/how-to-deploy-a-pre-built-next-js-app-in-c-panel)).
- **Media.** On shared hosting, local disk storage is fine at this size. Keep the S3 adapter so the media can move to R2 later.
- **No official Payload guide for shared hosting.** Treat any shared host as unproven until a test deploy passes.

## 6. Weighted scoring (J)

Criteria and weights: developer maintenance time 30%, reliability and fit for Payload 25%, total cost including renewals 20%, local fit (RSD, Serbian support, server in Serbia) 15%, ease for the client's account 10%. Scores are 1–5, and the total is out of 5.

| Option | Maint. | Fit | Cost | Local | Ease | **Total** |
|---|---|---|---|---|---|---|
| A. Unlimited.rs OPTIMUM+ | 4 | 3 | 4 | 5 | 5 | **4.00** |
| B. BeoHosting STANDARD | 4 | 2.5 | 4.5 | 5 | 5 | **3.98** |
| I. Metoda VPS 2 | 2 | 5 | 4 | 5 | 4 | 3.80 |
| H. Vercel Pro + Neon + R2 | 5 | 5 | 2 | 1 | 3 | 3.60 |
| G. Netlify + Neon + R2 (free) | 4 | 3 | 5 | 1 | 3 | 3.40 |
| E. alwaysdata Small | 4 | 3.5 | 4 | 1.5 | 3 | 3.40 |
| J. AdriaHost VPS S | 2 | 5 | 3 | 3 | 4 | 3.30 |
| C. Hostinger Unlimited + Neon | 4 | 3 | 3 | 2 | 4 | 3.25 |
| D. NEOSERV GREEN | 4 | 2.5 | 4 | 2 | 3 | 3.23 |
| F. Uberspace | 3 | 4 | 4 | 1 | 2.5 | 3.10 |
| K. Hetzner CX23 | 2 | 2 (unavailable) | 5 | 1 | 2 | 2.45 |

## 7. Recommendation (2026-12-10, superseded by §8)

**Unlimited.rs OPTIMUM+**, on the condition that a test deploy passes: admin login, image upload, order email, and a cold start under a few seconds.

Choose differently when:

- **The test fails on cPanel:** use Uberspace (persistent process, Postgres 18) or alwaysdata if foreign hosting is acceptable. Otherwise use the Metoda VPS.
- **The client wants €0:** use Netlify + Neon + R2, and add a nightly `pg_dump` to R2.
- **The developer wants zero server work and the client accepts about $20–25 a month:** use Vercel Pro.
- **Hostinger:** compare the 4-year total with the renewal price ($16.99/mo) before choosing it. The low price is only an intro price.

## Unknowns to close

- BeoHosting, Hostmaster and NEOSERV Node.js versions, and NEOSERV RAM per account. Ask support.
- VAT treatment of foreign providers for a Serbian company (reverse charge vs. added VAT).
- Uberspace's terms on commercial use, and the data-centre country for alwaysdata and Uberspace.
- Whether Passenger on Unlimited.rs and BeoHosting keeps the app warm, and the real cold-start time.

## 8. Update 2026-12-24: free preview and the decision

Trigger: the developer asked whether a free or nearly free setup is possible, at least for a test environment, for a catalogue of at most about 500 products (A-14) and about 5 requests a week. Rechecked on 2026-12-24.

### 8.1 Corrected premise

- **F:** Payload v3 runs on serverless and scale-to-zero hosts. Payload's own Website Starter deploys to Vercel with Neon and Blob storage ([Vercel template](https://vercel.com/templates/next.js/payload-website-starter)). So an always-on Node process is a preference that avoids cold starts, not a requirement. Shared hosting is not the only cheap option.
- **J:** at about 500 products the free database and storage tiers are still large enough. The database is well under Neon Free's 1 GB per project (tens of MB). The media is about 1,000 photos: with originals of 2–4 MB plus three small WebP sizes that is about 2–4 GB, under R2's 10 GB free. Only if most originals are near the 10 MB upload limit does it pass 10 GB, and R2 then bills the extra storage per GB-month. The real limits are **licence terms, cold starts and backups**.

### 8.2 Free options checked

| Option | Facts | Verdict | Source |
|---|---|---|---|
| **Google Cloud Run** (app) | Monthly free tier: 180,000 vCPU-seconds, 360,000 GiB-seconds and 2 million requests on request-based billing; 240,000 vCPU-s and 450,000 GiB-s on instance-based billing. Tier 2 regions get less. Commercial use allowed. A card is required | ✅ Preview | [F](https://cloud.google.com/run/pricing) |
| **Neon Free** (Postgres) | 100 projects, each with 100 CU-hours a month and 1 GB storage; scale to zero after 5 minutes, which can't be turned off on Free. (Older pages say 0.5 GB / 50 CU-hours; neon.com shows the newer limits) | ✅ Preview | [F](https://neon.com/pricing) |
| **Cloudflare R2** (media) | 10 GB-month storage, 1 million Class A and 10 million Class B operations a month free, egress free | ✅ Preview and production | [F](https://developers.cloudflare.com/r2/pricing/) |
| **Vercel Hobby** | Commercial use includes any deployment for the financial gain of anyone involved, "including a paid employee or consultant writing the code". This covers a paid client project, even its test copy | ❌ Licence | [F](https://vercel.com/docs/limits/fair-use-guidelines) |
| **Oracle Cloud Always Free** (VM) | Idle instances are reclaimed (95th-percentile CPU under 20% over 7 days, which a 5-requests-a-week shop meets). The Ampere allowance was reportedly cut from 4 OCPU / 24 GB to 2 / 12 in 2026, while the official page still shows the old figure (**U**). The free Autonomous DB is Oracle Database, which Payload can't use | ⚠️ Possible preview; not production | [F](https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm), [F](https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/) |
| **Render Free** | The web service sleeps after 15 minutes and takes about 1 minute to wake. Free Postgres expires after 30 days, then is deleted after a 14-day grace period; no backups | ❌ | [F](https://render.com/docs/free) |
| **Koyeb Free** | One web service with 512 MB and 0.1 vCPU; free Postgres limited to 5 or 50 active hours a month (the sources conflict) | ❌ Too weak | [F](https://koyeb.com/pricing) |
| **GitHub Pages** | Static files only: no `/admin`, no Server Action, no uploads; the static export was removed in ADR-006 | ❌ | J |

### 8.3 Scoring for the preview (J)

Criteria and weights: cost 30%, fit for Payload 25%, licence and free-tier terms 20%, developer maintenance 15%, closeness to production (the same Docker image) 10%. Scores are 1–5, and the total is out of 5.

| Option | Cost | Fit | Terms | Maint. | Close to prod | **Total** |
|---|---|---|---|---|---|---|
| **Cloud Run + Neon Free + R2** | 5 | 4 | 5 | 4 | 4 | **4.50** |
| Oracle Always Free VM (Docker Compose) | 5 | 5 | 3 | 2 | 5 | 4.15 |
| Netlify Free + Neon + R2 | 5 | 3 | 4 | 4 | 2 | 3.85 |
| Render Free (web) + Neon | 5 | 2 | 4 | 4 | 3 | 3.70 |
| Vercel Hobby + Neon + R2 | 5 | 4 | 1 | 5 | 2 | 3.65 |
| Koyeb Free | 5 | 1 | 4 | 4 | 3 | 3.45 |

### 8.4 Production re-scored (J)

These are the §6 criteria and weights. One change: **fit** now also counts whether the host runs the same Docker image as the preview (the build-once flow of plan decision 6), and shared cPanel hosting can't. Rows not shown keep their §6 scores.

| Option | Maint. | Fit | Cost | Local | Ease | **Total** | Change from §6 |
|---|---|---|---|---|---|---|---|
| **I. Metoda VPS 2** | 2 | 5 | 4 | 5 | 4 | **3.80** | none |
| B. BeoHosting STANDARD | 3 | 2 | 4.5 | 5 | 5 | 3.55 | same reasons as A |
| A. Unlimited.rs OPTIMUM+ | 3 | 2 | 4 | 5 | 5 | 3.45 | maint 4→3 and fit 3→2: no Docker, so a second deploy method; Passenger idle stops (§5) |
| H. Vercel Pro + Neon + R2 | 5 | 4 | 2 | 1 | 3 | 3.35 | fit 5→4: Vercel builds its own artefact, not the image |
| L. Cloud Run + Neon + R2, free, in the client's accounts | 4 | 3 | 5 | 1 | 2 | 3.30 | new: cold starts on both app and database, no SLA, three accounts with cards |

### 8.5 Decision (developer, 2026-12-24; recorded in plan.md §1.2 decision 6)

- **Preview:** Cloud Run + Neon Free + R2, at $0, on temporary developer-owned accounts.
- **Production:** Metoda VPS 2, 1,990 RSD/month incl. VAT (yearly: 11 months paid), with Docker Compose (app, Postgres, Caddy), media on R2 and daily off-host backups. It still needs the client's written approval (NFR-027). The developer maintains the server.
- **How:** one image per commit, promoted from preview to production. Only runtime variables differ ([test-and-production-deploy.md](test-and-production-deploy.md)).

Choose differently when:

- **The client refuses the VPS cost:** run production on Cloud Run + Neon + R2 in the client's own accounts (L). Accept a slow first request after idle, or pay for Neon to stay awake.
- **The developer doesn't want to maintain a server and the client accepts about $20–25 a month:** use Vercel Pro (H). Record the deviation from the one-image flow.
- **The H1, H2p or H5 checks fail on Metoda in Phase 11b:** use AdriaHost VPS S, or Hetzner CX23 if it is available again. It's the same compose stack, so there's no code change.
- **Free-tier terms change for the preview:** move the preview to a second compose stack on the VPS.

### 8.6 Unknowns to close (in plan Phase 7b)

- Cloud Run's request-size limit for 10 MB uploads (H1), and which `X-Forwarded-For` entry holds the client IP behind the Cloud Run front end (H5).
- Whether Cloud Run can pull from GHCR directly, or Artifact Registry must hold the image.
- Whether Neon's IP allow-list is a paid feature (NFR-046), and the price tier of the chosen EU region.
- Requirements C-04 asks for an EU region, but Metoda is in Serbia. The requirements need an update (logged in plan.md §10, v0.10).
