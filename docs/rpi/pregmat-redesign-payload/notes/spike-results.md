# Phase 0 — spike results

Branch `spike/platform` (throwaway). Started 2026-12-09. Each spike lists the **expected result written before the run**, then the **result**.

## Environment

| Item | Value |
|---|---|
| Node | 24.22.3 (switched with nvm-windows from 24.13.0; Payload 3.94.2 `engines` needs `^24.22.3`) |
| npm | 11.19.1 |
| Docker | Docker Desktop 27.4.0, Compose v2.31.0 (the plan prefers Rancher Desktop; Docker Desktop is the allowed alternative, §1.2 decision 2) |
| Postgres | `postgres:17-alpine` → 17.12, host port **5433** (deviation: a Windows-service Postgres owns 5432) |
| Mailpit | `axllent/mailpit`, SMTP 1025, UI 8025 |

## Expected results (written before running)

| Spike | Expected |
|---|---|
| S1 | `npm install` of next 16.5.x, react 19.x, payload packages at 3.94.2 and sharp gives no ERESOLVE; `npm ls` shows one Payload version. |
| S2 | `/` renders with Tailwind, `/admin` renders with no site CSS; `rsLatin` admin language exists; locale `sr-Latn` is accepted with `fallback: true`; a localized field round-trips; the locale selector is hidden with one locale (unsure). |
| S3 | `next build` passes with `DATABASE_URI` unset; the standalone Docker image serves `/` and `/admin` with 200. |
| S4 | Raw `INSERT … ON CONFLICT … RETURNING` works on the transaction's Drizzle instance (unsure); unique violation is identifiable; `after()` sends mail to Mailpit. |
| S5 | Anonymous requests to restricted endpoints return 401/403 or empty data; GraphQL is disabled (404). |
| S6 | `Intl.Collator('sr-Latn')` orders č, ć, đ, š, ž correctly; lj, nj, dž are probably **not** single letters (unsure). |
| S7 | ESLint 9 flat config with `eslint-config-next` 16, Vitest, Playwright (3 browsers), `read-excel-file` and `sharp` all run on Node 24. |
| S8 | A custom field component with a confirmation dialog and a list cell are feasible within 2 h. |
| S9 | A nonce CSP works on the site; the admin needs `'unsafe-inline'` for styles at least; Payload cookies are HttpOnly and SameSite. |
| S10 | Upload checks the declared MIME type only; `pasteURL` can be switched off; no built-in TOTP; login error is the same for unknown email and wrong password. |

## Results (all ten spikes ran, 2026-12-09)

### S1 Version matrix: PASS
`npm install` gave no ERESOLVE and `npm ls` shows no `invalid` or `missing`. Pinned: next 16.5.1, react and react-dom 19.3.1, payload and every `@payloadcms/*` package 3.94.2 (peer `next >=16.4.5 <17`; Payload engines `^24.22.3`), sharp 0.35.6, nodemailer, graphql. Removed vaul, next-themes, react-day-picker (and their shadcn wrappers `calendar.tsx` and `drawer.tsx`; `sonner.tsx` no longer uses `useTheme`). Still on `@types/react` 18 and `eslint-config-next` 15: to be moved to 19 and 16 in Phase 1a. npm 11.19 now prints "install-scripts" warnings (postinstall scripts blocked until approved): check that sharp and esbuild still work (S7). Registry downloads were very slow on this machine (the install took about 25 minutes).

### S6 Collation: PASS (`localeCompare` is enough)
`Intl.Collator('sr-Latn')` on Node 24.22.3 orders `c č ć d dž đ lj nj s š z ž` correctly. **lj and nj sort as single letters** (`lupa` < `ljuska`, `nož` < `njiva`, `najlon` < `njiva`). dž cannot be told apart from d+ž with any word, so no pin is needed. Caveat: the contraction also applies mid-word, so a foreign word such as "injekcija" is ordered as if it held the letter nj. Phase 3's Vitest case pins `lupa` < `ljuska` and `nož` < `njiva`. Script: `spike/s6-collation.mjs`.

