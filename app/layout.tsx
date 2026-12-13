import type { ReactNode } from "react";
import SiteProviders from "@/components/SiteProviders";
import "@/styles/globals.css";

// Every page renders per request (ADR-004); a nonce CSP (Phase 7.3) breaks prerendered pages (spike S9).
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <SiteProviders>{children}</SiteProviders>
      </body>
    </html>
  );
}
