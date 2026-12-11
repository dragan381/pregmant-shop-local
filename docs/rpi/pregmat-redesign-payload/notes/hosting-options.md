# Hosting options for PREGMAT (Next.js 15 + Payload v3 + Postgres)

Researched 2026-12-10, mostly from official pricing pages. Prices change often, so recheck before the client pays.
Feeds open question Q-02 (monthly budget) and section 7 of the client document.

**Scope.** About 150 products with 2 images each and about 5 requests a week. The app needs a **persistent Node.js process (20.9+)** and **PostgreSQL** (`@payloadcms/db-postgres` in `payload.config.ts`).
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

## 7. Recommendation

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
