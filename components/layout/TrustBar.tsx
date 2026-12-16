import { Check } from "lucide-react";
import { visibleTrustItems } from "@/lib/settings/contact";

/**
 * Trust bar directly below the header (FR-058): 3 to 4 short items from the site settings, hidden
 * while fewer than 3 are set. It scrolls away; only the header is sticky.
 */
export default function TrustBar({ items }: { items: readonly string[] }) {
  const visible = visibleTrustItems(items);
  if (visible.length === 0) return null;
  return (
    <section aria-label="Prednosti kupovine" className="border-b border-border bg-secondary">
      <ul className="container-boxed flex flex-wrap justify-center gap-x-6 gap-y-1 py-2 text-sm text-secondary-foreground">
        {visible.map((item, index) => (
          <li key={`${index}-${item}`} className="flex items-center gap-1.5">
            <Check className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
