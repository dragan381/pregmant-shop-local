/**
 * Pure helpers for the map on `/kontakt` (FR-068, NFR-013). The page links to Google Maps freely
 * (a link makes no request), but embeds the map only after the visitor activates "Prikaži mapu".
 */

const MAPS_SEARCH_URL = "https://www.google.com/maps/search/";

/** Google hosts a share link may point at: google.com, google.rs, … with a /maps path, or a short link. */
function isGoogleMapsLink(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  if (host === "maps.app.goo.gl") return true;
  if (host === "goo.gl") return url.pathname.startsWith("/maps");
  if (/^maps\.google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) return true;
  return /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host) && url.pathname.startsWith("/maps");
}

function parseHttpsUrl(value: string): URL | null {
  // Browsers drop tabs and newlines inside a URL; a value carrying them is refused, not repaired.
  if (value === "" || /[\u0000-\u001F\u007F\s]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/**
 * "Otvori u Google mapama": the Editor's share link when it is a Google Maps https link, else the
 * official Maps URLs search for the shop address (`/maps/search/?api=1&query=…`). Null when neither
 * is available, so the page shows no broken link.
 */
export function openInMapsHref(mapUrl: string, shopAddress: string): string | null {
  const shared = parseHttpsUrl(mapUrl.trim());
  if (shared !== null && isGoogleMapsLink(shared)) return shared.toString();
  const address = shopAddress.trim();
  if (address === "") return null;
  const params = new URLSearchParams({ api: "1", query: address });
  return `${MAPS_SEARCH_URL}?${params.toString()}`;
}

const HTML_ENTITIES: Record<string, string> = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&#x27;": "'" };

/**
 * The iframe address for the embedded map, from what the Editor pasted: Google's whole
 * `<iframe src="…">` code or only the address. Only `https://www.google.com/maps/embed?…` passes,
 * so a pasted snippet can never point the frame anywhere else. Null hides "Prikaži mapu".
 */
export function mapEmbedSrc(value: string): string | null {
  const trimmed = value.trim();
  const fromIframe = /^<iframe\b/i.test(trimmed) ? /\ssrc\s*=\s*(["'])(.*?)\1/i.exec(trimmed)?.[2] : trimmed;
  if (fromIframe === undefined) return null;
  const decoded = fromIframe.replace(/&(amp|quot|#39|#x27);/g, (entity) => HTML_ENTITIES[entity] ?? entity);
  const url = parseHttpsUrl(decoded);
  if (url === null || url.hostname !== "www.google.com" || url.pathname !== "/maps/embed" || url.search === "") {
    return null;
  }
  return url.toString();
}
