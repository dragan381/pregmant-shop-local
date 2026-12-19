import { ExternalLink, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { safePageHref } from "@/lib/pages/links";
import { telHref } from "@/lib/settings/contact";
import { mapEmbedSrc, openInMapsHref } from "@/lib/settings/map";
import type { SiteSettings } from "@/lib/settings/types";
import MapConsent from "./MapConsent";

type ContactSettings = Pick<SiteSettings, "shopAddress" | "phone" | "email" | "workingHours" | "mapUrl" | "mapEmbedUrl">;

const textLink =
  "rounded-sm font-medium text-foreground underline underline-offset-4 hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const button =
  "inline-flex h-11 items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[8rem_1fr] sm:gap-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words text-base text-foreground">{children}</dd>
    </div>
  );
}

/**
 * The shop's contact data on `/kontakt`, above the page text (FR-068): address, phone (`tel:`),
 * email (`mailto:`), working hours, "Otvori u Google mapama" and the map behind "Prikaži mapu".
 * Everything comes from the site settings (BR-017), also after the Phase 9 data swap.
 */
export default function ContactBlock({ settings }: { settings: ContactSettings }) {
  const tel = telHref(settings.phone);
  const email = settings.email.trim();
  const mailto = email === "" ? null : safePageHref(`mailto:${email}`);
  const address = settings.shopAddress.trim();
  const mapsHref = openInMapsHref(settings.mapUrl, settings.shopAddress);
  const embed = mapEmbedSrc(settings.mapEmbedUrl);

  return (
    <div className={embed !== null ? "mb-8 grid gap-6 lg:grid-cols-2" : "mb-8"}>
      <section aria-labelledby="prodavnica-naslov" className="rounded-lg border border-border bg-card p-4 md:p-6">
        <h2 id="prodavnica-naslov" className="mb-4 text-xl font-bold text-foreground">
          Prodavnica
        </h2>
        <dl className="space-y-3">
          {address !== "" && <Row label="Adresa">{address}</Row>}
          {tel !== null && (
            <Row label="Telefon">
              <a href={tel} className={`${textLink} tabular-nums`}>
                {settings.phone}
              </a>
            </Row>
          )}
          {mailto !== null && (
            <Row label="Email">
              <a href={mailto} className={textLink}>
                {email}
              </a>
            </Row>
          )}
          {settings.workingHours.trim() !== "" && <Row label="Radno vreme">{settings.workingHours}</Row>}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          {tel !== null && (
            <a href={tel} className={`${button} bg-primary text-primary-foreground hover:bg-primary/90`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              Pozovite
            </a>
          )}
          {mapsHref !== null && (
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`${button} border border-input bg-card text-foreground hover:bg-muted`}
            >
              Otvori u Google mapama
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">(otvara se u novom prozoru)</span>
            </a>
          )}
        </div>
      </section>
      {embed !== null && (
        <section aria-labelledby="mapa-naslov">
          <h2 id="mapa-naslov" className="mb-3 text-xl font-bold text-foreground">
            Mapa
          </h2>
          <MapConsent src={embed} />
        </section>
      )}
    </div>
  );
}
