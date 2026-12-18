import { Clock, Mail, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { telHref } from "@/lib/settings/contact";
import type { SiteSettings } from "@/lib/settings/types";

const linkClasses =
  "inline-flex min-h-11 items-center rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Item({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-foreground">{icon}</span>
      <span className="flex min-w-0 flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="break-words text-sm md:text-base">{children}</span>
      </span>
    </li>
  );
}

/** Contact strip at the bottom of the home page (FR-065): phone, email and working hours. */
export default function ContactStrip({ settings }: { settings: Pick<SiteSettings, "phone" | "email" | "workingHours"> }) {
  const tel = telHref(settings.phone);
  const email = settings.email.trim();
  return (
    <section aria-labelledby="kontakt-naslov" className="border-t border-border bg-muted">
      <div className="container-boxed py-6 md:py-8">
        <h2 id="kontakt-naslov" className="mb-4 text-xl font-bold text-foreground md:text-2xl">
          Poručite i telefonom
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {tel !== null && (
            <Item icon={<Phone className="h-5 w-5" aria-hidden="true" />} label="Telefon">
              <a href={tel} className={`${linkClasses} tabular-nums`}>
                {settings.phone}
              </a>
            </Item>
          )}
          {email !== "" && (
            <Item icon={<Mail className="h-5 w-5" aria-hidden="true" />} label="Email">
              <a href={`mailto:${email}`} className={linkClasses}>
                {email}
              </a>
            </Item>
          )}
          {settings.workingHours.trim() !== "" && (
            <Item icon={<Clock className="h-5 w-5" aria-hidden="true" />} label="Radno vreme">
              <span className="text-foreground">{settings.workingHours}</span>
            </Item>
          )}
        </ul>
      </div>
    </section>
  );
}
