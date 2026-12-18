import { Phone } from "lucide-react";
import { telHref } from "@/lib/settings/contact";
import { callForAvailability } from "@/lib/messages/sr";
import { cn } from "@/lib/utils";

/**
 * Replaces the stepper and "Dodaj u zahtev" for a product flagged "Nema na stanju" (FR-017,
 * BR-003). Without a callable number in the settings it shows the text only.
 */
export default function CallForAvailability({ phone, className }: { phone: string; className?: string }) {
  const href = telHref(phone);
  const classes = cn(
    "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground",
    className,
  );
  if (href === null) return <p className={classes}>{callForAvailability}</p>;
  return (
    <a
      href={href}
      className={cn(classes, "transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      <span>
        {callForAvailability}
        <span className="sr-only">{`: ${phone}`}</span>
      </span>
    </a>
  );
}
