import type { MetadataRoute } from "next";
import { getServerEnv } from "@/lib/env";
import { isProtectionActive } from "@/lib/security/prelaunch";

// Read per request: a prerendered file would bake in the build environment (plan Phase 7b).
// Next serves metadata files only from the root of `app/`, not from a route group such as `(site)`.
export const dynamic = "force-dynamic";

/**
 * `/robots.txt`, readable without credentials (FR-143). While the pre-launch protection is on it
 * disallows everything; otherwise it blocks no public page (FR-103). Phase 9 adds the sitemap line.
 */
export default function robots(): MetadataRoute.Robots {
  if (isProtectionActive(getServerEnv())) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return { rules: { userAgent: "*", allow: "/" } };
}
