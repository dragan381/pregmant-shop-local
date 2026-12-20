import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

// Standard Node.js server build (ADR-006). `output: "standalone"` arrives with the Dockerfile in Phase 7b.
// Security headers are set per request in `proxy.ts` (Phase 7.3, ADR-008.3), not here.
// `withPayload` adds what the embedded Payload admin and API need (Phase 7.1).
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Without this, withPayload adds "X-Powered-By: Next.js, Payload" (needless fingerprinting).
  poweredByHeader: false,
};

export default withPayload(nextConfig);
