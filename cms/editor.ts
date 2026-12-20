import {
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
  lexicalEditor,
} from "@payloadcms/richtext-lexical";

/**
 * FR-099: paragraphs, level-2 and level-3 headings, bold, italic, lists and links; no level-1
 * heading (the page title is the h1), no images, embeds, tables or raw HTML. Links point to
 * addresses only, not to documents. Used for info pages and product descriptions; the Phase 9
 * serializer renders only these nodes and allow-lists link schemes (NFR-037).
 */
export const restrictedEditor = lexicalEditor({
  features: () => [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
    BoldFeature(),
    ItalicFeature(),
    UnorderedListFeature(),
    OrderedListFeature(),
    LinkFeature({ enabledCollections: [] }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
  ],
});
