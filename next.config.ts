import type { NextConfig } from "next";

// Standard Node.js server build (ADR-006). `output: "standalone"` arrives with the Dockerfile in Phase 7b.
// Security headers are set per request in `proxy.ts` (Phase 7.3, ADR-008.3), not here.
const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
