import { z } from "zod";

/**
 * The app's single entry to Zod. `jitless` stops Zod 4 from probing `new Function("")` to decide on
 * its compiled fast path: under the strict CSP (no 'unsafe-eval', NFR-038) the probe is blocked and
 * reported as a `securitypolicyviolation`, even though Zod swallows the error (Phase 7.3). The
 * schemas here are small, so the interpreted path costs nothing noticeable.
 */
z.config({ jitless: true });

export { z };
