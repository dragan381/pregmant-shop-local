import "server-only";
import { cache } from "react";
import { placeholderSettings } from "@/data/placeholder/settings";
import type { SiteSettings } from "@/lib/settings/types";

/**
 * The only way the UI gets the site settings (FR-097). Until the Phase 9 data swap it reads the
 * placeholder settings; afterwards the Payload global `siteSettings`. `cache` de-duplicates the read
 * within one request (header, footer and page all ask for it; ADR-004). Call from the server only.
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => placeholderSettings);
