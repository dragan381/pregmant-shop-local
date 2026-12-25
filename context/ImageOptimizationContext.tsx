"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Whether `next/image` may use Next's optimizer on this request (Phase 7b, decision A of
 * 2026-12-25). On a closed pre-launch environment the optimizer fetches the source image with an
 * empty header set, so the Basic credentials never reach proxy.ts and every image answers 401.
 * The site layout decides per request from `isProtectionActive()` (a build-time `images` setting
 * would break the build-once image), and `SiteImage` then lets the browser load the file itself,
 * with the credentials it already holds. Open sites keep the optimizer.
 */
const ImageOptimizationContext = createContext<boolean>(false);

export function ImageOptimizationProvider({ unoptimized, children }: { unoptimized: boolean; children: ReactNode }) {
  return <ImageOptimizationContext.Provider value={unoptimized}>{children}</ImageOptimizationContext.Provider>;
}

export function useImagesUnoptimized(): boolean {
  return useContext(ImageOptimizationContext);
}
