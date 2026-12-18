import "server-only";
import { cache } from "react";
import { placeholderBanner } from "@/data/placeholder/banner";
import { placeholderSettings } from "@/data/placeholder/settings";
import { isBannerVisible } from "@/lib/settings/banner";
import type { PromoBanner, SiteSettings } from "@/lib/settings/types";

/**
 * The only way the UI gets the site settings (FR-097). Until the Phase 9 data swap it reads the
 * placeholder settings; afterwards the Payload global `siteSettings`. `cache` de-duplicates the read
 * within one request (header, footer and page all ask for it; ADR-004). Call from the server only.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => placeholderSettings);

/**
 * The promo banner when it is visible at `now` (BR-010), else null, so the page renders nothing
 * (FR-059). Pages are dynamic, so the end date is checked on every request (ADR-004). Phase 9 reads
 * the Payload global `promoBanner`.
 */
export async function getActiveBanner(now: Date): Promise<PromoBanner | null> {
  const banner: PromoBanner | null = placeholderBanner;
  return isBannerVisible(banner, now) ? banner : null;
}
