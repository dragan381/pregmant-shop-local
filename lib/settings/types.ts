/**
 * Site-wide settings the Editor maintains (FR-097). From Phase 9 they come from the Payload global
 * `siteSettings` with the same shape; until then from `data/placeholder/settings.ts`.
 * Pure types only (ADR-001).
 */
export interface SiteSettings {
  companyName: string;
  /** Registered seat (sedište), shown in the footer by law (FR-062). */
  seatAddress: string;
  shopAddress: string;
  /** Matični broj. */
  companyRegNo: string;
  pib: string;
  /** Display form, for example "+381 11 000 0000"; `telHref()` builds the `tel:` link. */
  phone: string;
  email: string;
  workingHours: string;
  /** 3 to 4 items of at most 40 characters; the bar is hidden with fewer than 3 (FR-058). */
  trustBar: string[];
  heroTitle: string;
  heroSubtitle: string;
  paymentText: string;
  deliveryText: string;
  pickupOffered: boolean;
  submitLabel: string;
  submitNote: string;
  /**
   * Google Maps share link ("Podeli → Kopiraj link") for "Otvori u Google mapama" on `/kontakt`;
   * empty when not set, and the link then searches for `shopAddress` (`openInMapsHref`).
   */
  mapUrl: string;
  /**
   * The map "Podeli → Ugradi mapu" gives: the whole `<iframe …>` code or only its address. Only a
   * `https://www.google.com/maps/embed?…` address is used (`mapEmbedSrc`); empty hides "Prikaži mapu".
   * Added in Phase 6 (deviation from ADR-005: a share link cannot be embedded).
   */
  mapEmbedUrl: string;
}

/** An image of site content (banner); the same shape as a catalogue image. */
export interface ContentImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * The promo banner the Editor maintains (FR-098). From Phase 9 it comes from the Payload global
 * `promoBanner`; until then from `data/placeholder/banner.ts`.
 */
export interface PromoBanner {
  active: boolean;
  title: string;
  text: string;
  image: ContentImage | null;
  /** A site path ("/akcije") or an http(s) address; empty for no link. */
  link: string;
  /** The last day it is shown, "YYYY-MM-DD" in Europe/Belgrade (BR-010); null for no end. */
  endDate: string | null;
}