### S2 Two root layouts: PASS (the locale selector is NOT hidden: fallback below)
`app/(site)` and `app/(payload)` with no `app/layout.tsx`. `GET /` returns 200 with `<html lang="sr-Latn">` and only the site stylesheet. `GET /admin` returns 200 with `<html lang="rsLatin">`, the title "Kontrolni panel - Payload", Serbian Latin texts ("Kreiraj prvog korisnika"), and only Payload's own CSS (no site CSS). **`rsLatin` exists and is complete** in `@payloadcms/translations` 3.94.2 (`rs` is the Cyrillic one). Locale `sr-Latn` is accepted with `fallback: true`: a product created with `locale=sr-Latn` and non-ASCII text (`pločice ćošak đ š ž`) reads back unchanged, also with `locale=en` (fallback), and `locale=all` returns `{"name":{"sr-Latn":…}}`. Findings: (1) **The language key must be `"rs-latin"`**: `i18n: { supportedLanguages: { "rs-latin": rsLatin }, fallbackLanguage: "rs-latin" }` (the `rsLatin` import name is not the key; `next build` fails type-checking with the other spelling, and `next dev` does not notice). The admin `<html lang>` is then `rs-latin`. (1b) **The locale selector is shown** in the admin with one locale (`.localizer` is present on the product list): fallback is a CSS rule `.localizer { display: none }` in the admin stylesheet (Phase 7), or leave it. (2) `curl -d` from Git Bash on Windows mangles diacritics; use a UTF-8 file with `--data-binary @file` in scripts. (3) Turbopack rejects the Google Fonts `@import` that sits after the Tailwind rules in `styles/globals.css`; the spike moved it to the first line, Phase 2 replaces it with `next/font`. (4) Next 16 generates an `AGENTS.md` in the repo root on first `next dev`; decide in Phase 1a whether to keep it or set `agentRules: false`. (5) With `push: true`, the first `/admin` request took 67 s (schema push plus compile); expect slow first requests in dev.

### S4 Order smoke test: PASS (route `app/(site)/spike/s4/route.ts`)
- Raw `INSERT … ON CONFLICT (year) DO UPDATE … RETURNING last` works on the transaction's Drizzle instance: `payload.db.sessions[txId].db.execute(sql\`…\`)`, with `sql` imported from `@payloadcms/db-postgres/drizzle` (drizzle-orm is not hoisted, so import it only through that path). Two upserts in one transaction returned 1 and 2. **`last` comes back as a string** (`"1"`): wrap in `Number()`. The ADR-003 fallback is not needed.
- `payload.create({ req: { transactionID }, overrideAccess: true })` joins the same transaction; commit and rollback work with the id from `beginTransaction()`.
- A duplicate `submissionId` throws a `ValidationError` (`data.errors[0].path === "submissionId"`, message "Vrednost mora biti jedinstvena."), identifiable by `name` and `path`. The transaction **stays usable** after it (a following `count` in the same transaction worked), so Payload checks uniqueness itself before the insert. Still, treat a concurrent duplicate (a race between two inserts) as a possible raw `23505`: the code in `handleUpsertError` also converts that into the same `ValidationError`.
- `after()` ran after the response and nodemailer delivered the message to Mailpit (`Spike order 2026-2`, checked through `http://localhost:8025/api/v1/messages`).

### S5 REST probe: PASS
Anonymous requests with explicit access rules: `/api/products?where[status][equals]=nacrt` and `where[sku][equals]=DRAFT-1` return 0 docs, `/api/products/<draft id>` returns 404, the list shows only published products; the admin sees 3. `/api/orders`, `/api/users`, `/api/order_counters`, `/api/payload-preferences` return 403; `/api/graphql` (GET and POST) and `/api/graphql-playground` return 404 with `graphQL: { disable: true }`. `/api/media` list is public by design. Anonymous `POST /api/orders` returns 403 and so does an admin POST (create is closed). Notes for Phase 7: `/api/users/me` returns `{"user":null}` and `/api/access` returns the permission map to anonymous callers (no data, but it shows collection and field names); an unknown `locale=en` is accepted without an error. Check in Phase 7 that `/api/access` is acceptable (NFR-011).

