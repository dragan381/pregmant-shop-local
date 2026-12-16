import { Phone } from "lucide-react";
import { telHref } from "@/lib/settings/contact";

/**
 * Click-to-call (FR-060): an icon on a phone, the number from `lg` up. The accessible name includes
 * the visible number (WCAG 2.5.3). Renders nothing when the settings hold no callable number.
 */
export default function CallButton({ phone }: { phone: string }) {
  const href = telHref(phone);
  if (href === null) return null;
  return (
    <a
      href={href}
      aria-label={`Pozovite ${phone}`}
      className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Phone className="h-5 w-5" aria-hidden="true" />
      <span className="hidden tabular-nums lg:inline">{phone}</span>
    </a>
  );
}
