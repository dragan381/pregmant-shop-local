import { belgradeToday } from "@/lib/time/belgrade";
import type { PromoBanner } from "./types";

/**
 * BR-010 and FR-059: shown only while active and its end date is empty or not before today in
 * Belgrade (NFR-033), so a banner ending "2027-01-31" is still shown all that day. A banner
 * without a title is never shown, so the page never has an empty box.
 */
export function isBannerVisible(banner: PromoBanner | null, now: Date): banner is PromoBanner {
  if (banner === null || !banner.active || banner.title.trim() === "") return false;
  return banner.endDate === null || banner.endDate >= belgradeToday(now);
}

/**
 * The banner link as a safe `href`: a site path or an http(s) address (NFR-037 link rule).
 * Anything else, such as `javascript:`, a protocol-relative `//host` or a value with whitespace or
 * control characters inside, gives null (no link).
 */
export function safeBannerHref(link: string): string | null {
  const trimmed = link.trim();
  // Browsers drop tabs and newlines inside a URL, so "/\t/evil.example" would become "//evil.example".
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) return trimmed;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
