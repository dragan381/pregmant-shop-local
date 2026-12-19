import "server-only";
import { cache } from "react";
import { placeholderPages } from "@/data/placeholder/pages";
import type { InfoPage, InfoPageSlug } from "@/lib/pages/types";

/**
 * The only way the UI gets an info or legal page (FR-066, FR-067). Until the Phase 9 data swap it
 * reads the placeholder drafts; afterwards the Payload `pages` collection (title and body edited
 * by the Editor, FR-099). Null when the page does not exist, so the route answers 404. `cache`
 * shares one read between `generateMetadata` and the page (ADR-004).
 */
export const getInfoPage = cache(async (slug: InfoPageSlug): Promise<InfoPage | null> => placeholderPages[slug] ?? null);
