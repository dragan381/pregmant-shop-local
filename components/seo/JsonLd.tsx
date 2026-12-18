import { serializeJsonLd, type JsonLdObject } from "@/lib/seo/jsonLd";

/**
 * The only place that writes raw HTML (NFR-037, ADR-008.2; ESLint `react/no-danger` is off for this
 * file alone). The JSON is escaped by `serializeJsonLd`, so data cannot break out of the tag.
 */
export default function JsonLd({ data }: { data: JsonLdObject }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
