# Lighthouse, Phase 6 (2026-12-19)

NFR-001, NFR-002, NFR-018, NFR-031 (all Should) and the Lighthouse half of NFR-015.

**Setup:** local production build (`npm run build`, `next start --port 3100`) on the developer's
Windows laptop; Lighthouse 12 through `npx` (not a project dependency) with Playwright's Chromium 159,
mobile form factor, simulated throttling (Moto G class, slow 4G), headless. The code reviewer agent was
running at the same time, so CPU-bound numbers (TBT, LCP) are probably somewhat pessimistic. Raw JSON
reports were kept outside the repo (scratchpad).

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home `/` | 55 | 100 | 100 | 100 | 5,2 s | 0 | 1.470 ms |
| Category `/kategorije/izolacija` (24 products) | 57 | 100 | 100 | 100 | 4,4 s | 0 | 1.900 ms |
| Product `/proizvodi/portland-cement-25-kg` | 55 | 100 | 100 | 100 | 4,5 s | 0 | 2.650 ms |
| **Target** | ≥ 85 | ≥ 95 | — | ≥ 95 | ≤ 2,5 s | ≤ 0,1 | — |

**Met:** Accessibility, SEO (NFR-018), CLS (NFR-031) on all three pages.
**Not met:** Performance (NFR-001) and LCP (NFR-002). Both are Should, outside the go-live gate.

## Findings (Lighthouse diagnostics)

- **Main-thread JavaScript dominates:** JS boot-up about 2,1–2,4 s and main-thread work 4,7–5,5 s
  under the simulated 4× CPU slowdown; "unused JavaScript" about 55 KiB on each page. On the category
  page the LCP element is a text paragraph, so LCP waits for the main thread, not for an image.
- **Home LCP is a category tile image** (`next/image`, `loading="eager"`) that is not discovered early
  (`lcp-discovery-insight`): no `fetchpriority="high"` / preload.
- **Image delivery:** `uses-responsive-images` and `image-delivery-insight` flag the placeholder images
  in `public/images/` as larger than displayed (category page).

## Proposed follow-up (not done in Phase 6; needs a decision)

1. Re-measure on a quiet machine and on the Phase 7b preview host (the target environment of
   NFR-018 and the one that counts).
2. If still under 85: `fetchpriority="high"` on the home LCP image; check which client components ship
   to every page (cart drawer, sheets, sonner) and lazy-load the drawer and filter sheet; resize the
   placeholder images (real photos go through Payload's WebP sizes from Phase 7 anyway).
