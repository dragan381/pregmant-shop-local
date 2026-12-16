import type { ReactNode } from "react";
import { Roboto } from "next/font/google";
import SiteProviders from "@/components/SiteProviders";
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

/** Root layout of the shop (ADR-002); the Payload admin gets its own root layout in Phase 7. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="sr-Latn" className={roboto.variable}>
      <body suppressHydrationWarning>
        <SiteProviders>{children}</SiteProviders>
      </body>
    </html>
  );
}
