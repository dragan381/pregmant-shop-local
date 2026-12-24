# Test and production deploys from one codebase

Written 2026-12-24 from a chat answer. It is input for the Phase 7b host decision and is **applied in [plan.md](../plan.md) v0.10** (§1.2 decision 6, Phases 7b and 11b).
Scenario: test (preview) on **Cloud Run + Neon Free + Cloudflare R2**, production on **Metoda VPS 2 (Serbia)**.

Labels: **F** fact with source, **J** judgement, **U** unknown.

## Short answer

**No, moving from test to production should need no code changes**, and the repo is already mostly set up for this. One improvement on "build for dev, build for prod": build the image **once** and deploy that **same image** to both places. Only the runtime environment variables differ.

- `APP_ENV=preview` or `APP_ENV=production` is the "one variable" that switches behaviour (pre-launch protection, `noindex`, stricter checks).
- Each environment still needs its own values (database URL, bucket, SMTP, secrets). These are **configuration stored on the host** (Cloud Run secrets, a `.env` file on the VPS), not code.

---

## Why one image, not two builds

| | Two builds (`build:test`, `build:prod`) | One image, configured at runtime |
|---|---|---|
| What reaches production | A different artefact from the one you tested | **Exactly what the client tested** |
| Next.js `NEXT_PUBLIC_*` | Baked in at build time | Not used |
| Secrets | Can leak into the build | Never in the build (`npm run check:build-secrets` already checks) |
| Rollback | Rebuild an old commit | Redeploy the previous image tag |

### Evidence from the repo that this already works

| What | Where | Why it matters |
|---|---|---|
| No `NEXT_PUBLIC_*` variables anywhere | grep of the code | Nothing environment-specific is baked into the JS bundle |
| Payload reads `process.env` when the server starts | `payload.config.ts:21` | DB, S3, SMTP and `SITE_URL` come from the runtime environment |
| Storage switch: S3 when `S3_BUCKET` is set, local disk otherwise | `payload.config.ts` (s3Storage `enabled`) | R2 is configuration, not code |
| Email: SMTP when `SMTP_HOST` is set | `payload.config.ts` (nodemailerAdapter) | Changing provider means changing variables only (ADR-007) |
| Rules per environment (`local`, `ci`, `preview`, `production`); refuses to start on wrong config | `lib/env.ts:17`, `lib/env.ts:77-108` | Fails closed: a forgotten variable stops startup instead of running insecurely |
| Security headers and CSP set per request | `proxy.ts`, ADR-008.3 | Not fixed at build time |
| Site layout is `force-dynamic` | `app/(site)/layout.tsx` | No pages prerendered with test values |

---

## What differs between test and production: variables only

