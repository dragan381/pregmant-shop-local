"use client";

import { useEffect } from "react";

/**
 * Keeps `--header-height` equal to the real height of the sticky header, so `scroll-padding-top`
 * never lets the header cover a focused field or an anchor target (WCAG 2.4.11), whatever the width
 * or the wrapping. The CSS default covers the first paint.
 */
export default function HeaderHeightSync({ targetId }: { targetId: string }) {
  useEffect(() => {
    const header = document.getElementById(targetId);
    if (!header) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--header-height", `${Math.ceil(header.getBoundingClientRect().height)}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, [targetId]);
  return null;
}
