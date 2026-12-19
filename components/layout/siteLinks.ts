/** Fixed links of the shell; the info-page paths match `INFO_PAGE_SLUGS` (FR-066, FR-067). */
export interface SiteLink {
  href: string;
  label: string;
}

/** Legal and info pages, listed in the footer (FR-062). */
export const INFO_LINKS: readonly SiteLink[] = [
  { href: "/kontakt", label: "Kontakt" },
  { href: "/o-nama", label: "O nama" },
  { href: "/dostava", label: "Dostava i preuzimanje" },
  { href: "/reklamacije", label: "Reklamacije" },
  { href: "/uslovi-kupovine", label: "Uslovi kupovine" },
  { href: "/privatnost", label: "Politika privatnosti" },
];

/** Short links next to the category menu on desktop and below the categories in the mobile menu. */
export const HEADER_LINKS: readonly SiteLink[] = [
  { href: "/akcije", label: "Akcije" },
  { href: "/dostava", label: "Dostava" },
  { href: "/kontakt", label: "Kontakt" },
];

export const categoryHref = (slug: string): string => `/kategorije/${slug}`;

export const productHref = (slug: string): string => `/proizvodi/${slug}`;

export const REQUEST_HREF = "/zahtev";
