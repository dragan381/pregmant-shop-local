import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Roboto } from "next/font/google";
import { notFound } from "next/navigation";
import SiteProviders from "@/components/SiteProviders";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import TrustBar from "@/components/layout/TrustBar";
import { getServerEnv, siteUrl } from "@/lib/env";
import { isProtectionActive } from "@/lib/security/prelaunch";
import { currentRequestHasPrelaunchAccess } from "@/lib/security/prelaunchGuards";
import { buildRobots } from "@/lib/seo/robots";
import { getSiteSettings } from "@/services/settingsService";
import "@/styles/globals.css";

// Every page renders per request (ADR-004); a nonce CSP (Phase 7.3) breaks prerendered pages (spike S9).
export const dynamic = "force-dynamic";

// next/font downloads the font at build time and serves it from this site, so visitors make no
// request to Google (NFR-013). latin-ext carries č, ć, đ, š and ž.
const roboto = Roboto({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-roboto",
});

/**
 * `metadataBase` turns the relative canonical links of the pages into absolute ones (FR-102);
 * every page title ends in "| PREGMAT".
 */
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: "PREGMAT", template: "%s | PREGMAT" },
    // FR-142: one `noindex, nofollow` for every page while the pre-launch protection is on.
    robots: buildRobots(),
  };
}

/**
 * Root layout of the shop (ADR-002); the Payload admin gets its own root layout in Phase 7.
 * Every page shares the shell: sticky header, trust bar, page content and footer.
 */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  // Defence in depth behind proxy.ts (ADR-008.4): no shop content without the pre-launch credentials.
  if (!(await currentRequestHasPrelaunchAccess())) notFound();
  const settings = await getSiteSettings();
  return (
    <html lang="sr-Latn" className={roboto.variable}>
      <body suppressHydrationWarning>
        {/* Next's optimizer cannot pass the pre-launch credentials on (Phase 7b decision A). */}
        <SiteProviders imagesUnoptimized={isProtectionActive(getServerEnv())}>
          <a
            href="#sadrzaj"
            className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-3 focus:text-foreground focus:ring-2 focus:ring-ring"
          >
            Preskoči na sadržaj
          </a>
          <SiteHeader />
          <TrustBar items={settings.trustBar} />
          <main id="sadrzaj" tabIndex={-1} className="focus:outline-none">
            {children}
          </main>
          <SiteFooter />
        </SiteProviders>
      </body>
    </html>
  );
}
