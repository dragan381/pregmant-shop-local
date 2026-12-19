/**
 * Info and legal pages (FR-066, FR-067): a fixed set of slugs; the Editor changes only the title
 * and the body (FR-099, FR-141). Until the Phase 9 data swap the pages come from
 * `data/placeholder/pages.ts`; afterwards from the Payload `pages` collection, whose Lexical body
 * is converted to these blocks (paragraphs, h2/h3 headings, lists and links, the FR-099 toolbar).
 * Types and the fixed slug list only, no logic (ADR-001).
 */

export const INFO_PAGE_SLUGS = ["kontakt", "o-nama", "dostava", "reklamacije", "uslovi-kupovine", "privatnost"] as const;

export type InfoPageSlug = (typeof INFO_PAGE_SLUGS)[number];

/** Plain text, or a link inside a paragraph or list item. */
export type InlineContent = string | { text: string; href: string };

export type PageBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "paragraph"; content: InlineContent[] }
  | { type: "list"; items: InlineContent[][] };

export interface InfoPage {
  slug: InfoPageSlug;
  /** The h1 and the page title ("… | PREGMAT"). */
  title: string;
  /**
   * Meta description (FR-100). Phase 9: a field on `pages`, or the first paragraph cut to 160
   * characters when the Editor leaves it empty.
   */
  description: string;
  body: PageBlock[];
}