| Variable | Test (Cloud Run + Neon + R2) | Production (Metoda VPS 2) |
|---|---|---|
| `APP_ENV` | `preview` (protection is always on) | `production` |
| `SITE_URL` | `https://pregmat-preview-xxxx.run.app` | `https://pregmat.rs` (client's domain) |
| `DATABASE_URI` | Neon **pooled** URL with `sslmode=require` | `postgres://app:…@db:5432/pregmat` (Postgres container on the VPS) |
| `DATABASE_URI_MIGRATE` | Neon **direct** URL (no pooler) | Same server, migrator role |
| `S3_*` | R2 bucket `pregmat-preview` | **R2 bucket `pregmat-prod` (recommended, J)**, or leave unset for local disk |
| `SMTP_*`, `EMAIL_FROM` | Test inbox or the provider's sandbox | Resend/Brevo/Postmark on the client's domain with SPF, DKIM and DMARC |
| `PAYLOAD_SECRET`, `IP_HASH_SECRET`, `CRON_SECRET` | Its own values | **Different** values (never shared) |
| `PRELAUNCH_*` | Set | Set until go-live, then `PRELAUNCH_PROTECTION=off` |
| `HSTS_ENABLED`, `CSP_MODE` | unset, `report-only` | `1` after TLS is verified, `enforce` |
| `TRUSTED_IP_HEADER` | see the risk below | `x-forwarded-for` or `x-real-ip` from Caddy |

**Why R2 in production too (J):** the VPS then holds no files at all, only Postgres. Backups are smaller, moving to another server is easy, and the config is identical to the test you ran. If you prefer local disk instead, leave `S3_BUCKET` unset and add a Docker volume. Still no code change, but the volume must go into the backups.

---

## What differs but is host setup, not code

| Topic | Cloud Run (test) | Metoda VPS (production) |
|---|---|---|
| HTTPS | Automatic on `*.run.app` | Caddy in `docker-compose.prod.yml` (automatic Let's Encrypt) |
| Port | Cloud Run sets `PORT=8080`; the standalone `server.js` reads `PORT` and `HOSTNAME` (set `HOSTNAME=0.0.0.0` in the Dockerfile) **(J, check in 7b)** | Compose maps the port behind Caddy |
| `after()` (order email) | Turn on "instance-based billing" (CPU always on), or the email may stall **(J)** | Not an issue (the process runs all the time) |
| Cron (jobs endpoint) | Cloud Scheduler | System cron or a small container |
| Migrations | GitHub Actions step against Neon before the deploy | `docker compose run` or a CI step over SSH before switching |
| Backups | Not critical (test data) | **Required:** Metoda has no backups, so add a nightly `pg_dump` off the server (to R2) |
| Scaling | Set max instances to 1–2 (cost, database connections) | One process |

---

## Risks that *could* force a code change

| Risk | Why | What to do | Label |
|---|---|---|---|
| **Client IP on Cloud Run** | `lib/security/clientKey.ts:19` takes the **last** `X-Forwarded-For` entry. That is right behind Caddy. If on Cloud Run the last entry is a Google IP, every visitor gets the same rate-limit key, and one attacker could lock everyone out of the admin login. | Check in 7b by logging the header once. If it's wrong, add a small configurable option (e.g. `TRUSTED_PROXY_HOPS`). That is a one-off change that then works in both places. | **U** |
| Migrations in the standalone image | The `standalone` build includes only the files the app needs, so the Payload CLI and `migrations/` may be missing from the image | Run migrations from CI (full `node_modules`) with `DATABASE_URI_MIGRATE`, as the plan already says | J |
| Someone adds `NEXT_PUBLIC_*` later | It would be baked into the build | A rule: no `NEXT_PUBLIC_` for environment-specific values (could be a check in CI) | J |
| A page prerendered at build time | It would bake in test values | Keep `force-dynamic` / `connection()` (already planned for `robots.ts` and `sitemap.ts`) | F (plan 7b) |
| Writing to local disk | The Cloud Run filesystem is temporary | Media already goes to R2; don't add other file writes | J |
| Host-specific packages | `@payloadcms/db-vercel-postgres`, `storage-vercel-blob`, Google SDKs would tie the code to one host | Don't use them; stay on `db-postgres` + `storage-s3` | J |

Login limits use Payload's database (`cms/hooks/loginLimit.ts`), not memory, so they work across several Cloud Run instances.

---

## How the deploy flow would look

```
push to main
   │
   ├─ checks (lint, typecheck, test, e2e)             ← exists today
   │
   ├─ build image ONCE → tag pregmat:<git-sha> → registry
   │
   ├─ deploy-preview (automatic)
   │     migrate (Neon) → Cloud Run deploy pregmat:<sha>  (APP_ENV=preview)
   │
   └─ deploy-production (manual button in GitHub Actions)
         migrate (VPS DB) → ssh: docker compose pull pregmat:<sha> && up -d   (APP_ENV=production)
```

Production always gets an image that has **already passed on the test environment**. Rollback means deploying the previous `<sha>`. Which registry serves both Cloud Run and the VPS (Artifact Registry or GHCR) is decided in 7b **(U)**.

---

## What would change in the docs later (not now)

- Plan Phase 7b names "Vercel Pro + Neon + R2 or a VPS with Docker". It would need to say: preview on Cloud Run + Neon + R2, production on Metoda VPS + Docker, with the "build once, promote" flow.
- [hosting-options.md](hosting-options.md): the recommendation and the 100-product scope.
- New runbooks: `docs/runbooks/cloud-run.md` (preview) and `docs/runbooks/vps.md` (production).

To apply: `/rpi:iterate docs/rpi/pregmat-redesign-payload/plan.md <feedback>`.
