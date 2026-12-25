import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

// Node.js server build (ADR-006). `output: "standalone"` (Phase 7b) gives the Docker image its minimal
// `server.js`; `next start` still serves the same build locally and in CI (with a warning).
// Security headers are set per request in `proxy.ts` (Phase 7.3, ADR-008.3), not here. The global
// Server Action body limit stays at Next's default of 1 MB (ADR-008.5); proxy.ts limits the shop's
// actions to 100 KB.
// `withPayload` adds what the embedded Payload admin and API need (Phase 7.1).
const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  // Without this, withPayload adds "X-Powered-By: Next.js, Payload" (needless fingerprinting).
  poweredByHeader: false,
  experimental: {
    // With proxy.ts, Next buffers request bodies for it and silently cuts them at 10 MB by default,
    // which would break the 10 MB uploads of FR-079 (multipart adds overhead). Phase 7.3 D7.
    proxyClientMaxBodySize: "12mb",
  },
};

export default withPayload(nextConfig);
