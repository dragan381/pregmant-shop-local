import { safeBannerHref } from "@/lib/settings/banner";

/**
 * A link inside page text as a safe `href` (NFR-037 link-scheme allow-list): a site path, an
 * http(s) address, or a `mailto:` or `tel:` link. Anything else gives null and the text is shown
 * without a link. Phase 9's rich-text serializer uses the same rule.
 */
export function safePageHref(href: string): string | null {
  const trimmed = href.trim();
  const contact = /^(mailto|tel):(.+)$/i.exec(trimmed);
  if (contact !== null) {
    const target = contact[2];
    if (/[\u0000-\u001F\u007F\s<>"']/.test(target)) return null;
    return `${contact[1].toLowerCase()}:${target}`;
  }
  return safeBannerHref(trimmed);
}

/** An external link opens in the same tab but sends no referrer and no `window.opener`. */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