### S10 Upload and login hardening: PASS (read from the installed 3.94.2 code plus one live test; no upload test run yet)
- **Upload content check:** better than expected. `payload/dist/uploads/checkFileRestrictions.js` sniffs the real file content with `file-type` (`fileTypeFromBuffer` / `fileTypeFromFile`) and, with a `mimeTypes` allow-list on the collection (as in `Media`), rejects a file whose detected type is not allowed ("Invalid MIME type: …"). The own `beforeValidate` hook of ADR-008.6 is probably unnecessary; Phase 7.3 confirms it with a test that uploads a renamed `.exe` or text file as `.jpg`. Still open for 7.3: PDF content, SVG (not in the allow-list) and `limitInputPixels` for sharp.
- **URL upload:** `upload.pasteURL?: { allowList } | false` exists in the types; default is enabled. Set `pasteURL: false` on `Media`.
- **Second factor:** **no built-in TOTP** in Payload 3.94.2 (no match in `auth`, the login view or the UI views). Community plugins on npm (MIT; not yet vetted): `payload-totp` 3.0.7 (modified 2026-10-30, one maintainer, peer `payload ^3.88`), `@purposeinplay/payload-totp` 0.5.1 (modified 2026-09-07, encrypted secrets and backup codes, peers `next ^15 || ^16`, `payload ^3`, several maintainers). Custom auth `strategies` exist for the own-code fallback of ADR-008.9. Decision for Phase 7.4: vet `@purposeinplay/payload-totp` first (maintainer count, encryption, how login is wrapped, whether it works with `maxLoginAttempts`), and keep the own `totpSecret` plan as the fallback.
- **Phase 7.4 vetting (2026-12-23, both packages read from `npm pack` tarballs, not installed):** neither plugin fits NFR-055 and ADR-008.9 without patches. `payload-totp` 3.0.7 has Serbian Latin texts and reuses `maxLoginAttempts`/`lockTime`, but stores the secret in plain text, has no replay check, forces setup for all roles or none, and wraps every access rule so that anonymous users are refused (every public read would need an opt-out). `@purposeinplay/payload-totp` 0.5.1 encrypts secrets (AES-256-GCM), has backup codes and a replay check, but its admin screens are English-only, it forces setup for all roles or none, needs its own middleware and admin layout wiring, and leaves globals ungated. **Decision (D1–D5, approved 2026-12-23): the own-code fallback** (RFC 6238 on `node:crypto`, secret encrypted with a key derived from `PAYLOAD_SECRET`, set up from the command line, two-step login with "Potvrda prijave", fail-closed gate in `cms/access`). Weighted score: own build 82 %, `payload-totp` 56 %, `@purposeinplay/payload-totp` 53 %. See plan §10, Phase 7.4.
- **Login error:** wrong password for an existing user and an unknown email give the same status (401) and the same text ("Adresa e-pošte ili lozinka su neispravni.").
- **Account lock:** `maxLoginAttempts: 5` and `lockTime` are accepted in the config; the lock itself is tested in 7.3.

### S3 Build and container: PASS
`next build` (Turbopack) succeeds with `DATABASE_URI` unset (`.env.local` moved away). `output: 'standalone'` plus a three-stage `node:24-alpine` Dockerfile builds (`docker build -t pregmat-spike .`, `npm ci` inside the image took about 20 minutes on this network) and the container, started with `DATABASE_URI` pointing at `host.docker.internal:5433`, answers `GET /` and `GET /admin` with 200. The image was built before `proxy.ts` and the tooling packages were added, so rebuild it once in Phase 7b. **Finding:** without `dynamic`, `/` is prerendered as static (`○`); see S9. `global-not-found` was not tried (decision 2026-12-08). Next 16 wrote `AGENTS.md` into the repo root.

### S7 Tooling: PASS
- ESLint 9.32 flat config (`eslint.config.mjs`) with `eslint-config-next@16.5.1` (`eslint-config-next/core-web-vitals` and `/typescript` are flat-config arrays and import directly) runs through `npx eslint .`; it reports 8 errors and 7 warnings in existing code (for example `require()` in `tailwind.config.ts`), which Phase 1a fixes. `next lint` is not used.
- Vitest 5.1.2 runs on Node 24.22.3 (`tests/unit/collation.test.ts` passes, 1 test).
- Playwright 1.65.2: Chromium (headless shell 159), Firefox 159 and WebKit 27.2 downloaded and ran the same script (`spike/browser-spike.mjs`). Browser downloads took about 25 minutes. `@axe-core/playwright` is installed (not exercised yet).
- `read-excel-file` **9.3.25** (MIT) reads the client template. **API change:** the default call returns `[{ sheet, data }]` for all sheets; the older `{ sheet: 'name' }` option does not exist in this form. Phase 8 must use the new shape (`spike/s7-read-excel.mjs`).
- `sharp` 0.35.6 encodes WebP on Windows. npm 11.19 prints "install-scripts" warnings but nothing broke (sharp, esbuild and Playwright all work).

