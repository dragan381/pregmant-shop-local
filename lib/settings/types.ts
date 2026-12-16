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
  /** Google Maps share link for `/kontakt` (Phase 6); empty when not set. */
  mapUrl: string;
}
