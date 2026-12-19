import Link from "next/link";
import { Fragment } from "react";
import { isExternalHref, safePageHref } from "@/lib/pages/links";
import type { InlineContent, PageBlock } from "@/lib/pages/types";

const linkClass =
  "rounded-sm font-medium text-accent-text underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Inline({ content }: { content: InlineContent[] }) {
  return content.map((part, index) => {
    if (typeof part === "string") return <Fragment key={index}>{part}</Fragment>;
    const href = safePageHref(part.href);
    // A link the allow-list refuses is shown as plain text (NFR-037).
    if (href === null) return <Fragment key={index}>{part.text}</Fragment>;
    if (href.startsWith("/")) {
      return (
        <Link key={index} href={href} className={linkClass}>
          {part.text}
        </Link>
      );
    }
    return (
      <a key={index} href={href} className={linkClass} rel={isExternalHref(href) ? "noopener noreferrer" : undefined}>
        {part.text}
      </a>
    );
  });
}

/**
 * The body of an info or legal page: h2/h3 headings, paragraphs and lists, in a column narrow
 * enough to read (about 70 characters). Text only, never HTML, so nothing can inject markup.
 */
export default function PageBody({ blocks }: { blocks: PageBlock[] }) {
  return (
    <div className="max-w-prose space-y-4 text-base leading-relaxed text-foreground">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const Heading = block.level === 2 ? "h2" : "h3";
          return (
            <Heading
              key={index}
              className={block.level === 2 ? "pt-4 text-xl font-bold md:text-2xl" : "pt-2 text-lg font-semibold"}
            >
              {block.text}
            </Heading>
          );
        }
        if (block.type === "paragraph") {
          return (
            <p key={index}>
              <Inline content={block.content} />
            </p>
          );
        }
        return (
          <ul key={index} className="list-disc space-y-1 pl-6 marker:text-muted-foreground">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <Inline content={item} />
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}