### S8 Admin components: PASS (all three browsers, about 40 minutes)
`cms/components/StatusField.tsx` (client component: `useField`, `useModal`, `ConfirmationModal` and `SelectInput` from `@payloadcms/ui`) shows a Serbian confirmation dialog ("Promena statusa") when the status select changes, and applies the new value only after "Da, promeni". `cms/components/StatusCell.tsx` (server component) renders `<span data-order-status="nova">` and a 3-line rule in `app/(payload)/custom.css` (`tr:has([data-order-status="nova"]) td { background: … }`) highlights the whole row (computed `rgb(255, 244, 214)`). Both work in Chromium, Firefox and WebKit. Component paths in the config are `"/cms/components/StatusField#StatusField"` and the import map is regenerated with `npx payload generate:importmap` (add it to the scripts, §2.5). The fallback of the plan is not needed. Not tested: a dialog for the "otkazana" transition with a reason, role-based transitions (Phase 10b).

### S9 Headers and CSP: PASS with findings (`proxy.ts` is the Next 16 name; it runs and sets headers on both groups)
- **A strict nonce CSP breaks every statically rendered page**: the production build prerendered `/` (`○ Static`), so its scripts had no nonce and Chromium blocked them all. With `export const dynamic = "force-dynamic"` in `app/(site)/layout.tsx` the route is `ƒ` and scripts load. ADR-004's "dynamic from the start" is therefore a **requirement, not a preference**: the site layout must carry `dynamic = 'force-dynamic'` (or every page must call `await connection()`). The plan's note for Phases 4 and 6 should say layout-level.
- **Site CSP that worked:** `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self' 'nonce-…'; style-src-attr 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` (+ `'unsafe-eval'` only in dev, + `upgrade-insecure-requests` only in production over HTTPS). Remaining console violations on the existing home page: the Google Maps `<iframe>` in the old footer (Phase 6 replaces it with a consent-gated map, `frame-src` only then) and 2 inline-style violations from JavaScript-created `<style>` (home HTML has no un-nonced `<style>`; probable source: sonner, unverified, Phase 2).
- **Admin CSP:** `style-src 'self' 'unsafe-inline'` is needed (two un-nonced inline `<style>` tags). **One inline `<script>` in the admin has no nonce** (the theme initialiser, `resolvedTheme = "light"`): Chromium stayed silent, but Firefox and WebKit block it (login still works; the theme falls back). Options for 7.3: add its `sha256-…` hash (it may differ by theme, so check), or give the admin group `script-src 'self' 'unsafe-inline'` without `strict-dynamic`. No other admin script or image was blocked in any of the three browsers.
- **Gravatar:** the admin loads the user's avatar from `www.gravatar.com` by default (a third-party request that the CSP blocked). Fix: `admin: { avatar: "default" }` (done in the spike; it removed all admin violations).
- **WebKit and `upgrade-insecure-requests`:** over plain `http://localhost` WebKit upgrades every sub-request to HTTPS and the page does not load. The directive is therefore emitted only when `APP_ENV` is not `local` (the matrix already has `APP_ENV=local`).
- **Cookies:** login sets `payload-token; HttpOnly=true; SameSite=Lax` and **no `Secure` flag** (also with `next start`, over HTTP). Set `auth: { cookies: { secure: true, sameSite: "Lax" } }` on `users` in production (not on `APP_ENV=local`).
- **`csrf`:** `extractJWT.js` accepts the cookie from any `Origin` when `csrf` is an empty list. Set `csrf: [SITE_URL]` (and `cors` to the same). With a list, a request without `Origin` is accepted only when `Sec-Fetch-Site` is `same-origin`, `same-site` or `none`.
- Not done in the spike (7.3): `HSTS`, `CSP_MODE=report-only` with a report endpoint, the nonce-less `matcher` list, and body-size limits.

## Go / no-go

**GO.** Payload 3.94.2 runs on Next 16.5.1, React 19.3.1 and Node 24.22.3 with two root layouts, Postgres 17, nodemailer, localisation and custom admin components, in three browsers. No fallback to Next 15 is needed. The findings that change later phases are listed in the plan's §10 (Phase 0 entry).

