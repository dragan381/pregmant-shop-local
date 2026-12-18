import { Phone } from "lucide-react";
import SearchField from "@/components/layout/SearchField";
import { telHref } from "@/lib/settings/contact";

interface HeroProps {
  title: string;
  subtitle: string;
  phone: string;
}

/**
 * Compact home hero (FR-120): the Editor's headline (the page's h1) and subheadline, a search field
 * and the call button. No large photo, so categories stay near the top on a phone.
 */
export default function Hero({ title, subtitle, phone }: HeroProps) {
  const href = telHref(phone);
  return (
    <section className="border-b border-border bg-card">
      <div className="container-boxed py-6 md:py-10">
        <h1 className="max-w-3xl text-2xl font-bold leading-tight text-foreground md:text-4xl">{title}</h1>
        {subtitle.trim() !== "" && <p className="mt-2 max-w-3xl text-base text-muted-foreground md:text-lg">{subtitle}</p>}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
          <SearchField id="hero-search" landmarkLabel="Pretraga na početnoj strani" className="md:max-w-2xl md:flex-1" />
          {href !== null && (
            <a
              href={href}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>
                Pozovite: <span className="tabular-nums">{phone}</span>
              </span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
